from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from db.models import Produto
from repositories.interfaces import ProdutoDTO


class SqlAlchemyProdutoRepository:
    def __init__(self, session: Session):
        self._session = session

    def obter_ou_criar(self, nome_exibicao: str, nome_normalizado: str) -> ProdutoDTO:
        colunas = (Produto.id, Produto.nome, Produto.nome_normalizado)
        stmt = (
            pg_insert(Produto)
            .values(nome=nome_exibicao, nome_normalizado=nome_normalizado)
            .on_conflict_do_nothing(index_elements=[Produto.nome_normalizado])
            .returning(*colunas)
        )
        row = self._session.execute(stmt).first()
        if row is None:
            row = self._session.execute(
                select(*colunas).where(Produto.nome_normalizado == nome_normalizado)
            ).first()
        self._session.flush()
        return ProdutoDTO(id=row.id, nome=row.nome, nome_normalizado=row.nome_normalizado)
