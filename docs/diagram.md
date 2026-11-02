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
    +string Empresa
    +decimal ValorTotal
    +decimal Desconto
    +date DataCompra
    +string ImagemId
  }

  class ItensProdutos {
    +int id
    +decimal ValorUnitario
    +decimal Quantidade
    +string Unidade
    +decimal ValorTotal
    +decimal Desconto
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
| Campo       | Tipo          | Observação                                  |
|-------------|---------------|---------------------------------------------|
| id          | int           |                                             |
| empresa     | string        | nome do estabelecimento                     |
| valor_total | decimal(10,2) | valor líquido: soma dos itens − desconto    |
| desconto    | decimal(10,2) | soma dos descontos dos itens                |
| data_compra | date          |                                             |
| imagem_id   | string        | arquivo da imagem original no storage       |

### `itens_produtos`
| Campo          | Tipo          | Observação                                   |
|----------------|---------------|----------------------------------------------|
| id             | int           |                                              |
| valor_unitario | decimal(10,2) |                                              |
| quantidade     | decimal(10,3) | 3 casas: itens em KG (ex.: 0,176)            |
| unidade        | string        | `UN` ou `KG`                                 |
| valor_total    | decimal(10,2) | valor bruto do item (antes do desconto)      |
| desconto       | decimal(10,2) | desconto do item (positivo)                  |

## Relacionamentos

- `nota_fiscal` **1 —— N** `itens_produtos` (uma nota tem vários itens)
- `produtos` **1 —— N** `itens_produtos` (um produto aparece em vários itens)
- `itens_produtos` resolve o **N:N** entre `produtos` e `nota_fiscal`, guardando
  `valor_unitario`, `quantidade`, `unidade`, `valor_total` e `desconto` de cada linha da compra.
