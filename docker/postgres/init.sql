CREATE TABLE produtos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE nota_fiscal (
    id SERIAL PRIMARY KEY,
    valor_total DECIMAL(10,2) NOT NULL,
    desconto DECIMAL(10,2) DEFAULT 0,
    data_compra DATE NOT NULL
);

CREATE TABLE itens_produtos (
    id SERIAL PRIMARY KEY,
    nota_fiscal_id INTEGER NOT NULL REFERENCES nota_fiscal(id),
    produto_id INTEGER NOT NULL REFERENCES produtos(id),
    valor_unitario DECIMAL(10,2) NOT NULL,
    quantidade DECIMAL(10,2) NOT NULL,
    valor_total DECIMAL(10,2) NOT NULL
);
