from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Protocol


@dataclass
class ProdutoDTO:
    id: int
    nome: str


@dataclass
class ItemParaPersistir:
    produto_id: int
    produto_nome: str
    quantidade: Decimal
    valor_unitario: Decimal
    valor_total: Decimal


@dataclass
class ItemNotaCriado:
    id: int
    produto_id: int
    produto_nome: str
    quantidade: Decimal
    valor_unitario: Decimal
    valor_total: Decimal


@dataclass
class NotaFiscalCriada:
    id: int
    data_compra: date
    valor_total: Decimal
    desconto: Decimal
    itens: list[ItemNotaCriado]


class ProdutoRepositoryPort(Protocol):
    def obter_ou_criar(self, nome_normalizado: str) -> ProdutoDTO: ...


class NotaFiscalRepositoryPort(Protocol):
    def criar_nota_com_itens(
        self,
        data_compra: date,
        desconto: Decimal,
        valor_total: Decimal,
        itens: list[ItemParaPersistir],
    ) -> NotaFiscalCriada: ...
