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
    +string ProdutoNomeOriginal
    +decimal ValorUnitario
    +decimal Quantidade
    +string Unidade
    +decimal ValorTotal
  }

  class Produtos {
    +int id
    +string Nome
    +string NomeNormalizado
  }

  NotaFiscal "1" --> "*" ItensProdutos : contem
  Produtos "1" --> "*" ItensProdutos : referencia
```

## Atributos

### `produtos`
| Campo            | Tipo   | Observação                                          |
|------------------|--------|-----------------------------------------------------|
| id               | int    |                                                     |
| nome             | string | nome de exibição: o primeiro nome original visto    |
| nome_normalizado | string | único; identifica o produto (`utils/texto.py`)      |

### `nota_fiscal`
| Campo       | Tipo          | Observação                                  |
|-------------|---------------|---------------------------------------------|
| id          | int           |                                             |
| empresa     | string        | nome do estabelecimento                     |
| valor_total | decimal(10,2) | valor pago (já com desconto)                |
| desconto    | decimal(10,2) | desconto total da compra                    |
| data_compra | date          |                                             |
| imagem_id   | string        | arquivo da imagem original no storage       |

### `itens_produtos`
| Campo          | Tipo          | Observação                                   |
|----------------|---------------|----------------------------------------------|
| id             | int           |                                              |
| produto_nome_original | string | nome como veio na nota (revisado pelo usuário) |
| valor_unitario | decimal(10,2) |                                              |
| quantidade     | decimal(10,3) | 3 casas: itens em KG (ex.: 0,176)            |
| unidade        | string        | `UN` ou `KG`                                 |
| valor_total    | decimal(10,2) | valor do item como impresso no cupom         |

## Relacionamentos

- `nota_fiscal` **1 —— N** `itens_produtos` (uma nota tem vários itens)
- `produtos` **1 —— N** `itens_produtos` (um produto aparece em vários itens)
- `itens_produtos` resolve o **N:N** entre `produtos` e `nota_fiscal`, guardando
  `valor_unitario`, `quantidade`, `unidade` e `valor_total` de cada linha da compra.
- O desconto é da nota inteira (`nota_fiscal.desconto`), não de cada item.
