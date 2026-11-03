from datetime import date
from typing import Optional

from sqlalchemy import text
from sqlalchemy.orm import Session

from repositories.interfaces import (
    ConsumoMensal,
    GastoDiario,
    GastoDiaSemana,
    GastoMensal,
    PrecoPago,
    PrecoPorEstabelecimento,
    ProdutoDTO,
    ProdutoRanking,
    TotaisPeriodo,
    VariacaoPreco,
)

# Ordenações aceitas no ranking: o SQL nunca recebe texto vindo da requisição
ORDENS_RANKING = {
    'gasto': 'total_gasto DESC, compras DESC',
    'frequencia': 'compras DESC, total_gasto DESC',
}

_TOTAIS = text("""
    SELECT COUNT(*)                      AS qtd_notas,
           COALESCE(SUM(valor_total), 0) AS total_gasto,
           COALESCE(SUM(desconto), 0)    AS total_descontos
    FROM nota_fiscal
    WHERE data_compra BETWEEN :inicio AND :fim
""")

# generate_series garante uma linha por mês/dia, mesmo sem compra
_GASTOS_MENSAIS = text("""
    SELECT m.mes::date                     AS mes,
           COALESCE(SUM(n.valor_total), 0) AS total,
           COALESCE(SUM(n.desconto), 0)    AS descontos,
           COUNT(n.id)                     AS qtd_notas
    FROM generate_series(date_trunc('month', CAST(:inicio AS timestamp)),
                         date_trunc('month', CAST(:fim AS timestamp)),
                         INTERVAL '1 month') AS m(mes)
    LEFT JOIN nota_fiscal n
           ON n.data_compra >= m.mes::date
          AND n.data_compra < (m.mes + INTERVAL '1 month')::date
          AND n.data_compra BETWEEN :inicio AND :fim
    GROUP BY m.mes
    ORDER BY m.mes
""")

_GASTOS_DIARIOS = text("""
    SELECT d.dia::date                     AS dia,
           COALESCE(SUM(n.valor_total), 0) AS total
    FROM generate_series(CAST(:inicio AS timestamp), CAST(:fim AS timestamp),
                         INTERVAL '1 day') AS d(dia)
    LEFT JOIN nota_fiscal n ON n.data_compra = d.dia::date
    GROUP BY d.dia
    ORDER BY d.dia
""")

_GASTOS_DIA_SEMANA = text("""
    SELECT CAST(EXTRACT(ISODOW FROM data_compra) AS integer) AS dia_semana,
           COUNT(*)                                          AS qtd_notas,
           SUM(valor_total)                                  AS total
    FROM nota_fiscal
    WHERE data_compra BETWEEN :inicio AND :fim
    GROUP BY 1
    ORDER BY 1
""")

_RANKING_PRODUTOS = """
    SELECT p.id                             AS produto_id,
           p.nome                           AS nome,
           SUM(i.valor_total)               AS total_gasto,
           COUNT(DISTINCT i.nota_fiscal_id) AS compras,
           MAX(n.data_compra)               AS ultima_compra
    FROM itens_produtos i
    JOIN produtos p    ON p.id = i.produto_id
    JOIN nota_fiscal n ON n.id = i.nota_fiscal_id
    WHERE n.data_compra BETWEEN :inicio AND :fim
    GROUP BY p.id, p.nome
    ORDER BY {ordem}, p.nome
    LIMIT :limite
"""

# Primeiro e último preço de cada produto no período. Unidades diferentes (KG x UN)
# não são comparáveis, por isso cada par produto/unidade é tratado à parte.
_VARIACAO_PRECOS = text("""
    WITH precos AS (
        SELECT i.produto_id, i.unidade, n.data_compra, i.valor_unitario,
               ROW_NUMBER() OVER (PARTITION BY i.produto_id, i.unidade
                                  ORDER BY n.data_compra, i.id)           AS primeiro,
               ROW_NUMBER() OVER (PARTITION BY i.produto_id, i.unidade
                                  ORDER BY n.data_compra DESC, i.id DESC) AS ultimo
        FROM itens_produtos i
        JOIN nota_fiscal n ON n.id = i.nota_fiscal_id
        WHERE n.data_compra BETWEEN :inicio AND :fim
    )
    SELECT p.id             AS produto_id,
           p.nome           AS nome,
           a.unidade        AS unidade,
           a.valor_unitario AS preco_inicial,
           a.data_compra    AS data_inicial,
           b.valor_unitario AS preco_atual,
           b.data_compra    AS data_atual
    FROM precos a
    JOIN precos b
      ON b.produto_id = a.produto_id
     AND b.unidade IS NOT DISTINCT FROM a.unidade
     AND b.ultimo = 1
    JOIN produtos p ON p.id = a.produto_id
    WHERE a.primeiro = 1
      AND b.data_compra > a.data_compra
      AND a.valor_unitario > 0
    ORDER BY b.valor_unitario / a.valor_unitario DESC, p.nome
    LIMIT :limite
""")

_PRODUTO = text("""
    SELECT id, nome, nome_normalizado FROM produtos WHERE id = :produto_id
""")

_HISTORICO_PRECOS = text("""
    SELECT n.data_compra, n.empresa AS estabelecimento, i.valor_unitario, i.unidade, i.quantidade
    FROM itens_produtos i
    JOIN nota_fiscal n ON n.id = i.nota_fiscal_id
    WHERE i.produto_id = :produto_id
    ORDER BY n.data_compra, i.id
""")

# Último preço pago em cada estabelecimento; o nome é agrupado sem diferenciar maiúsculas
_PRECOS_POR_ESTABELECIMENTO = text("""
    SELECT estabelecimento, unidade, valor_unitario, data_compra
    FROM (
        SELECT DISTINCT ON (UPPER(n.empresa), i.unidade)
               UPPER(n.empresa) AS estabelecimento,
               i.unidade,
               i.valor_unitario,
               n.data_compra
        FROM itens_produtos i
        JOIN nota_fiscal n ON n.id = i.nota_fiscal_id
        WHERE i.produto_id = :produto_id AND n.empresa IS NOT NULL
        ORDER BY UPPER(n.empresa), i.unidade, n.data_compra DESC, i.id DESC
    ) ultimo
    ORDER BY valor_unitario, estabelecimento
""")

_CONSUMO_MENSAL = text("""
    SELECT date_trunc('month', n.data_compra)::date AS mes,
           i.unidade,
           SUM(i.quantidade)  AS quantidade,
           SUM(i.valor_total) AS total
    FROM itens_produtos i
    JOIN nota_fiscal n ON n.id = i.nota_fiscal_id
    WHERE i.produto_id = :produto_id
    GROUP BY 1, 2
    ORDER BY 1, 2
""")


class SqlAlchemyDashboardRepository:
    def __init__(self, session: Session):
        self._session = session

    def _linhas(self, consulta, **parametros):
        return [linha._mapping for linha in self._session.execute(consulta, parametros)]

    def totais(self, inicio: date, fim: date) -> TotaisPeriodo:
        linha = self._session.execute(_TOTAIS, {'inicio': inicio, 'fim': fim}).one()
        return TotaisPeriodo(**linha._mapping)

    def gastos_mensais(self, inicio: date, fim: date) -> list[GastoMensal]:
        linhas = self._linhas(_GASTOS_MENSAIS, inicio=inicio, fim=fim)
        return [GastoMensal(**linha) for linha in linhas]

    def gastos_diarios(self, inicio: date, fim: date) -> list[GastoDiario]:
        linhas = self._linhas(_GASTOS_DIARIOS, inicio=inicio, fim=fim)
        return [GastoDiario(**linha) for linha in linhas]

    def gastos_por_dia_semana(self, inicio: date, fim: date) -> list[GastoDiaSemana]:
        linhas = self._linhas(_GASTOS_DIA_SEMANA, inicio=inicio, fim=fim)
        return [GastoDiaSemana(**linha) for linha in linhas]

    def ranking_produtos(
        self, inicio: date, fim: date, ordem: str, limite: int
    ) -> list[ProdutoRanking]:
        consulta = text(_RANKING_PRODUTOS.format(ordem=ORDENS_RANKING[ordem]))
        linhas = self._linhas(consulta, inicio=inicio, fim=fim, limite=limite)
        return [ProdutoRanking(**linha) for linha in linhas]

    def variacao_precos(self, inicio: date, fim: date, limite: int) -> list[VariacaoPreco]:
        linhas = self._linhas(_VARIACAO_PRECOS, inicio=inicio, fim=fim, limite=limite)
        return [VariacaoPreco(**linha) for linha in linhas]

    def obter_produto(self, produto_id: int) -> Optional[ProdutoDTO]:
        linha = self._session.execute(_PRODUTO, {'produto_id': produto_id}).first()
        return ProdutoDTO(**linha._mapping) if linha else None

    def historico_precos(self, produto_id: int) -> list[PrecoPago]:
        linhas = self._linhas(_HISTORICO_PRECOS, produto_id=produto_id)
        return [PrecoPago(**linha) for linha in linhas]

    def precos_por_estabelecimento(self, produto_id: int) -> list[PrecoPorEstabelecimento]:
        linhas = self._linhas(_PRECOS_POR_ESTABELECIMENTO, produto_id=produto_id)
        return [PrecoPorEstabelecimento(**linha) for linha in linhas]

    def consumo_mensal(self, produto_id: int) -> list[ConsumoMensal]:
        linhas = self._linhas(_CONSUMO_MENSAL, produto_id=produto_id)
        return [ConsumoMensal(**linha) for linha in linhas]
