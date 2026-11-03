from datetime import date
from decimal import Decimal

import pytest
from sqlalchemy import text

from repositories.dashboard_repository import SqlAlchemyDashboardRepository
from repositories.nota_fiscal_repository import SqlAlchemyNotaFiscalRepository
from repositories.produto_repository import SqlAlchemyProdutoRepository
from schemas import ItemNota, NotaConfirmarRequest
from services.nota_confirmacao_service import NotaConfirmacaoService

# Notas gravadas pelo mesmo caminho da API (POST /notas/confirmar)
NOTAS = [
    # Agosto: leite comprado por KG, sem estabelecimento
    dict(data='10/08/2026', empresa=None, itens=[
        ItemNota(produto='LEITE INTEGRAL 1L', quantidade=1, unidade='KG', preco_unitario=4.5),
    ]),
    # Setembro: nenhuma nota
    dict(data='05/10/2026', empresa='Mercado Bom', desconto=0.5, itens=[
        ItemNota(produto='LEITE INTEGRAL 1L', quantidade=2, unidade='UN', preco_unitario=4),
        ItemNota(produto='BISC CHOC', quantidade=1, unidade='UN', preco_unitario=3.5),
    ]),
    # Mesmo estabelecimento escrito de outro jeito; mesmo leite com outra grafia
    dict(data='02/11/2026', empresa='mercado bom', itens=[
        ItemNota(produto='Leite-Integral 1L', quantidade=1, unidade='UN', preco_unitario=5),
        ItemNota(produto='BANANA', quantidade=0.5, unidade='KG', preco_unitario=6),
    ]),
    dict(data='03/11/2026', empresa='Padaria', itens=[
        ItemNota(produto='Biscoito Chocolate', quantidade=2, unidade='UN', preco_unitario=4),
    ]),
]


@pytest.fixture
def repo(db):
    service = NotaConfirmacaoService(
        SqlAlchemyProdutoRepository(db), SqlAlchemyNotaFiscalRepository(db)
    )
    for nota in NOTAS:
        service.confirmar(NotaConfirmarRequest(**nota))
    return SqlAlchemyDashboardRepository(db)


def _produto_id(db, nome_normalizado):
    return db.execute(
        text('SELECT id FROM produtos WHERE nome_normalizado = :n'), {'n': nome_normalizado}
    ).scalar_one()


def test_produtos_com_grafias_diferentes_sao_unificados(db, repo):
    produtos = db.execute(text('SELECT nome, nome_normalizado FROM produtos ORDER BY id')).all()
    assert [tuple(p) for p in produtos] == [
        ('LEITE INTEGRAL 1L', 'leite integral 1l'),
        ('BISC CHOC', 'biscoito chocolate'),
        ('BANANA', 'banana'),
    ]
    originais = db.execute(
        text('SELECT produto_nome_original FROM itens_produtos ORDER BY id')
    ).scalars().all()
    assert originais == [
        'LEITE INTEGRAL 1L', 'LEITE INTEGRAL 1L', 'BISC CHOC', 'Leite-Integral 1L', 'BANANA',
        'Biscoito Chocolate',
    ]


def test_totais(repo):
    totais = repo.totais(date(2026, 11, 1), date(2026, 11, 30))
    assert totais.qtd_notas == 2
    assert totais.total_gasto == Decimal('16.00')  # 5 + 3 + 8
    assert totais.total_descontos == Decimal('0.00')


def test_totais_sem_notas(repo):
    totais = repo.totais(date(2020, 1, 1), date(2020, 1, 31))
    assert (totais.qtd_notas, totais.total_gasto) == (0, Decimal('0'))


def test_gastos_mensais_inclui_meses_sem_compra(repo):
    meses = repo.gastos_mensais(date(2026, 8, 1), date(2026, 11, 30))

    assert [m.mes for m in meses] == [
        date(2026, 8, 1), date(2026, 9, 1), date(2026, 10, 1), date(2026, 11, 1)
    ]
    assert [m.total for m in meses] == [
        Decimal('4.50'), Decimal('0'), Decimal('11.00'), Decimal('16.00')
    ]
    assert meses[2].descontos == Decimal('0.50')
    assert [m.qtd_notas for m in meses] == [1, 0, 1, 2]


def test_gastos_mensais_respeita_as_datas_exatas(repo):
    # A nota de 05/10 fica fora; outubro aparece zerado
    meses = repo.gastos_mensais(date(2026, 10, 6), date(2026, 11, 2))
    assert [(m.mes, m.total) for m in meses] == [
        (date(2026, 10, 1), Decimal('0')), (date(2026, 11, 1), Decimal('8.00'))
    ]


def test_gastos_diarios_inclui_dias_sem_compra(repo):
    dias = repo.gastos_diarios(date(2026, 11, 1), date(2026, 11, 3))
    assert [(d.dia, d.total) for d in dias] == [
        (date(2026, 11, 1), Decimal('0')),
        (date(2026, 11, 2), Decimal('8.00')),
        (date(2026, 11, 3), Decimal('8.00')),
    ]


def test_gastos_por_dia_semana(repo):
    resultado = repo.gastos_por_dia_semana(date(2026, 10, 1), date(2026, 11, 30))

    esperado: dict[int, tuple[int, Decimal]] = {}
    for dia, total in ((date(2026, 10, 5), '11.00'), (date(2026, 11, 2), '8.00'),
                       (date(2026, 11, 3), '8.00')):
        qtd, soma = esperado.get(dia.isoweekday(), (0, Decimal('0')))
        esperado[dia.isoweekday()] = (qtd + 1, soma + Decimal(total))
    assert {r.dia_semana: (r.qtd_notas, r.total) for r in resultado} == esperado


def test_ranking_por_gasto(repo):
    ranking = repo.ranking_produtos(date(2026, 10, 1), date(2026, 11, 30), 'gasto', 10)

    assert [(r.nome, r.total_gasto, r.compras) for r in ranking] == [
        ('LEITE INTEGRAL 1L', Decimal('13.00'), 2),
        ('BISC CHOC', Decimal('11.50'), 2),
        ('BANANA', Decimal('3.00'), 1),
    ]
    assert ranking[0].ultima_compra == date(2026, 11, 2)


def test_ranking_por_frequencia_e_limite(repo):
    ranking = repo.ranking_produtos(date(2026, 8, 1), date(2026, 11, 30), 'frequencia', 1)
    assert [(r.nome, r.compras) for r in ranking] == [('LEITE INTEGRAL 1L', 3)]


def test_variacao_de_precos_separa_unidades(repo):
    variacoes = repo.variacao_precos(date(2026, 8, 1), date(2026, 11, 30), 10)

    # Leite por KG só tem uma compra e fica de fora; banana também
    assert [(v.nome, v.unidade, v.preco_inicial, v.preco_atual) for v in variacoes] == [
        ('LEITE INTEGRAL 1L', 'UN', Decimal('4.00'), Decimal('5.00')),  # +25%
        ('BISC CHOC', 'UN', Decimal('3.50'), Decimal('4.00')),          # +14%
    ]
    assert (variacoes[0].data_inicial, variacoes[0].data_atual) == (
        date(2026, 10, 5), date(2026, 11, 2)
    )


def test_detalhe_do_produto(db, repo):
    leite = _produto_id(db, 'leite integral 1l')

    assert repo.obter_produto(leite).nome == 'LEITE INTEGRAL 1L'
    assert repo.obter_produto(999_999) is None

    historico = repo.historico_precos(leite)
    assert [(h.data_compra, h.estabelecimento, h.valor_unitario, h.unidade) for h in historico] == [
        (date(2026, 8, 10), None, Decimal('4.50'), 'KG'),
        (date(2026, 10, 5), 'Mercado Bom', Decimal('4.00'), 'UN'),
        (date(2026, 11, 2), 'mercado bom', Decimal('5.00'), 'UN'),
    ]

    # Nome do estabelecimento agrupado sem diferenciar maiúsculas; vale o último preço
    precos = repo.precos_por_estabelecimento(leite)
    assert [(p.estabelecimento, p.unidade, p.valor_unitario) for p in precos] == [
        ('MERCADO BOM', 'UN', Decimal('5.00'))
    ]

    consumo = repo.consumo_mensal(leite)
    assert [(c.mes, c.unidade, c.quantidade, c.total) for c in consumo] == [
        (date(2026, 8, 1), 'KG', Decimal('1.000'), Decimal('4.50')),
        (date(2026, 10, 1), 'UN', Decimal('2.000'), Decimal('8.00')),
        (date(2026, 11, 1), 'UN', Decimal('1.000'), Decimal('5.00')),
    ]
