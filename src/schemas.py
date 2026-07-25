from typing import List, Optional

from pydantic import BaseModel


class ItemNota(BaseModel):
    produto: Optional[str] = None
    quantidade: Optional[float] = None
    unidade: Optional[str] = None
    preco_unitario: Optional[float] = None
    valor_total: Optional[float] = None
    desconto: Optional[float] = None


class NotaResponse(BaseModel):
    empresa: Optional[str] = None
    data: Optional[str] = None
    itens: List[ItemNota] = []


class NotaConfirmarRequest(BaseModel):
    empresa: Optional[str] = None
    data: Optional[str] = None
    itens: List[ItemNota] = []


class ItemNotaConfirmado(BaseModel):
    id: int
    produto_id: int
    produto: str
    quantidade: float
    preco_unitario: float
    valor_total: float


class NotaConfirmadaResponse(BaseModel):
    id: int
    data: str
    valor_total: float
    desconto: float
    itens: List[ItemNotaConfirmado]
