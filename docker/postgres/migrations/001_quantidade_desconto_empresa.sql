-- Aplica em um banco criado com a versão anterior do init.sql.
-- Uso: ver seção "Banco criado com uma versão anterior" no README.md
-- Quantidades já gravadas com 2 casas continuam arredondadas.

BEGIN;

ALTER TABLE itens_produtos ALTER COLUMN quantidade TYPE DECIMAL(10,3);
ALTER TABLE itens_produtos ADD COLUMN IF NOT EXISTS unidade VARCHAR(5);
ALTER TABLE itens_produtos ADD COLUMN IF NOT EXISTS desconto DECIMAL(10,2) NOT NULL DEFAULT 0;

ALTER TABLE nota_fiscal ADD COLUMN IF NOT EXISTS empresa VARCHAR(255);
ALTER TABLE nota_fiscal ADD COLUMN IF NOT EXISTS imagem_id VARCHAR(64);

COMMIT;
