from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class ItemNota(BaseModel):
    produto: Optional[str] = None
    quantidade: Optional[float] = None
    unidade: Optional[str] = None
    preco_unitario: Optional[float] = None
    valor_total: Optional[float] = None


class NotaExtraida(BaseModel):
    empresa: Optional[str] = None
    data: Optional[str] = None
    itens: List[ItemNota] = []
    valor_total: Optional[float] = None     # valor pago, já com desconto
    desconto: Optional[float] = None        # desconto total da compra


class ItemLLM(BaseModel):
    """Item no formato exigido do LLM: campos obrigatórios impedem que modelos
    pequenos deixem quantidade/unidade nulas."""

    produto: str
    quantidade: float
    unidade: Literal['UN', 'KG']
    preco_unitario: float
    valor_total: float


class NotaLLM(BaseModel):
    """JSON schema enviado ao Ollama (format=...). Sem a informação, o modelo devolve ""."""

    empresa: str
    data: str
    itens: List[ItemLLM]
    valor_total: float
    desconto: float


class NotaResponse(NotaExtraida):
    imagem_id: Optional[str] = None


class NotaConfirmarRequest(BaseModel):
    empresa: Optional[str] = None
    data: Optional[str] = None
    imagem_id: Optional[str] = Field(default=None, pattern=r'^[0-9a-f]{32}\.(jpg|png)$')
    itens: List[ItemNota] = []
    valor_total: Optional[float] = None     # ausente: soma dos itens - desconto
    desconto: Optional[float] = None


class ItemNotaConfirmado(BaseModel):
    id: int
    produto_id: int
    produto: str
    quantidade: float
    unidade: Optional[str] = None
    preco_unitario: float
    valor_total: float


class NotaConfirmadaResponse(BaseModel):
    id: int
    empresa: Optional[str] = None
    data: str
    valor_total: float
    desconto: float
    imagem_id: Optional[str] = None
    itens: List[ItemNotaConfirmado]
