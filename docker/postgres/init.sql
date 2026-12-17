-- Esquema completo do banco. Roda automaticamente só quando o volume do Postgres é criado.
-- Mudou este arquivo? Recrie o banco (ver "Recriar o banco" no GUIA_EXECUCAO.md).

CREATE TABLE produtos (
    id SERIAL PRIMARY KEY,
    -- Nome para exibição: o primeiro nome original visto para o produto
    nome VARCHAR(255) NOT NULL,
    -- Identifica o produto: ver utils/texto.py (normalizar_nome_produto)
    nome_normalizado VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE nota_fiscal (
    id SERIAL PRIMARY KEY,
    empresa VARCHAR(255),
    valor_total DECIMAL(10,2) NOT NULL,
    desconto DECIMAL(10,2) NOT NULL DEFAULT 0,
    data_compra DATE NOT NULL,
    imagem_id VARCHAR(64)
);

CREATE TABLE itens_produtos (
    id SERIAL PRIMARY KEY,
    nota_fiscal_id INTEGER NOT NULL REFERENCES nota_fiscal(id),
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    -- Nome do produto como veio na nota (já revisado pelo usuário)
    produto_nome_original VARCHAR(255) NOT NULL,
    valor_unitario DECIMAL(10,2) NOT NULL,
    quantidade DECIMAL(10,3) NOT NULL,
    unidade VARCHAR(5),
    valor_total DECIMAL(10,2) NOT NULL
);

-- Consultas do dashboard filtram por data e juntam itens às notas e aos produtos.
-- O Postgres não cria índice para chave estrangeira automaticamente.
CREATE INDEX idx_nota_fiscal_data_compra ON nota_fiscal (data_compra);
CREATE INDEX idx_itens_produtos_nota_fiscal_id ON itens_produtos (nota_fiscal_id);
CREATE INDEX idx_itens_produtos_produto_id ON itens_produtos (produto_id);
