"""Testes contra um Postgres de verdade, num banco separado (<POSTGRES_DB>_test).

O banco de teste é criado se não existir e recebe o esquema de docker/postgres/init.sql a cada
execução. Cada teste roda numa transação desfeita no final. Sem Postgres acessível (ex.: Docker
parado), os testes são pulados.
"""

import pytest
from sqlalchemy import URL, create_engine, text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

import config

INIT_SQL = config.BASE_DIR / 'docker' / 'postgres' / 'init.sql'
BANCO_TESTE = f'{config.POSTGRES_DB}_test'


def _url(banco: str) -> URL:
    return URL.create(
        'postgresql+psycopg2',
        username=config.POSTGRES_USER,
        password=config.POSTGRES_PASSWORD,
        host=config.POSTGRES_HOST,
        port=config.POSTGRES_PORT,
        database=banco,
    )


def pytest_collection_modifyitems(items):
    for item in items:
        if 'integracao' in item.nodeid:
            item.add_marker(pytest.mark.integracao)


@pytest.fixture(scope='session')
def engine():
    if not config.POSTGRES_PASSWORD:
        pytest.skip('POSTGRES_PASSWORD não definido')

    admin = create_engine(_url(config.POSTGRES_DB), isolation_level='AUTOCOMMIT')
    try:
        with admin.connect() as conn:
            existe = conn.execute(
                text('SELECT 1 FROM pg_database WHERE datname = :nome'), {'nome': BANCO_TESTE}
            ).scalar()
            if not existe:
                conn.execute(text(f'CREATE DATABASE "{BANCO_TESTE}"'))
    except OperationalError as erro:
        pytest.skip(f'Postgres indisponível: {erro.orig}')
    finally:
        admin.dispose()

    engine = create_engine(_url(BANCO_TESTE))
    with engine.begin() as conn:
        # Esquema sempre igual ao init.sql atual
        conn.execute(text('DROP SCHEMA public CASCADE; CREATE SCHEMA public'))
        conn.exec_driver_sql(INIT_SQL.read_text(encoding='utf-8'))
    yield engine
    engine.dispose()


@pytest.fixture
def db(engine):
    """Sessão cujo trabalho é todo desfeito ao fim do teste (inclusive commits)."""
    conexao = engine.connect()
    transacao = conexao.begin()
    sessao = Session(bind=conexao, join_transaction_mode='create_savepoint')
    try:
        yield sessao
    finally:
        sessao.close()
        transacao.rollback()
        conexao.close()
