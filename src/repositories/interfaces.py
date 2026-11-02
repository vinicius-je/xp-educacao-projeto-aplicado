from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from typing import Optional, Protocol


@dataclass
class ProdutoDTO:
    id: int
    nome: str


@dataclass
class ItemParaPersistir:
    produto_id: int
    produto_nome: str
    quantidade: Decimal
    unidade: Optional[str]
    valor_unitario: Decimal
    valor_total: Decimal
    desconto: Decimal


@dataclass
class ItemNotaCriado:
    id: int
    produto_id: int
    produto_nome: str
    quantidade: Decimal
    unidade: Optional[str]
    valor_unitario: Decimal
    valor_total: Decimal
    desconto: Decimal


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
    def obter_ou_criar(self, nome_normalizado: str) -> ProdutoDTO: ...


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
