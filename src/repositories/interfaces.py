from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Optional, Protocol


@dataclass
class ProdutoDTO:
    id: int
    nome: str  # exibição: primeiro nome original visto
    nome_normalizado: str


@dataclass
class ItemParaPersistir:
    produto_id: int
    produto_nome_original: str
    produto_nome_normalizado: str
    quantidade: Decimal
    unidade: Optional[str]
    valor_unitario: Decimal
    valor_total: Decimal


@dataclass
class ItemNotaCriado:
    id: int
    produto_id: int
    produto_nome_original: str
    produto_nome_normalizado: str
    quantidade: Decimal
    unidade: Optional[str]
    valor_unitario: Decimal
    valor_total: Decimal


@dataclass
class NotaFiscalCriada:
    id: int
    empresa: Optional[str]
    data_compra: date
    valor_total: Decimal
    desconto: Decimal
    imagem_id: Optional[str]
    itens: list[ItemNotaCriado]


class ProdutoRepositoryPort(Protocol):
    def obter_ou_criar(self, nome_exibicao: str, nome_normalizado: str) -> ProdutoDTO:
        """Busca pelo nome normalizado; se não existe, cria com o nome de exibição."""
        ...


class NotaFiscalRepositoryPort(Protocol):
    def criar_nota_com_itens(
        self,
        empresa: Optional[str],
        data_compra: date,
        desconto: Decimal,
        valor_total: Decimal,
        imagem_id: Optional[str],
        itens: list[ItemParaPersistir],
    ) -> NotaFiscalCriada: ...


# ----- Dashboard: linhas devolvidas pelas consultas -----

@dataclass
class TotaisPeriodo:
    qtd_notas: int
    total_gasto: Decimal
    total_descontos: Decimal


@dataclass
class GastoMensal:
    mes: date  # primeiro dia do mês
    total: Decimal
    descontos: Decimal
    qtd_notas: int


@dataclass
class GastoDiario:
    dia: date
    total: Decimal


@dataclass
class GastoDiaSemana:
    dia_semana: int  # ISO: 1 = segunda, 7 = domingo
    qtd_notas: int
    total: Decimal


@dataclass
class ProdutoRanking:
    produto_id: int
    nome: str
    total_gasto: Decimal
    compras: int  # notas em que o produto aparece
    ultima_compra: date


@dataclass
class VariacaoPreco:
    produto_id: int
    nome: str
    unidade: Optional[str]
    preco_inicial: Decimal
    data_inicial: date
    preco_atual: Decimal
    data_atual: date


@dataclass
class PrecoPago:
    data_compra: date
    estabelecimento: Optional[str]
    valor_unitario: Decimal
    unidade: Optional[str]
    quantidade: Decimal


@dataclass
class PrecoPorEstabelecimento:
    estabelecimento: str
    unidade: Optional[str]
    valor_unitario: Decimal  # último preço pago no estabelecimento
    data_compra: date


@dataclass
class ConsumoMensal:
    mes: date
    unidade: Optional[str]
    quantidade: Decimal
    total: Decimal


class DashboardRepositoryPort(Protocol):
    """Consultas de leitura do dashboard. Períodos são inclusivos: `inicio` e `fim` entram."""

    def totais(self, inicio: date, fim: date) -> TotaisPeriodo: ...

    def gastos_mensais(self, inicio: date, fim: date) -> list[GastoMensal]:
        """Um registro por mês entre `inicio` e `fim`, inclusive meses sem compra."""
        ...

    def gastos_diarios(self, inicio: date, fim: date) -> list[GastoDiario]:
        """Um registro por dia entre `inicio` e `fim`, inclusive dias sem compra."""
        ...

    def gastos_por_dia_semana(self, inicio: date, fim: date) -> list[GastoDiaSemana]: ...

    def ranking_produtos(
        self, inicio: date, fim: date, ordem: str, limite: int
    ) -> list[ProdutoRanking]: ...

    def variacao_precos(self, inicio: date, fim: date, limite: int) -> list[VariacaoPreco]: ...

    def obter_produto(self, produto_id: int) -> Optional[ProdutoDTO]: ...

    def historico_precos(self, produto_id: int) -> list[PrecoPago]: ...

    def precos_por_estabelecimento(self, produto_id: int) -> list[PrecoPorEstabelecimento]: ...

    def consumo_mensal(self, produto_id: int) -> list[ConsumoMensal]: ...
