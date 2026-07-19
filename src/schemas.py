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
