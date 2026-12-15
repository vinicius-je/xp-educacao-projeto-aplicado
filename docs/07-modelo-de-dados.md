---
titulo: Modelo de dados
descricao: Tabelas nota_fiscal, itens_produtos e produtos no PostgreSQL - colunas, tipos, restrições, índices, relacionamentos, exemplo de registro e consultas comuns.
tags: [banco-de-dados, postgres, modelo-de-dados, tabelas, indices, er]
atualizado: 2026-12-14
fontes:
  - docker/postgres/init.sql
  - src/db/models.py
  - src/repositories/nota_fiscal_repository.py
  - src/repositories/produto_repository.py
  - docs/diagram.md
---

# Modelo de dados

O banco PostgreSQL 16 tem três tabelas. Uma **nota fiscal** contém vários **itens**, e cada item referencia um **produto**. A tabela `itens_produtos` resolve a relação N:N entre notas e produtos e guarda os dados de cada linha da compra. O esquema completo está em `docker/postgres/init.sql`; os modelos ORM equivalentes, em `src/db/models.py`.

## Diagrama entidade-relacionamento

```mermaid
erDiagram
  NOTA_FISCAL ||--|{ ITENS_PRODUTOS : contem
  PRODUTOS ||--o{ ITENS_PRODUTOS : referencia
  NOTA_FISCAL {
    int id PK
    varchar empresa
    decimal valor_total
    decimal desconto
    date data_compra
    varchar imagem_id
  }
  ITENS_PRODUTOS {
    int id PK
    int nota_fiscal_id FK
    int produto_id FK
    varchar produto_nome_original
    decimal valor_unitario
    decimal quantidade
    varchar unidade
    decimal valor_total
  }
  PRODUTOS {
    int id PK
    varchar nome
    varchar nome_normalizado UK
  }
```

## Tabela nota_fiscal

Uma linha por compra confirmada pelo usuário.

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| `id` | SERIAL | não | Chave primária |
| `empresa` | VARCHAR(255) | sim | Nome do estabelecimento |
| `valor_total` | DECIMAL(10,2) | não | Valor pago, já com desconto |
| `desconto` | DECIMAL(10,2) | não (padrão 0) | Desconto total da compra, sempre positivo |
| `data_compra` | DATE | não | Data da compra |
| `imagem_id` | VARCHAR(64) | sim | Nome do arquivo da foto original no armazenamento |

O desconto é da nota inteira, não de cada item. Valor bruto da compra = `valor_total + desconto`.

## Tabela itens_produtos

Uma linha por item da nota (linha do cupom).

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| `id` | SERIAL | não | Chave primária |
| `nota_fiscal_id` | INTEGER | não | FK para `nota_fiscal(id)` |
| `produto_id` | INTEGER | não | FK para `produtos(id)` |
| `produto_nome_original` | VARCHAR(255) | não | Nome como veio na nota, já revisado pelo usuário |
| `valor_unitario` | DECIMAL(10,2) | não | Preço unitário (por UN ou por KG) |
| `quantidade` | DECIMAL(10,3) | não | 3 casas para itens por peso (ex.: 0,176) |
| `unidade` | VARCHAR(5) | sim | Unidade em maiúsculas, normalmente `UN` ou `KG` |
| `valor_total` | DECIMAL(10,2) | não | Valor do item como impresso no cupom |

## Tabela produtos

Catálogo de produtos, criado automaticamente na confirmação das notas.

| Coluna | Tipo | Nulo | Descrição |
|---|---|---|---|
| `id` | SERIAL | não | Chave primária |
| `nome` | VARCHAR(255) | não | Nome de exibição: o primeiro nome original visto |
| `nome_normalizado` | VARCHAR(255) | não, único | Identifica o produto (ver [06-normalizacao-produtos.md](06-normalizacao-produtos.md)) |

## Relacionamentos

- `nota_fiscal` 1 — N `itens_produtos`: uma nota tem um ou mais itens.
- `produtos` 1 — N `itens_produtos`: um produto aparece em vários itens, de notas diferentes.
- `itens_produtos` resolve o N:N entre `produtos` e `nota_fiscal`, guardando preço unitário, quantidade, unidade e valor de cada linha da compra.

## Índices

O Postgres não cria índice para chave estrangeira automaticamente. As consultas do painel filtram por data e juntam itens a notas e produtos, por isso existem:

- `idx_nota_fiscal_data_compra` em `nota_fiscal (data_compra)`;
- `idx_itens_produtos_nota_fiscal_id` em `itens_produtos (nota_fiscal_id)`;
- `idx_itens_produtos_produto_id` em `itens_produtos (produto_id)`;
- índice único implícito em `produtos (nome_normalizado)`.

## Como uma nota é gravada

Na confirmação, dentro de uma transação:

1. Para cada item, o produto é obtido ou criado pelo nome normalizado (`INSERT ... ON CONFLICT (nome_normalizado) DO NOTHING RETURNING`; se já existia, um `SELECT` busca o registro).
2. A nota é inserida em `nota_fiscal`.
3. Cada item é inserido em `itens_produtos` com o `produto_id` e o nome original.
4. O `commit` acontece na rota; em erro, `rollback`.

## Exemplo de registro

Uma compra com desconto e um item vendido por peso:

```
nota_fiscal:     id=1, empresa='SUPERMERCADO EXEMPLO', valor_total=17.85, desconto=1.10,
                 data_compra=2026-11-03, imagem_id='cef0bbd0ab1b45b8a038476df006ff2f.jpg'
produtos:        id=1, nome='LEITE INTEGRAL 1L', nome_normalizado='leite integral 1l'
                 id=2, nome='BANANA PRATA',      nome_normalizado='banana prata'
itens_produtos:  nota=1, produto=1, original='LEITE INTEGRAL 1L', qtd=2.000, UN, unit=4.99, total=9.98
                 nota=1, produto=2, original='BANANA PRATA', qtd=1.500, KG, unit=5.98, total=8.97
```

Soma dos itens = 18,95; desconto = 1,10; valor pago = 17,85.

## Consultas comuns

Gasto por mês:

```sql
SELECT date_trunc('month', data_compra)::date AS mes, SUM(valor_total) AS total, COUNT(*) AS notas
FROM nota_fiscal
GROUP BY 1 ORDER BY 1;
```

Histórico de preço de um produto:

```sql
SELECT n.data_compra, n.empresa, i.valor_unitario, i.unidade
FROM itens_produtos i JOIN nota_fiscal n ON n.id = i.nota_fiscal_id
WHERE i.produto_id = :produto_id
ORDER BY n.data_compra, i.id;
```

As consultas completas do painel ficam em `src/repositories/dashboard_repository.py` e estão descritas em [09-dashboard-indicadores.md](09-dashboard-indicadores.md).

## Criar, recriar e atualizar o banco

- **Criação:** o `init.sql` roda automaticamente só quando o volume `postgres_data` é criado.
- **Recriar do zero:** `docker compose down`, apagar só o volume do banco (`docker volume rm <pasta>_postgres_data`) e subir de novo. Todos os dados do banco são apagados; o modelo do LLM e as fotos ficam.
- **Atualizar sem perder dados:** bancos anteriores à normalização usam `scripts/migrar_normalizacao_produtos.py`, transacional e idempotente.
- **Não há ferramenta de migração** (como Alembic). Mudou o esquema, atualize o `init.sql` e, se houver bancos em uso, escreva um script de migração.
