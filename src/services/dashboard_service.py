"""Regras do dashboard: períodos, comparações e valores derivados das consultas.

Valores em dinheiro são Decimal; a API converte para número no JSON.
"""

import calendar
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from typing import Optional

from repositories.interfaces import (
    ConsumoMensal,
    DashboardRepositoryPort,
    PrecoPago,
    PrecoPorEstabelecimento,
    ProdutoRanking,
)

MAX_DIAS_PERIODO = 731  # dois anos
CENTAVOS = Decimal('0.01')
DECIMO = Decimal('0.1')
NOMES_DIA_SEMANA = ('segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo')


class PeriodoInvalidoError(Exception):
    pass


class ProdutoNaoEncontradoError(Exception):
    pass


@dataclass
class Periodo:
    inicio: date
    fim: date


@dataclass
class TotaisComparados:
    inicio: date
    fim: date
    qtd_notas: int
    total_gasto: Decimal


@dataclass
class Resumo:
    inicio: date
    fim: date
    qtd_notas: int
    total_gasto: Decimal
    ticket_medio: Decimal
    total_descontos: Decimal
    periodo_anterior: TotaisComparados
    variacao_total_pct: Optional[Decimal]  # None quando o período anterior não teve gasto
    projecao_mes: Optional[Decimal]  # só quando o período é o mês corrente


@dataclass
class MesGasto:
    mes: str  # "AAAA-MM"
    total: Decimal
    qtd_notas: int


@dataclass
class DiaAcumulado:
    dia: int
    total: Decimal
    acumulado: Decimal


@dataclass
class SerieDiaria:
    mes: str
    total: Decimal
    dias: list[DiaAcumulado]


@dataclass
class EvolucaoDiaria:
    atual: SerieDiaria
    anterior: SerieDiaria


@dataclass
class DiaSemanaGasto:
    dia_semana: int
    nome: str
    qtd_notas: int
    total: Decimal


@dataclass
class MesEconomia:
    mes: str
    descontos: Decimal
    valor_pago: Decimal
    valor_bruto: Decimal
    pct_desconto: Optional[Decimal]


@dataclass
class Economia:
    inicio: date
    fim: date
    total_descontos: Decimal
    total_bruto: Decimal
    pct_desconto: Optional[Decimal]
    meses: list[MesEconomia]


@dataclass
class ProdutoVariacao:
    produto_id: int
    nome: str
    unidade: Optional[str]
    preco_inicial: Decimal
    data_inicial: date
    preco_atual: Decimal
    data_atual: date
    variacao_pct: Optional[Decimal]


@dataclass
class DetalheProduto:
    produto_id: int
    nome: str
    nome_normalizado: str
    historico_precos: list[PrecoPago]
    precos_por_estabelecimento: list[PrecoPorEstabelecimento]
    consumo_mensal: list[ConsumoMensal]


class DashboardService:
    def __init__(
        self,
        repository: DashboardRepositoryPort,
        hoje: Callable[[], date] = date.today,
    ):
        self._repository = repository
        self._hoje = hoje

    # ----- Períodos -----

    def periodo(self, inicio: Optional[date], fim: Optional[date]) -> Periodo:
        """Sem datas: mês corrente até hoje. Só `fim`: desde o início do mês de `fim`."""
        hoje = self._hoje()
        fim = fim or hoje
        inicio = inicio or fim.replace(day=1)
        if inicio > fim:
            raise PeriodoInvalidoError('A data inicial deve ser anterior ou igual à final.')
        if (fim - inicio).days + 1 > MAX_DIAS_PERIODO:
            raise PeriodoInvalidoError(f'O período pode ter no máximo {MAX_DIAS_PERIODO} dias.')
        return Periodo(inicio, fim)

    # ----- 1. Resumo -----

    def resumo(self, inicio: Optional[date] = None, fim: Optional[date] = None) -> Resumo:
        periodo = self.periodo(inicio, fim)
        atual = self._repository.totais(periodo.inicio, periodo.fim)
        inicio_ant, fim_ant = periodo_anterior(periodo.inicio, periodo.fim)
        anterior = self._repository.totais(inicio_ant, fim_ant)

        return Resumo(
            inicio=periodo.inicio,
            fim=periodo.fim,
            qtd_notas=atual.qtd_notas,
            total_gasto=atual.total_gasto,
            ticket_medio=_dividir(atual.total_gasto, atual.qtd_notas) or Decimal('0.00'),
            total_descontos=atual.total_descontos,
            periodo_anterior=TotaisComparados(
                inicio=inicio_ant,
                fim=fim_ant,
                qtd_notas=anterior.qtd_notas,
                total_gasto=anterior.total_gasto,
            ),
            variacao_total_pct=_variacao_pct(anterior.total_gasto, atual.total_gasto),
            projecao_mes=self._projecao_mes(periodo, atual.total_gasto),
        )

    def _projecao_mes(self, periodo: Periodo, total_periodo: Decimal) -> Optional[Decimal]:
        """Gasto até hoje no ritmo atual, estendido até o fim do mês corrente."""
        hoje = self._hoje()
        if periodo.inicio != hoje.replace(day=1) or periodo.fim < hoje:
            return None
        gasto_ate_hoje = (
            total_periodo if periodo.fim == hoje
            else self._repository.totais(periodo.inicio, hoje).total_gasto
        )
        dias_no_mes = calendar.monthrange(hoje.year, hoje.month)[1]
        return (gasto_ate_hoje / hoje.day * dias_no_mes).quantize(CENTAVOS, ROUND_HALF_UP)

    # ----- 2. Evolução no tempo -----

    def evolucao_mensal(self, meses: int = 12) -> list[MesGasto]:
        hoje = self._hoje()
        inicio = _somar_meses(hoje.replace(day=1), -(meses - 1))
        return [
            MesGasto(mes=_mes_texto(m.mes), total=m.total, qtd_notas=m.qtd_notas)
            for m in self._repository.gastos_mensais(inicio, hoje)
        ]

    def evolucao_diaria(self, mes: Optional[str] = None) -> EvolucaoDiaria:
        """Gasto acumulado dia a dia no mês pedido e no anterior, para comparar o ritmo."""
        hoje = self._hoje()
        primeiro_dia = _ler_mes(mes) if mes else hoje.replace(day=1)
        if primeiro_dia > hoje:
            raise PeriodoInvalidoError('O mês não pode estar no futuro.')
        primeiro_dia_anterior = _somar_meses(primeiro_dia, -1)

        return EvolucaoDiaria(
            atual=self._serie_diaria(primeiro_dia, min(_ultimo_dia(primeiro_dia), hoje)),
            anterior=self._serie_diaria(primeiro_dia_anterior, _ultimo_dia(primeiro_dia_anterior)),
        )

    def _serie_diaria(self, inicio: date, fim: date) -> SerieDiaria:
        dias = []
        acumulado = Decimal('0.00')
        for registro in self._repository.gastos_diarios(inicio, fim):
            acumulado += registro.total
            dias.append(DiaAcumulado(dia=registro.dia.day, total=registro.total, acumulado=acumulado))
        return SerieDiaria(mes=_mes_texto(inicio), total=acumulado, dias=dias)

    def gastos_por_dia_semana(
        self, inicio: Optional[date] = None, fim: Optional[date] = None
    ) -> list[DiaSemanaGasto]:
        periodo = self.periodo(inicio, fim)
        por_dia = {
            r.dia_semana: r
            for r in self._repository.gastos_por_dia_semana(periodo.inicio, periodo.fim)
        }
        # Os sete dias sempre aparecem, mesmo sem compra
        return [
            DiaSemanaGasto(
                dia_semana=dia,
                nome=NOMES_DIA_SEMANA[dia - 1],
                qtd_notas=por_dia[dia].qtd_notas if dia in por_dia else 0,
                total=por_dia[dia].total if dia in por_dia else Decimal('0.00'),
            )
            for dia in range(1, 8)
        ]

    # ----- 4. O que a pessoa compra -----

    def ranking_produtos(
        self,
        inicio: Optional[date] = None,
        fim: Optional[date] = None,
        ordem: str = 'gasto',
        limite: int = 10,
    ) -> list[ProdutoRanking]:
        periodo = self.periodo(inicio, fim)
        return self._repository.ranking_produtos(periodo.inicio, periodo.fim, ordem, limite)

    def variacao_precos(
        self,
        inicio: Optional[date] = None,
        fim: Optional[date] = None,
        limite: int = 10,
    ) -> list[ProdutoVariacao]:
        periodo = self.periodo(inicio, fim)
        return [
            ProdutoVariacao(
                produto_id=v.produto_id,
                nome=v.nome,
                unidade=v.unidade,
                preco_inicial=v.preco_inicial,
                data_inicial=v.data_inicial,
                preco_atual=v.preco_atual,
                data_atual=v.data_atual,
                variacao_pct=_variacao_pct(v.preco_inicial, v.preco_atual),
            )
            for v in self._repository.variacao_precos(periodo.inicio, periodo.fim, limite)
        ]

    def detalhe_produto(self, produto_id: int) -> DetalheProduto:
        produto = self._repository.obter_produto(produto_id)
        if produto is None:
            raise ProdutoNaoEncontradoError(f'Produto {produto_id} não encontrado.')
        return DetalheProduto(
            produto_id=produto.id,
            nome=produto.nome,
            nome_normalizado=produto.nome_normalizado,
            historico_precos=self._repository.historico_precos(produto_id),
            precos_por_estabelecimento=self._repository.precos_por_estabelecimento(produto_id),
            consumo_mensal=self._repository.consumo_mensal(produto_id),
        )

    # ----- 5. Economia -----

    def economia(self, inicio: Optional[date] = None, fim: Optional[date] = None) -> Economia:
        """Descontos por mês. Valor bruto = valor pago + desconto (o pago já vem descontado)."""
        periodo = self.periodo(inicio, fim)
        meses = []
        for m in self._repository.gastos_mensais(periodo.inicio, periodo.fim):
            bruto = m.total + m.descontos
            meses.append(MesEconomia(
                mes=_mes_texto(m.mes),
                descontos=m.descontos,
                valor_pago=m.total,
                valor_bruto=bruto,
                pct_desconto=_percentual(m.descontos, bruto),
            ))
        total_descontos = sum((m.descontos for m in meses), Decimal('0.00'))
        total_bruto = sum((m.valor_bruto for m in meses), Decimal('0.00'))
        return Economia(
            inicio=periodo.inicio,
            fim=periodo.fim,
            total_descontos=total_descontos,
            total_bruto=total_bruto,
            pct_desconto=_percentual(total_descontos, total_bruto),
            meses=meses,
        )


def periodo_anterior(inicio: date, fim: date) -> tuple[date, date]:
    """Período de comparação.

    Dentro de um mês, começando no dia 1: os mesmos dias do mês anterior (1 a 3 de novembro
    compara com 1 a 3 de outubro; o mês inteiro compara com o mês anterior inteiro).
    Nos demais casos: o mesmo número de dias imediatamente antes de `inicio`.
    """
    if inicio.day == 1 and (inicio.year, inicio.month) == (fim.year, fim.month):
        inicio_ant = _somar_meses(inicio, -1)
        ultimo_ant = _ultimo_dia(inicio_ant)
        if fim == _ultimo_dia(fim):
            return inicio_ant, ultimo_ant
        return inicio_ant, inicio_ant.replace(day=min(fim.day, ultimo_ant.day))

    dias = (fim - inicio).days + 1
    return inicio - timedelta(days=dias), inicio - timedelta(days=1)


def _somar_meses(primeiro_dia: date, meses: int) -> date:
    indice = primeiro_dia.year * 12 + primeiro_dia.month - 1 + meses
    return date(indice // 12, indice % 12 + 1, 1)


def _ultimo_dia(dia: date) -> date:
    return dia.replace(day=calendar.monthrange(dia.year, dia.month)[1])


def _mes_texto(dia: date) -> str:
    return dia.strftime('%Y-%m')


def _ler_mes(texto: str) -> date:
    try:
        ano, mes = (int(parte) for parte in texto.split('-'))
        return date(ano, mes, 1)
    except ValueError:
        raise PeriodoInvalidoError('Mês inválido (esperado AAAA-MM): ' + texto) from None


def _dividir(valor: Decimal, divisor: int) -> Optional[Decimal]:
    if not divisor:
        return None
    return (valor / divisor).quantize(CENTAVOS, ROUND_HALF_UP)


def _percentual(parte: Decimal, todo: Decimal) -> Optional[Decimal]:
    if not todo:
        return None
    return (parte / todo * 100).quantize(DECIMO, ROUND_HALF_UP)


def _variacao_pct(antes: Decimal, depois: Decimal) -> Optional[Decimal]:
    if not antes:
        return None
    return ((depois / antes - 1) * 100).quantize(DECIMO, ROUND_HALF_UP)
