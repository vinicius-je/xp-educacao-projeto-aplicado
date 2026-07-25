# Modelagem de Dados — Nota Fiscal

Modelo relacional do domínio: uma **nota fiscal** contém vários **itens**, cada item
referencia um **produto**. `itens_produtos` é a tabela associativa entre `nota_fiscal`
e `produtos`, com atributos próprios (valor, quantidade).

## Diagrama ER

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {
    'primaryColor': '#1a1a1a',
    'primaryTextColor': '#ffffff',
    'primaryBorderColor': '#ffffff',
    'lineColor': '#ffffff',
    'attributeBackgroundColorOdd': '#1a1a1a',
    'attributeBackgroundColorEven': '#1a1a1a'
}}}%%
erDiagram
    NOTA_FISCAL ||--o{ ITENS_PRODUTOS : contem
    PRODUTOS    ||--o{ ITENS_PRODUTOS : referencia

    PRODUTOS {
        int    id
        string nome
    }

    NOTA_FISCAL {
        int     id
        decimal valor_total
        decimal desconto
        date    data_compra
    }

    ITENS_PRODUTOS {
        int     id
        decimal valor_unitario
        decimal quantidade
        decimal valor_total
    }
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
