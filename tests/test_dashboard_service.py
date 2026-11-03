from datetime import date
from decimal import Decimal

import pytest

from repositories.interfaces import (
    GastoDiaSemana,
    GastoMensal,
    ProdutoDTO,
    TotaisPeriodo,
    VariacaoPreco,
)
from services.dashboard_service import (
    DashboardService,
    PeriodoInvalidoError,
    ProdutoNaoEncontradoError,
    periodo_anterior,
)

HOJE = date(2026, 11, 3)


@pytest.fixture
def repo(dashboard_repo):
    return dashboard_repo


@pytest.fixture
def service(repo):
    return DashboardService(repo, hoje=lambda: HOJE)


# ----- Período -----

def test_periodo_padrao_e_o_mes_corrente_ate_hoje(service):
    periodo = service.periodo(None, None)
    assert (periodo.inicio, periodo.fim) == (date(2026, 11, 1), HOJE)


def test_so_fim_comeca_no_dia_1_do_mes_de_fim(service):
    periodo = service.periodo(None, date(2026, 8, 20))
    assert (periodo.inicio, periodo.fim) == (date(2026, 8, 1), date(2026, 8, 20))


@pytest.mark.parametrize(
    'inicio, fim',
    [
        (date(2026, 11, 5), date(2026, 11, 4)),  # invertido
        (date(2024, 1, 1), date(2026, 1, 1)),    # mais de dois anos
    ],
)
def test_periodo_invalido(service, inicio, fim):
    with pytest.raises(PeriodoInvalidoError):
        service.periodo(inicio, fim)


@pytest.mark.parametrize(
    'inicio, fim, esperado',
    [
        # Começo do mês: mesmos dias do mês anterior
        (date(2026, 11, 1), date(2026, 11, 3), (date(2026, 10, 1), date(2026, 10, 3))),
        # Mês inteiro: mês anterior inteiro, mesmo com tamanhos diferentes
        (date(2026, 11, 1), date(2026, 11, 30), (date(2026, 10, 1), date(2026, 10, 31))),
        (date(2026, 3, 1), date(2026, 3, 31), (date(2026, 2, 1), date(2026, 2, 28))),
        # Dia que não existe no mês anterior fica no último dia dele
        (date(2026, 3, 1), date(2026, 3, 30), (date(2026, 2, 1), date(2026, 2, 28))),
        # Virada de ano
        (date(2026, 1, 1), date(2026, 1, 15), (date(2025, 12, 1), date(2025, 12, 15))),
        # Demais casos: mesmo número de dias imediatamente antes
        (date(2026, 11, 10), date(2026, 11, 19), (date(2026, 10, 31), date(2026, 11, 9))),
        (date(2026, 10, 1), date(2026, 11, 3), (date(2026, 8, 28), date(2026, 9, 30))),
    ],
)
def test_periodo_anterior(inicio, fim, esperado):
    assert periodo_anterior(inicio, fim) == esperado


# ----- 1. Resumo -----

def test_resumo_compara_com_periodo_anterior_e_projeta_o_mes(service, repo):
    repo.totais_por_periodo[(date(2026, 11, 1), HOJE)] = TotaisPeriodo(3, Decimal('30.00'), Decimal('1.50'))
    repo.totais_por_periodo[(date(2026, 10, 1), date(2026, 10, 3))] = TotaisPeriodo(
        2, Decimal('24.00'), Decimal('0')
    )

    resumo = service.resumo()

    assert resumo.qtd_notas == 3
    assert resumo.total_gasto == Decimal('30.00')
    assert resumo.ticket_medio == Decimal('10.00')
    assert resumo.total_descontos == Decimal('1.50')
    assert resumo.periodo_anterior.total_gasto == Decimal('24.00')
    assert resumo.variacao_total_pct == Decimal('25.0')
    # 30 em 3 dias -> 10 por dia x 30 dias de novembro
    assert resumo.projecao_mes == Decimal('300.00')


def test_resumo_sem_notas(service):
    resumo = service.resumo()
    assert resumo.ticket_medio == Decimal('0.00')
    assert resumo.variacao_total_pct is None
    assert resumo.projecao_mes == Decimal('0.00')


def test_sem_projecao_fora_do_mes_corrente(service):
    assert service.resumo(date(2026, 10, 1), date(2026, 10, 31)).projecao_mes is None


def test_projecao_com_fim_no_futuro_usa_o_gasto_ate_hoje(service, repo):
    repo.totais_por_periodo[(date(2026, 11, 1), HOJE)] = TotaisPeriodo(1, Decimal('6.00'), Decimal('0'))

    resumo = service.resumo(date(2026, 11, 1), date(2026, 11, 30))

    assert ('totais', date(2026, 11, 1), HOJE) in repo.chamadas
    assert resumo.projecao_mes == Decimal('60.00')


# ----- 2. Evolução -----

def test_evolucao_mensal_termina_no_mes_corrente(service, repo):
    repo.mensais = [GastoMensal(date(2026, 11, 1), Decimal('10'), Decimal('0'), 1)]

    meses = service.evolucao_mensal(12)

    assert ('gastos_mensais', date(2025, 12, 1), HOJE) in repo.chamadas
    assert meses[0].mes == '2026-11'


def test_evolucao_diaria_acumula_e_compara_com_mes_anterior(service, repo):
    evolucao = service.evolucao_diaria()

    # Mês corrente só até hoje; o anterior inteiro
    assert [d.dia for d in evolucao.atual.dias] == [1, 2, 3]
    assert [d.acumulado for d in evolucao.atual.dias] == [Decimal(1), Decimal(3), Decimal(6)]
    assert evolucao.atual.total == Decimal(6)
    assert evolucao.anterior.mes == '2026-10'
    assert len(evolucao.anterior.dias) == 31


@pytest.mark.parametrize('mes', ['2026-12', '2026-13', 'abc'])
def test_evolucao_diaria_mes_invalido(service, mes):
    with pytest.raises(PeriodoInvalidoError):
        service.evolucao_diaria(mes)


def test_dia_semana_mostra_os_sete_dias(service, repo):
    repo.dia_semana = [GastoDiaSemana(3, 2, Decimal('15.00'))]

    dias = service.gastos_por_dia_semana()

    assert [d.nome for d in dias] == [
        'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'
    ]
    assert dias[2].qtd_notas == 2
    assert dias[0].total == Decimal('0.00')


# ----- 4. Produtos -----

def test_ranking_usa_o_periodo_padrao(service, repo):
    service.ranking_produtos(ordem='frequencia', limite=5)
    assert ('ranking_produtos', date(2026, 11, 1), HOJE, 'frequencia', 5) in repo.chamadas


def test_variacao_de_preco_em_percentual(service, repo):
    repo.variacoes = [
        VariacaoPreco(1, 'Leite', 'UN', Decimal('4.00'), date(2026, 11, 1), Decimal('5.00'), HOJE)
    ]
    assert service.variacao_precos()[0].variacao_pct == Decimal('25.0')


def test_detalhe_de_produto_inexistente(service):
    with pytest.raises(ProdutoNaoEncontradoError):
        service.detalhe_produto(99)


def test_detalhe_de_produto(service, repo):
    repo.produto = ProdutoDTO(7, 'BISC CHOC', 'biscoito chocolate')
    detalhe = service.detalhe_produto(7)
    assert (detalhe.nome, detalhe.nome_normalizado) == ('BISC CHOC', 'biscoito chocolate')


# ----- 5. Economia -----

def test_economia_calcula_bruto_e_percentual(service, repo):
    repo.mensais = [
        GastoMensal(date(2026, 10, 1), Decimal('90.00'), Decimal('10.00'), 2),
        GastoMensal(date(2026, 11, 1), Decimal('0'), Decimal('0'), 0),
    ]

    economia = service.economia(date(2026, 10, 1), HOJE)

    assert economia.meses[0].valor_bruto == Decimal('100.00')
    assert economia.meses[0].pct_desconto == Decimal('10.0')
    assert economia.meses[1].pct_desconto is None  # mês sem compra
    assert economia.total_descontos == Decimal('10.00')
    assert economia.pct_desconto == Decimal('10.0')
