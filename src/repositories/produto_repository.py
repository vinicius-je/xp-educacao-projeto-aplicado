from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from db.models import Produto
from repositories.interfaces import ProdutoDTO


class SqlAlchemyProdutoRepository:
    def __init__(self, session: Session):
        self._session = session

    def obter_ou_criar(self, nome_normalizado: str) -> ProdutoDTO:
        stmt = (
            pg_insert(Produto)
            .values(nome=nome_normalizado)
            .on_conflict_do_nothing(index_elements=[Produto.nome])
            .returning(Produto.id, Produto.nome)
        )
        row = self._session.execute(stmt).first()
        if row is None:
            row = self._session.execute(
                select(Produto.id, Produto.nome).where(Produto.nome == nome_normalizado)
            ).first()
        self._session.flush()
        return ProdutoDTO(id=row.id, nome=row.nome)
