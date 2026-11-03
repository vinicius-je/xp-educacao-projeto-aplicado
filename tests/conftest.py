from datetime import date
from decimal import Decimal
from itertools import count

import pytest

from repositories.interfaces import (
    GastoDiario,
    GastoDiaSemana,
    GastoMensal,
    ItemNotaCriado,
    NotaFiscalCriada,
    ProdutoDTO,
    TotaisPeriodo,
    VariacaoPreco,
)


class FakeProdutoRepository:
    def __init__(self):
        self.produtos: dict[str, ProdutoDTO] = {}
        self._ids = count(1)

    def obter_ou_criar(self, nome_exibicao, nome_normalizado):
        if nome_normalizado not in self.produtos:
            self.produtos[nome_normalizado] = ProdutoDTO(
                next(self._ids), nome_exibicao, nome_normalizado
            )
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
                    produto_nome_original=item.produto_nome_original,
                    produto_nome_normalizado=item.produto_nome_normalizado,
                    quantidade=item.quantidade,
                    unidade=item.unidade,
                    valor_unitario=item.valor_unitario,
                    valor_total=item.valor_total,
                )
                for i, item in enumerate(itens, 1)
            ],
        )
        self.notas.append(nota)
        return nota


class FakeDashboardRepository:
    """Devolve respostas prontas e guarda os períodos consultados."""

    def __init__(self):
        self.totais_por_periodo: dict[tuple[date, date], TotaisPeriodo] = {}
        self.chamadas: list[tuple] = []
        self.mensais: list[GastoMensal] = []
        self.dia_semana: list[GastoDiaSemana] = []
        self.variacoes: list[VariacaoPreco] = []
        self.produto = None

    def totais(self, inicio, fim):
        self.chamadas.append(('totais', inicio, fim))
        return self.totais_por_periodo.get((inicio, fim), TotaisPeriodo(0, Decimal('0'), Decimal('0')))

    def gastos_mensais(self, inicio, fim):
        self.chamadas.append(('gastos_mensais', inicio, fim))
        return self.mensais

    def gastos_diarios(self, inicio, fim):
        self.chamadas.append(('gastos_diarios', inicio, fim))
        return [
            GastoDiario(date(inicio.year, inicio.month, dia), Decimal(dia))
            for dia in range(inicio.day, fim.day + 1)
        ]

    def gastos_por_dia_semana(self, inicio, fim):
        return self.dia_semana

    def ranking_produtos(self, inicio, fim, ordem, limite):
        self.chamadas.append(('ranking_produtos', inicio, fim, ordem, limite))
        return []

    def variacao_precos(self, inicio, fim, limite):
        return self.variacoes

    def obter_produto(self, produto_id):
        return self.produto

    def historico_precos(self, produto_id):
        return []

    def precos_por_estabelecimento(self, produto_id):
        return []

    def consumo_mensal(self, produto_id):
        return []


@pytest.fixture
def produto_repo():
    return FakeProdutoRepository()


@pytest.fixture
def nota_repo():
    return FakeNotaFiscalRepository()


@pytest.fixture
def dashboard_repo():
    return FakeDashboardRepository()
