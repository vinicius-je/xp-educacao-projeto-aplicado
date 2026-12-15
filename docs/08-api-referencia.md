---
titulo: Referência da API
descricao: Endpoints da API de notas fiscais (extração, confirmação, painel de gastos e detalhe de produto) com parâmetros, exemplos de requisição e resposta e códigos de erro.
tags: [api, endpoints, rest, fastapi, http, json, erros]
atualizado: 2026-12-14
fontes:
  - src/api.py
  - src/api_dashboard.py
  - src/schemas.py
  - src/config.py
---

# Referência da API

A API é um serviço FastAPI. Endereço padrão: `http://127.0.0.1:8000`. A documentação interativa (Swagger) fica em `/docs` e o OpenAPI em `/openapi.json`, usado pelo app para gerar os tipos TypeScript.

## Convenções da API

- Corpo e respostas em JSON, exceto o upload de `POST /notas` (`multipart/form-data`).
- Datas da nota em DD/MM/AAAA (`"28/03/2018"`); datas do painel em AAAA-MM-DD; meses em AAAA-MM.
- Valores em reais como número (`43.0`); percentuais com uma casa decimal.
- Erros no formato do FastAPI: `{"detail": "mensagem"}`, `{"detail": {"erro": ..., "raw": ...}}` ou, em erro de validação de parâmetros, `{"detail": [{"loc": [...], "msg": "...", ...}]}`.
- Não há autenticação. Todas as notas do banco são visíveis.

## CORS

Navegadores só podem chamar a API a partir das origens em `CORS_ORIGINS` (padrão `http://localhost:8081,http://127.0.0.1:8081`, o Expo web). Métodos liberados: GET e POST. Cabeçalho liberado: `Content-Type`. Não se usa `*`, porque a API não tem autenticação. O app nativo (Expo Go) não passa por CORS.

## POST /notas — extrair a nota da foto

Recebe a foto do cupom e devolve os dados extraídos para revisão. Não grava no banco; só guarda a foto original.

**Requisição:** `multipart/form-data` com o campo `file` (JPEG ou PNG, até `MAX_UPLOAD_MB`).

```bash
curl -F "file=@src/images/compra.png;type=image/png" http://127.0.0.1:8000/notas
```

**Resposta 200 (`NotaResponse`):**

```json
{
  "empresa": "EMPRESA TESTE",
  "data": "28/03/2018",
  "itens": [
    {"produto": "MONSTER", "quantidade": 1.0, "unidade": "UN",
     "preco_unitario": 8.0, "valor_total": 8.0}
  ],
  "valor_total": 43.0,
  "desconto": 0.0,
  "imagem_id": "cef0bbd0ab1b45b8a038476df006ff2f.png"
}
```

Todos os campos podem vir nulos. `valor_total` é o valor pago, já com desconto; `desconto` é o desconto total da compra.

| Status | Motivo |
|---|---|
| 200 | Nota extraída |
| 413 | Arquivo maior que `MAX_UPLOAD_MB` |
| 415 | Tipo diferente de JPEG ou PNG |
| 422 | Arquivo vazio, imagem inválida ou grande demais, ou nenhum texto reconhecido |
| 502 | LLM devolveu JSON inválido; o texto bruto vem em `detail.raw` |
| 503 | Ollama fora do ar, timeout ou modelo não baixado |

## POST /notas/confirmar — gravar a nota revisada

Recebe a nota revisada pelo usuário (mesmo formato da extração) e grava nota, itens e produtos numa transação.

**Requisição (`NotaConfirmarRequest`):**

```json
{
  "empresa": "SUPERMERCADO EXEMPLO",
  "data": "03/11/2026",
  "imagem_id": "cef0bbd0ab1b45b8a038476df006ff2f.jpg",
  "itens": [
    {"produto": "BISC. CHOC", "quantidade": 2, "unidade": "UN",
     "preco_unitario": 3.49, "valor_total": 6.98}
  ],
  "valor_total": 6.98,
  "desconto": 0
}
```

- `data` é obrigatória; `itens` precisa de pelo menos um item.
- `imagem_id` é opcional e precisa seguir `^[0-9a-f]{32}\.(jpg|png)$`.
- `valor_total` vazio é calculado como soma dos itens − desconto; `valor_total` do item vazio é calculado como quantidade × preço.

**Resposta 201 (`NotaConfirmadaResponse`):**

```json
{
  "id": 12,
  "empresa": "SUPERMERCADO EXEMPLO",
  "data": "2026-11-03",
  "valor_total": 6.98,
  "desconto": 0.0,
  "imagem_id": "cef0bbd0ab1b45b8a038476df006ff2f.jpg",
  "itens": [
    {"id": 31, "produto_id": 7, "produto": "BISC. CHOC",
     "produto_normalizado": "biscoito chocolate", "quantidade": 2.0, "unidade": "UN",
     "preco_unitario": 3.49, "valor_total": 6.98}
  ]
}
```

Na resposta, `data` vem em AAAA-MM-DD, `produto` é o nome como veio na nota e `produto_normalizado` é o nome que identifica o produto.

| Status | Motivo |
|---|---|
| 201 | Nota gravada |
| 422 | Sem itens, sem data ou data inválida, item com campo inválido (produto vazio, quantidade ≤ 0, valor negativo), desconto maior que a soma dos itens, valor pago negativo, `imagem_id` fora do formato |

As regras completas estão em [03-regras-de-negocio.md](03-regras-de-negocio.md).

## Parâmetros comuns do painel

As rotas do painel são `GET` e só leem dados.

- `inicio` e `fim` (AAAA-MM-DD, inclusivos). Sem os dois: do dia 1 do mês corrente até hoje. Só `fim`: do dia 1 do mês de `fim` até `fim`.
- `limite`: inteiro de 1 a 50, padrão 10.
- Período inválido (início depois do fim, mais de 731 dias, mês no futuro): 422 com a explicação em `detail`.
- Parâmetro fora do formato ou do intervalo (ex.: `limite=0`, `mes=2026-1`): 422 de validação do FastAPI.

## GET /dashboard/resumo

Totais do período, comparação com o período anterior e previsão do mês corrente. Parâmetros: `inicio`, `fim`.

```json
{
  "inicio": "2026-11-01", "fim": "2026-11-14",
  "qtd_notas": 4, "total_gasto": 600.0, "ticket_medio": 150.0, "total_descontos": 20.0,
  "periodo_anterior": {"inicio": "2026-10-01", "fim": "2026-10-14", "qtd_notas": 3, "total_gasto": 500.0},
  "variacao_total_pct": 20.0,
  "projecao_mes": 1285.71
}
```

`variacao_total_pct` é nulo quando o período anterior não teve gasto. `projecao_mes` é nulo quando o período não é o mês corrente.

## GET /dashboard/evolucao/mensal

Gasto por mês, terminando no mês corrente. Parâmetro: `meses` (1 a 36, padrão 12). Meses sem compra vêm com zero.

```json
[
  {"mes": "2026-10", "total": 500.0, "qtd_notas": 3},
  {"mes": "2026-11", "total": 600.0, "qtd_notas": 4}
]
```

## GET /dashboard/evolucao/diaria

Gasto acumulado dia a dia no mês pedido e no mês anterior. Parâmetro: `mes` (AAAA-MM, padrão o mês corrente; não pode estar no futuro). A série do mês corrente vai até hoje; a do mês anterior, até o último dia.

```json
{
  "atual":    {"mes": "2026-11", "total": 600.0,
               "dias": [{"dia": 1, "total": 0.0, "acumulado": 0.0},
                        {"dia": 2, "total": 150.0, "acumulado": 150.0}]},
  "anterior": {"mes": "2026-10", "total": 980.0, "dias": [...]}
}
```

## GET /dashboard/evolucao/dia-semana

Número de notas e gasto por dia da semana. Parâmetros: `inicio`, `fim`. Os sete dias sempre aparecem; `dia_semana` segue a ISO (1 = segunda, 7 = domingo).

```json
[
  {"dia_semana": 1, "nome": "segunda", "qtd_notas": 0, "total": 0.0},
  {"dia_semana": 6, "nome": "sábado", "qtd_notas": 3, "total": 450.0}
]
```

## GET /dashboard/economia

Descontos por mês e percentual sobre o valor bruto (valor pago + desconto). Parâmetros: `inicio`, `fim`.

```json
{
  "inicio": "2026-11-01", "fim": "2026-11-14",
  "total_descontos": 20.0, "total_bruto": 620.0, "pct_desconto": 3.2,
  "meses": [{"mes": "2026-11", "descontos": 20.0, "valor_pago": 600.0,
             "valor_bruto": 620.0, "pct_desconto": 3.2}]
}
```

## GET /dashboard/produtos

Ranking de produtos no período. Parâmetros: `inicio`, `fim`, `ordem` (`gasto`, padrão, ou `frequencia`), `limite`. `compras` é o número de notas em que o produto aparece.

```json
[
  {"produto_id": 7, "nome": "CARNE MOIDA", "total_gasto": 89.7, "compras": 3, "ultima_compra": "2026-11-12"}
]
```

## GET /dashboard/produtos/variacao-preco

Primeiro e último preço unitário de cada produto no período, por unidade, com a maior alta primeiro. Parâmetros: `inicio`, `fim`, `limite`. Só entram produtos comprados em pelo menos duas datas diferentes no período.

```json
[
  {"produto_id": 3, "nome": "LEITE INTEGRAL 1L", "unidade": "UN",
   "preco_inicial": 4.99, "data_inicial": "2026-09-03",
   "preco_atual": 5.49, "data_atual": "2026-11-10", "variacao_pct": 10.0}
]
```

## GET /produtos/{produto_id}

Detalhe de um produto: histórico de preços pagos, último preço em cada estabelecimento (do mais barato ao mais caro) e consumo por mês e unidade. Considera todas as datas, sem filtro de período. Produto inexistente: 404.

```json
{
  "produto_id": 3, "nome": "LEITE INTEGRAL 1L", "nome_normalizado": "leite integral 1l",
  "historico_precos": [
    {"data_compra": "2026-09-03", "estabelecimento": "MERCADO A", "valor_unitario": 4.99, "unidade": "UN", "quantidade": 2.0}
  ],
  "precos_por_estabelecimento": [
    {"estabelecimento": "MERCADO A", "unidade": "UN", "valor_unitario": 5.49, "data_compra": "2026-11-10"}
  ],
  "consumo_mensal": [
    {"mes": "2026-09-01", "unidade": "UN", "quantidade": 2.0, "total": 9.98}
  ]
}
```

O nome do estabelecimento em `precos_por_estabelecimento` vem em maiúsculas, porque o agrupamento não diferencia maiúsculas. Em `consumo_mensal`, `mes` é o primeiro dia do mês.

## Erros: tabela geral

| Status | Quando acontece |
|---|---|
| 404 | Produto inexistente em `/produtos/{id}` |
| 413 | Upload maior que o limite |
| 415 | Upload que não é JPEG nem PNG |
| 422 | Dados inválidos (upload, nota, item, período ou parâmetro) |
| 502 | Saída inválida do LLM |
| 503 | Ollama indisponível |

O app traduz esses códigos em mensagens em português; ver [10-app-mobile.md](10-app-mobile.md).
