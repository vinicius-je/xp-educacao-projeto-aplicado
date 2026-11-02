from itertools import count

import pytest

from repositories.interfaces import ItemNotaCriado, NotaFiscalCriada, ProdutoDTO


class FakeProdutoRepository:
    def __init__(self):
        self.produtos: dict[str, ProdutoDTO] = {}
        self._ids = count(1)

    def obter_ou_criar(self, nome_normalizado):
        if nome_normalizado not in self.produtos:
            self.produtos[nome_normalizado] = ProdutoDTO(next(self._ids), nome_normalizado)
        return self.produtos[nome_normalizado]


class FakeNotaFiscalRepository:
    def __init__(self):
        self.notas: list[NotaFiscalCriada] = []
        self._ids = count(1)

    def criar_nota_com_itens(self, empresa, data_compra, desconto, valor_total, imagem_id, itens):
        nota = NotaFiscalCriada(
            id=next(self._ids),
            empresa=empresa,
            data_compra=data_compra,
            valor_total=valor_total,
            desconto=desconto,
            imagem_id=imagem_id,
            itens=[
                ItemNotaCriado(
                    id=i,
                    produto_id=item.produto_id,
                    produto_nome=item.produto_nome,
                    quantidade=item.quantidade,
                    unidade=item.unidade,
                    valor_unitario=item.valor_unitario,
                    valor_total=item.valor_total,
                    desconto=item.desconto,
                )
                for i, item in enumerate(itens, 1)
            ],
        )
        self.notas.append(nota)
        return nota


@pytest.fixture
def produto_repo():
    return FakeProdutoRepository()


@pytest.fixture
def nota_repo():
    return FakeNotaFiscalRepository()
