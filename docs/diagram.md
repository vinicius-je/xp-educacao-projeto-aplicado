# Modelagem de Dados — Nota Fiscal

Modelo relacional do domínio: uma **nota fiscal** contém vários **itens**, cada item
referencia um **produto**. `itens_produtos` é a tabela associativa entre `nota_fiscal`
e `produtos`, com atributos próprios (valor, quantidade).

## Diagrama ER

```mermaid
classDiagram
direction LR

  class NotaFiscal {
    +int id
    +decimal ValorTotal
    +decimal Desconto
    +date DataCompra
  }

  class ItensProdutos {
    +int id
    +decimal ValorUnitario
    +decimal Quantidade
    +decimal ValorTotal
  }

  class Produtos {
    +int id
    +string Nome
  }

  NotaFiscal "1" --> "*" ItensProdutos : contem
  Produtos "1" --> "*" ItensProdutos : referencia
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
