from datetime import date
from decimal import Decimal

import pytest

from schemas import ItemNota, NotaConfirmarRequest
from services.nota_confirmacao_service import (
    ItemInvalidoError,
    NotaConfirmacaoService,
    NotaSemItensError,
)


@pytest.fixture
def service(produto_repo, nota_repo):
    return NotaConfirmacaoService(produto_repo, nota_repo)


def _nota(itens, data='28/03/2018 16:31:00', **kwargs):
    return NotaConfirmarRequest(data=data, itens=itens, **kwargs)


def test_preserva_quantidade_em_kg_com_3_casas(service):
    nota = service.confirmar(
        _nota([ItemNota(produto='banana', quantidade=0.176, unidade='kg', preco_unitario=5.98)])
    )

    item = nota.itens[0]
    assert item.quantidade == Decimal('0.176')
    assert item.unidade == 'KG'
    assert item.produto_nome_original == 'banana'
    assert item.produto_nome_normalizado == 'banana'
    assert item.valor_total == Decimal('1.05')  # 0.176 * 5.98 = 1.05248


ITENS = [
    ItemNota(produto='A', quantidade=1, preco_unitario=10.8, valor_total=10.8),
    ItemNota(produto='B', quantidade=2, preco_unitario=5, valor_total=10),
    ItemNota(produto='C', quantidade=1, preco_unitario=3, valor_total=3),
]  # soma: 23.80


def test_sem_valor_total_calcula_soma_dos_itens_menos_desconto(service):
    nota = service.confirmar(
        _nota(ITENS, desconto=-1.6, empresa='  Mercado Teste ', imagem_id='0' * 32 + '.jpg')
    )

    assert nota.desconto == Decimal('1.6')
    assert nota.valor_total == Decimal('22.20')
    assert nota.empresa == 'Mercado Teste'
    assert nota.imagem_id == '0' * 32 + '.jpg'


def test_usa_valor_total_e_desconto_informados(service):
    nota = service.confirmar(_nota(ITENS, valor_total=22.8, desconto=1.0))

    assert nota.valor_total == Decimal('22.8')
    assert nota.desconto == Decimal('1.0')


def test_sem_desconto(service):
    nota = service.confirmar(_nota(ITENS))

    assert nota.desconto == Decimal('0.00')
    assert nota.valor_total == Decimal('23.80')


@pytest.mark.parametrize('kwargs', [{'desconto': 30}, {'valor_total': -1}])
def test_totais_invalidos_nao_criam_produtos(service, produto_repo, kwargs):
    with pytest.raises(ItemInvalidoError):
        service.confirmar(_nota(ITENS, **kwargs))
    assert produto_repo.produtos == {}


def test_aceita_data_com_hora(service):
    nota = service.confirmar(_nota([ItemNota(produto='A', quantidade=1, preco_unitario=1)]))
    assert nota.data_compra == date(2018, 3, 28)


def test_nota_sem_itens(service):
    with pytest.raises(NotaSemItensError):
        service.confirmar(_nota([]))


@pytest.mark.parametrize('data', [None, '', '31/02/2018', 'ontem'])
def test_data_invalida(service, data):
    with pytest.raises(ItemInvalidoError):
        service.confirmar(_nota([ItemNota(produto='A', quantidade=1, preco_unitario=1)], data=data))


@pytest.mark.parametrize(
    'item',
    [
        ItemNota(produto=' ', quantidade=1, preco_unitario=1),
        ItemNota(produto='A', quantidade=None, preco_unitario=1),
        ItemNota(produto='A', quantidade=0, preco_unitario=1),
        ItemNota(produto='A', quantidade=1, preco_unitario=-1),
        ItemNota(produto='A', quantidade=1, preco_unitario=1, valor_total=-1),
    ],
)
def test_item_invalido(service, item):
    with pytest.raises(ItemInvalidoError):
        service.confirmar(_nota([item]))


def test_item_invalido_nao_cria_produto(service, produto_repo):
    with pytest.raises(ItemInvalidoError):
        service.confirmar(_nota([ItemNota(produto='A', quantidade=0, preco_unitario=1)]))
    assert produto_repo.produtos == {}


def _item(produto):
    return ItemNota(produto=produto, quantidade=1, preco_unitario=1)


def test_nomes_que_normalizam_igual_viram_o_mesmo_produto(service, produto_repo):
    nota = service.confirmar(_nota([_item('BISC CHOC'), _item('  Biscoito  Chocolate ')]))

    assert list(produto_repo.produtos) == ['biscoito chocolate']
    # O primeiro nome visto fica como nome de exibição do produto
    assert produto_repo.produtos['biscoito chocolate'].nome == 'BISC CHOC'
    assert nota.itens[0].produto_id == nota.itens[1].produto_id
    # Cada item guarda o nome como veio na nota
    assert [i.produto_nome_original for i in nota.itens] == ['BISC CHOC', 'Biscoito  Chocolate']


def test_palavras_que_diferenciam_produtos_geram_produtos_diferentes(service, produto_repo):
    service.confirmar(_nota([_item('LEITE INTEGRAL'), _item('LEITE DESNAT'), _item('REFRIG ZERO')]))

    assert sorted(produto_repo.produtos) == ['leite desnatado', 'leite integral', 'refrigerante zero']


def test_nome_so_com_pontuacao_e_invalido(service, produto_repo):
    with pytest.raises(ItemInvalidoError, match='sem letras ou números'):
        service.confirmar(_nota([_item('---')]))
    assert produto_repo.produtos == {}
