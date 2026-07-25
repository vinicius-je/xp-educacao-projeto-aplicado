# Modelagem de Dados — Nota Fiscal

Modelo relacional do domínio: uma **nota fiscal** contém vários **itens**, cada item
referencia um **produto**. `itens_produtos` é a tabela associativa entre `nota_fiscal`
e `produtos`, com atributos próprios (valor, quantidade).

## Diagrama ER

```mermaid
flowchart LR
    NOTA_FISCAL["<b>NOTA_FISCAL</b><br>id<br>valor_total<br>desconto<br>data_compra"]
    ITENS_PRODUTOS["<b>ITENS_PRODUTOS</b><br>id<br>valor_unitario<br>quantidade<br>valor_total"]
    PRODUTOS["<b>PRODUTOS</b><br>id<br>nome"]

    NOTA_FISCAL -->|"1 : N contem"| ITENS_PRODUTOS
    PRODUTOS -->|"1 : N referencia"| ITENS_PRODUTOS

    classDef tabela fill:#1a1a1a,stroke:#ffffff,color:#ffffff;
    class NOTA_FISCAL,ITENS_PRODUTOS,PRODUTOS tabela;
```

## Atributos

### `produtos`
| Campo | Tipo   |
|-------|--------|
| id    | int    |
| nome  | string |

### `nota_fiscal`
| Campo       | Tipo    |
|-------------|---------|
| id          | int     |
| valor_total | decimal |
| desconto    | decimal |
| data_compra | date    |

### `itens_produtos`
| Campo          | Tipo    |
|----------------|---------|
| id             | int     |
| valor_unitario | decimal |
| quantidade     | decimal |
| valor_total    | decimal |

## Relacionamentos

- `nota_fiscal` **1 —— N** `itens_produtos` (uma nota tem vários itens)
- `produtos` **1 —— N** `itens_produtos` (um produto aparece em vários itens)
- `itens_produtos` resolve o **N:N** entre `produtos` e `nota_fiscal`, guardando
  `valor_unitario`, `quantidade` e `valor_total` de cada linha da compra.
