"""Rotas de leitura do dashboard. Erros de período viram 422 e produto inexistente, 404
(handlers registrados em api.py)."""

from datetime import date
from typing import Annotated, List, Literal, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from db.connection import get_db
from repositories.dashboard_repository import SqlAlchemyDashboardRepository
from schemas import (
    DetalheProdutoResponse,
    DiaSemanaResponse,
    EconomiaResponse,
    EvolucaoDiariaResponse,
    MesGastoResponse,
    ProdutoRankingResponse,
    ResumoResponse,
    VariacaoPrecoResponse,
)
from services.dashboard_service import DashboardService

router = APIRouter(tags=['dashboard'])

Inicio = Annotated[
    Optional[date],
    Query(description='Data inicial (AAAA-MM-DD), inclusive. Padrão: dia 1 do mês de `fim`.'),
]
Fim = Annotated[Optional[date], Query(description='Data final (AAAA-MM-DD), inclusive. Padrão: hoje.')]
Limite = Annotated[int, Query(ge=1, le=50)]


def get_dashboard_service(db: Session = Depends(get_db)) -> DashboardService:
    return DashboardService(SqlAlchemyDashboardRepository(db))


Servico = Annotated[DashboardService, Depends(get_dashboard_service)]


@router.get('/dashboard/resumo', response_model=ResumoResponse)
def resumo(service: Servico, inicio: Inicio = None, fim: Fim = None):
    """Totais do período, comparação com o período anterior e projeção do mês corrente."""
    return service.resumo(inicio, fim)


@router.get('/dashboard/evolucao/mensal', response_model=List[MesGastoResponse])
def evolucao_mensal(service: Servico, meses: Annotated[int, Query(ge=1, le=36)] = 12):
    """Gasto por mês, terminando no mês corrente. Meses sem compra vêm com zero."""
    return service.evolucao_mensal(meses)


@router.get('/dashboard/evolucao/diaria', response_model=EvolucaoDiariaResponse)
def evolucao_diaria(
    service: Servico,
    mes: Annotated[Optional[str], Query(pattern=r'^\d{4}-\d{2}$', description='AAAA-MM')] = None,
):
    """Gasto acumulado dia a dia no mês (padrão: corrente) e no mês anterior."""
    return service.evolucao_diaria(mes)


@router.get('/dashboard/evolucao/dia-semana', response_model=List[DiaSemanaResponse])
def evolucao_dia_semana(service: Servico, inicio: Inicio = None, fim: Fim = None):
    """Notas e gasto por dia da semana (os sete dias sempre aparecem)."""
    return service.gastos_por_dia_semana(inicio, fim)


@router.get('/dashboard/economia', response_model=EconomiaResponse)
def economia(service: Servico, inicio: Inicio = None, fim: Fim = None):
    """Descontos por mês e percentual sobre o valor bruto (pago + desconto)."""
    return service.economia(inicio, fim)


@router.get('/dashboard/produtos', response_model=List[ProdutoRankingResponse])
def ranking_produtos(
    service: Servico,
    inicio: Inicio = None,
    fim: Fim = None,
    ordem: Literal['gasto', 'frequencia'] = 'gasto',
    limite: Limite = 10,
):
    """Produtos em que mais se gastou (`gasto`) ou que mais aparecem nas notas (`frequencia`)."""
    return service.ranking_produtos(inicio, fim, ordem, limite)


@router.get('/dashboard/produtos/variacao-preco', response_model=List[VariacaoPrecoResponse])
def variacao_precos(service: Servico, inicio: Inicio = None, fim: Fim = None, limite: Limite = 10):
    """Primeiro x último preço unitário no período, por produto e unidade; maior alta primeiro."""
    return service.variacao_precos(inicio, fim, limite)


@router.get('/produtos/{produto_id}', response_model=DetalheProdutoResponse)
def detalhe_produto(produto_id: int, service: Servico):
    """Histórico de preços, último preço por estabelecimento e consumo mensal do produto."""
    return service.detalhe_produto(produto_id)
