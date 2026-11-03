"""Atualiza um banco criado antes da normalização de nomes de produto, sem apagar dados.

Deixa o esquema igual ao de docker/postgres/init.sql:
- produtos.nome_normalizado (único), preenchido com utils.texto.normalizar_nome_produto;
  produtos.nome deixa de ser único e vira o nome de exibição;
- itens_produtos.produto_nome_original, preenchido com o nome que o produto tinha;
- índices usados pelo dashboard;
- nota_fiscal.desconto NOT NULL (bancos antigos permitiam nulo; nulo vira 0, como a API grava).

Tudo roda numa transação: se algo falhar, nada muda. Pode ser executado mais de uma vez.
Se dois produtos existentes tiverem o mesmo nome normalizado, para sem alterar nada:
mesclar produtos é uma decisão manual.

Uso (com o Postgres no ar e o .env configurado):
    python scripts/migrar_normalizacao_produtos.py
"""

import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'src'))

from sqlalchemy import inspect, text  # noqa: E402

from db.connection import get_engine  # noqa: E402
from utils.texto import normalizar_nome_produto  # noqa: E402

TAMANHO_NOME = 255

INDICES = [
    'CREATE INDEX IF NOT EXISTS idx_nota_fiscal_data_compra ON nota_fiscal (data_compra)',
    'CREATE INDEX IF NOT EXISTS idx_itens_produtos_nota_fiscal_id '
    'ON itens_produtos (nota_fiscal_id)',
    'CREATE INDEX IF NOT EXISTS idx_itens_produtos_produto_id ON itens_produtos (produto_id)',
]


class MigracaoError(Exception):
    pass


def _colunas(conn, tabela):
    return {coluna['name'] for coluna in inspect(conn).get_columns(tabela)}


def _migrar_produtos(conn):
    if 'nome_normalizado' not in _colunas(conn, 'produtos'):
        conn.execute(text('ALTER TABLE produtos ADD COLUMN nome_normalizado VARCHAR(255)'))

    produtos = conn.execute(text('SELECT id, nome, nome_normalizado FROM produtos')).all()
    normalizados = {}
    for produto in produtos:
        normalizado = produto.nome_normalizado or (
            normalizar_nome_produto(produto.nome)[:TAMANHO_NOME].rstrip()
        )
        if not normalizado:
            raise MigracaoError(f'Produto {produto.id} ({produto.nome!r}) fica sem nome normalizado.')
        normalizados[produto.id] = normalizado

    por_nome = defaultdict(list)
    for produto in produtos:
        por_nome[normalizados[produto.id]].append(f'{produto.id} {produto.nome!r}')
    conflitos = {nome: ids for nome, ids in por_nome.items() if len(ids) > 1}
    if conflitos:
        detalhes = '\n'.join(f'  {nome!r}: {", ".join(ids)}' for nome, ids in conflitos.items())
        raise MigracaoError('Produtos que ficariam com o mesmo nome normalizado:\n' + detalhes)

    for produto in produtos:
        if produto.nome_normalizado is None:
            conn.execute(
                text('UPDATE produtos SET nome_normalizado = :n WHERE id = :id'),
                {'n': normalizados[produto.id], 'id': produto.id},
            )
    print(f'produtos: {len(produtos)} com nome normalizado')

    conn.execute(text('ALTER TABLE produtos ALTER COLUMN nome_normalizado SET NOT NULL'))
    conn.execute(text("""
        DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_constraint
                           WHERE conname = 'produtos_nome_normalizado_key') THEN
                ALTER TABLE produtos
                    ADD CONSTRAINT produtos_nome_normalizado_key UNIQUE (nome_normalizado);
            END IF;
        END $$
    """))
    # O nome passa a ser só de exibição: nomes iguais com grafias diferentes podem coexistir
    conn.execute(text('ALTER TABLE produtos DROP CONSTRAINT IF EXISTS produtos_nome_key'))


def _migrar_itens(conn):
    conn.execute(text(
        'ALTER TABLE itens_produtos ADD COLUMN IF NOT EXISTS produto_nome_original VARCHAR(255)'
    ))
    # Antes não se guardava o texto de cada item: o melhor disponível é o nome do produto
    resultado = conn.execute(text("""
        UPDATE itens_produtos i SET produto_nome_original = p.nome
        FROM produtos p
        WHERE p.id = i.produto_id AND i.produto_nome_original IS NULL
    """))
    print(f'itens_produtos: {resultado.rowcount} com nome original preenchido')
    conn.execute(text(
        'ALTER TABLE itens_produtos ALTER COLUMN produto_nome_original SET NOT NULL'
    ))


def _migrar_notas(conn):
    resultado = conn.execute(text('UPDATE nota_fiscal SET desconto = 0 WHERE desconto IS NULL'))
    print(f'nota_fiscal: {resultado.rowcount} descontos nulos trocados por 0')
    conn.execute(text('ALTER TABLE nota_fiscal ALTER COLUMN desconto SET NOT NULL'))


def migrar(engine):
    with engine.begin() as conn:
        _migrar_produtos(conn)
        _migrar_itens(conn)
        _migrar_notas(conn)
        for indice in INDICES:
            conn.execute(text(indice))
    print('índices do dashboard: ok')


if __name__ == '__main__':
    try:
        migrar(get_engine())
    except MigracaoError as erro:
        print(f'Migração cancelada, nada foi alterado.\n{erro}', file=sys.stderr)
        sys.exit(1)
    print('Migração concluída.')
