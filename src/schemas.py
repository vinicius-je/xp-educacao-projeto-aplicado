from datetime import date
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
    produto: str                # nome como veio na nota
    produto_normalizado: str    # nome que identifica o produto (utils/texto.py)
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


# ----- Dashboard (valores em reais; percentuais com uma casa decimal) -----

class PeriodoComparado(BaseModel):
    inicio: date
    fim: date
    qtd_notas: int
    total_gasto: float


class ResumoResponse(BaseModel):
    inicio: date
    fim: date
    qtd_notas: int
    total_gasto: float
    ticket_medio: float
    total_descontos: float
    periodo_anterior: PeriodoComparado
    variacao_total_pct: Optional[float] = None   # null: período anterior sem gasto
    projecao_mes: Optional[float] = None         # null: período não é o mês corrente


class MesGastoResponse(BaseModel):
    mes: str  # AAAA-MM
    total: float
    qtd_notas: int


class DiaAcumuladoResponse(BaseModel):
    dia: int
    total: float
    acumulado: float


class SerieDiariaResponse(BaseModel):
    mes: str
    total: float
    dias: List[DiaAcumuladoResponse]


class EvolucaoDiariaResponse(BaseModel):
    atual: SerieDiariaResponse
    anterior: SerieDiariaResponse


class DiaSemanaResponse(BaseModel):
    dia_semana: int  # 1 = segunda, 7 = domingo
    nome: str
    qtd_notas: int
    total: float


class MesEconomiaResponse(BaseModel):
    mes: str
    descontos: float
    valor_pago: float
    valor_bruto: float
    pct_desconto: Optional[float] = None


class EconomiaResponse(BaseModel):
    inicio: date
    fim: date
    total_descontos: float
    total_bruto: float
    pct_desconto: Optional[float] = None
    meses: List[MesEconomiaResponse]


class ProdutoRankingResponse(BaseModel):
    produto_id: int
    nome: str
    total_gasto: float
    compras: int
    ultima_compra: date


class VariacaoPrecoResponse(BaseModel):
    produto_id: int
    nome: str
    unidade: Optional[str] = None
    preco_inicial: float
    data_inicial: date
    preco_atual: float
    data_atual: date
    variacao_pct: Optional[float] = None


class PrecoPagoResponse(BaseModel):
    data_compra: date
    estabelecimento: Optional[str] = None
    valor_unitario: float
    unidade: Optional[str] = None
    quantidade: float


class PrecoPorEstabelecimentoResponse(BaseModel):
    estabelecimento: str
    unidade: Optional[str] = None
    valor_unitario: float
    data_compra: date


class ConsumoMensalResponse(BaseModel):
    mes: date  # primeiro dia do mês
    unidade: Optional[str] = None
    quantidade: float
    total: float


class DetalheProdutoResponse(BaseModel):
    produto_id: int
    nome: str
    nome_normalizado: str
    historico_precos: List[PrecoPagoResponse]
    precos_por_estabelecimento: List[PrecoPorEstabelecimentoResponse]
    consumo_mensal: List[ConsumoMensalResponse]
