-- Esquema completo do banco. Roda automaticamente só quando o volume do Postgres é criado.
-- Mudou este arquivo? Recrie o banco (ver "Recriar o banco" no README.md).

CREATE TABLE produtos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL UNIQUE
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
    valor_unitario DECIMAL(10,2) NOT NULL,
    quantidade DECIMAL(10,3) NOT NULL,
    unidade VARCHAR(5),
    valor_total DECIMAL(10,2) NOT NULL
);
