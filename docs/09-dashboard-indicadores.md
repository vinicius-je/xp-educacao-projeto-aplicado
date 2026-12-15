---
titulo: Painel de gastos e indicadores
descricao: Definição, fórmula, exemplo numérico e comportamento sem dados de cada indicador do painel de gastos, como as consultas são feitas e como o app usa os dados.
tags: [dashboard, indicadores, kpi, gastos, periodo, variacao, projecao, ranking, sql]
atualizado: 2026-12-14
fontes:
  - src/services/dashboard_service.py
  - src/repositories/dashboard_repository.py
  - src/api_dashboard.py
  - mobile/src/dashboard/useDashboard.ts
  - mobile/src/dashboard/periodo.ts
  - mobile/src/dashboard/variacao.ts
  - mobile/src/app/(tabs)/gastos.tsx
---

# Painel de gastos e indicadores

O painel de gastos transforma as notas salvas em indicadores. As regras ficam em `DashboardService` (`src/services/dashboard_service.py`), que calcula tudo em `Decimal`; as consultas SQL ficam em `SqlAlchemyDashboardRepository` (`src/repositories/dashboard_repository.py`). Os exemplos deste documento usam "hoje" = 14/11/2026.

## Período de análise

Todo indicador com período usa datas inclusivas. Sem datas, o período vai do dia 1 do mês corrente até hoje (01/11/2026 a 14/11/2026). Só com a data final, vai do dia 1 do mês dela até ela. O período pode ter no máximo 731 dias e a data inicial não pode ser posterior à final.

## Período anterior (base de comparação)

O resumo compara o período escolhido com um período anterior equivalente:

- **Começa no dia 1 e termina no mesmo mês:** mesmos dias do mês anterior. 01/11 a 14/11 compara com 01/10 a 14/10. O mês inteiro (01/11 a 30/11) compara com o mês anterior inteiro (01/10 a 31/10). O dia final é limitado ao tamanho do mês anterior: 01/03 a 30/03 compara com 01/02 a 28/02.
- **Demais casos:** o mesmo número de dias imediatamente antes. 10/11 a 20/11 (11 dias) compara com 30/10 a 09/11.

## Total gasto

- **Definição:** quanto foi pago nas compras do período.
- **Fórmula:** soma de `nota_fiscal.valor_total` (valor pago, já com desconto) das notas com `data_compra` no período.
- **Exemplo:** 4 notas de 120, 150, 180 e 150 → total gasto = R$ 600,00.
- **Sem dados:** 0.

## Número de notas e ticket médio

- **Número de notas:** quantidade de notas no período.
- **Ticket médio:** total gasto ÷ número de notas, arredondado a 2 casas. Exemplo: 600 ÷ 4 = R$ 150,00.
- **Sem dados:** 0 notas e ticket médio 0.

## Variação contra o período anterior

- **Fórmula:** (total atual ÷ total anterior − 1) × 100, arredondado a 1 casa (`ROUND_HALF_UP`).
- **Exemplo:** atual 600, anterior 500 → (600 ÷ 500 − 1) × 100 = +20,0%.
- **Sem dados:** nula quando o período anterior não teve gasto. O app mostra "Sem comparação".
- **Leitura no app:** gasto maior é "alta" (`+20,0%`, "20,0% a mais"); menor é "queda" (`−12,5%`); igual é "Igual". O selo sempre tem seta e sinal, não só cor.

## Previsão do mês (projeção)

- **Definição:** quanto será gasto no mês corrente se o ritmo atual continuar.
- **Fórmula:** gasto do dia 1 até hoje ÷ dia de hoje × número de dias do mês, arredondado a 2 casas.
- **Exemplo:** R$ 600,00 até o dia 14 de novembro (30 dias) → 600 ÷ 14 × 30 = R$ 1.285,71.
- **Quando existe:** só quando o período começa no dia 1 do mês corrente e termina hoje ou depois. Se a data final for futura, usa o gasto até hoje. Em outros períodos, é nula.

## Descontos e economia

- **Total de descontos:** soma de `nota_fiscal.desconto` no período.
- **Valor bruto:** valor pago + desconto (o pago já vem descontado).
- **Percentual de desconto:** desconto ÷ valor bruto × 100, com 1 casa.
- **Exemplo:** pago 600 e desconto 20 → bruto 620 → 20 ÷ 620 × 100 = 3,2%.
- **Sem dados:** percentual nulo quando o valor bruto é zero.
- `GET /dashboard/economia` devolve esses valores por mês e no total. O app calcula o mesmo percentual no cartão "Descontos" a partir do resumo.

## Gasto por mês

- **Definição:** total pago e número de notas em cada mês, terminando no mês corrente.
- **Consulta:** `generate_series` gera uma linha por mês e um `LEFT JOIN` soma as notas, então meses sem compra aparecem com zero.
- **Parâmetro:** `meses` de 1 a 36 (padrão 12).

## Gasto acumulado no mês

- **Definição:** gasto dia a dia e acumulado no mês pedido (padrão: o corrente), ao lado do mês anterior, para comparar o ritmo.
- **Consulta:** `generate_series` gera uma linha por dia; dias sem compra têm total zero e repetem o acumulado.
- **Limites:** a série do mês corrente vai até hoje; a do mês anterior vai até o último dia. Mês no futuro: 422.
- **No app:** o gráfico de linha mostra o acumulado do mês corrente, e a descrição compara com o acumulado do mês anterior no mesmo dia (ou no último dia, se o mês anterior for mais curto).

## Gasto por dia da semana

- **Definição:** número de notas e total pago por dia da semana no período.
- **Consulta:** `EXTRACT(ISODOW FROM data_compra)`: 1 = segunda, 7 = domingo.
- **Sem dados:** os sete dias sempre aparecem, com zero.

## Ranking de produtos

- **Por gasto (`ordem=gasto`):** soma de `itens_produtos.valor_total` do produto no período. Empate: mais compras, depois nome.
- **Por frequência (`ordem=frequencia`):** número de notas distintas em que o produto aparece. Empate: maior gasto, depois nome.
- **Campos:** `total_gasto`, `compras` (notas) e `ultima_compra`.
- **Segurança:** a ordenação vem de um dicionário fixo no código (`ORDENS_RANKING`); o SQL nunca recebe texto da requisição.
- **No app:** "Produtos com mais gasto", 5 itens, com barra proporcional ao maior gasto.

## Variação de preço por produto

- **Definição:** primeiro e último preço unitário pago por um produto no período.
- **Regra de unidade:** cada par produto + unidade é tratado à parte, porque preço por KG não se compara com preço por UN.
- **Fórmula:** (preço atual ÷ preço inicial − 1) × 100, com 1 casa. Exemplo: leite 1 L de R$ 4,99 (03/09) para R$ 5,49 (10/11) → +10,0%.
- **Filtros:** a última compra precisa ter data posterior à primeira, e o preço inicial precisa ser maior que zero. No mesmo dia, desempata pelo `id` do item.
- **Ordem:** maior alta relativa primeiro (`preco_atual / preco_inicial` decrescente), depois nome.
- **Sem dados:** lista vazia. O app mostra "Ainda não há produto comprado mais de uma vez no período.".

## Detalhe de produto

`GET /produtos/{id}` reúne, para todas as datas:

- **Histórico de preços:** cada compra com data, estabelecimento, preço unitário, unidade e quantidade, em ordem de data.
- **Preço por estabelecimento:** último preço pago em cada estabelecimento e unidade, com o nome agrupado em maiúsculas (`DISTINCT ON (UPPER(empresa), unidade)`). Notas sem estabelecimento ficam de fora. Ordem: mais barato primeiro.
- **Consumo mensal:** quantidade e total por mês e unidade.

Ainda não há tela no app para o detalhe de produto.

## Como o app usa o painel

A aba **Gastos** (`mobile/src/app/(tabs)/gastos.tsx`) usa o hook `useDashboard`, que faz cinco chamadas em paralelo:

| Chamada | Parâmetros usados pelo app |
|---|---|
| `/dashboard/resumo` | período do filtro |
| `/dashboard/evolucao/mensal` | `meses` = maior entre o filtro e 6 |
| `/dashboard/evolucao/diaria` | mês corrente |
| `/dashboard/produtos` | período do filtro, `ordem=gasto`, `limite=5` |
| `/dashboard/produtos/variacao-preco` | período do filtro, `limite=5` |

- **Filtros:** Este mês (1 mês), 3 meses e 12 meses, sempre do dia 1 do mês inicial até hoje pela data do aparelho.
- **Topo da tela:** cartão "Total gasto" em destaque (variação e previsão do mês), "Notas", "Ticket médio" e "Descontos"; depois o gráfico de gasto por mês.
- **"Ver detalhes":** acumulado do mês, produtos com mais gasto e preços que mudaram. Fechada, a seção não monta o conteúdo.
- **Sem notas no período:** a tela convida a enviar uma nota.
- **Recarga:** ao voltar para a aba, ao trocar o filtro e ao puxar para baixo. Enquanto recarrega, os dados anteriores continuam na tela.
- **Não usados no app:** `/dashboard/economia`, `/dashboard/evolucao/dia-semana` e `/produtos/{id}`.
