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
    assert item.produto_nome == 'BANANA'
    assert item.valor_total == Decimal('1.05')  # 0.176 * 5.98 = 1.05248


def test_soma_descontos_e_grava_valor_liquido(service):
    nota = service.confirmar(
        _nota(
            [
                ItemNota(produto='A', quantidade=1, preco_unitario=10.8, valor_total=10.8, desconto=1.1),
                ItemNota(produto='B', quantidade=2, preco_unitario=5, valor_total=10, desconto=-0.5),
                ItemNota(produto='C', quantidade=1, preco_unitario=3, valor_total=3),
            ],
            empresa='  Mercado Teste ',
            imagem_id='0' * 32 + '.jpg',
        )
    )

    assert nota.desconto == Decimal('1.60')
    assert nota.valor_total == Decimal('22.20')  # 23.80 - 1.60
    assert [i.desconto for i in nota.itens] == [Decimal('1.1'), Decimal('0.5'), Decimal('0.00')]
    assert nota.empresa == 'Mercado Teste'
    assert nota.imagem_id == '0' * 32 + '.jpg'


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
        ItemNota(produto='A', quantidade=1, preco_unitario=1, valor_total=1, desconto=2),
    ],
)
def test_item_invalido(service, item):
    with pytest.raises(ItemInvalidoError):
        service.confirmar(_nota([item]))


def test_item_invalido_nao_cria_produto(service, produto_repo):
    with pytest.raises(ItemInvalidoError):
        service.confirmar(_nota([ItemNota(produto='A', quantidade=0, preco_unitario=1)]))
    assert produto_repo.produtos == {}
