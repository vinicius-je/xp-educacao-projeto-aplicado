from datetime import date
from decimal import Decimal
from typing import Optional

from sqlalchemy.orm import Session

from db.models import ItemProduto, NotaFiscal
from repositories.interfaces import ItemNotaCriado, ItemParaPersistir, NotaFiscalCriada


class SqlAlchemyNotaFiscalRepository:
    def __init__(self, session: Session):
        self._session = session

    def criar_nota_com_itens(
        self,
        empresa: Optional[str],
        data_compra: date,
        desconto: Decimal,
        valor_total: Decimal,
        imagem_id: Optional[str],
        itens: list[ItemParaPersistir],
    ) -> NotaFiscalCriada:
        nota = NotaFiscal(
            empresa=empresa,
            data_compra=data_compra,
            desconto=desconto,
            valor_total=valor_total,
            imagem_id=imagem_id,
        )
        self._session.add(nota)
        self._session.flush()

        itens_criados = []
        for item in itens:
            registro = ItemProduto(
                nota_fiscal_id=nota.id,
                produto_id=item.produto_id,
                produto_nome_original=item.produto_nome_original,
                valor_unitario=item.valor_unitario,
                quantidade=item.quantidade,
                unidade=item.unidade,
                valor_total=item.valor_total,
            )
            self._session.add(registro)
            self._session.flush()
            itens_criados.append(
                ItemNotaCriado(
                    id=registro.id,
                    produto_id=item.produto_id,
                    produto_nome_original=item.produto_nome_original,
                    produto_nome_normalizado=item.produto_nome_normalizado,
                    quantidade=item.quantidade,
                    unidade=item.unidade,
                    valor_unitario=item.valor_unitario,
                    valor_total=item.valor_total,
                )
            )

        return NotaFiscalCriada(
            id=nota.id,
            empresa=nota.empresa,
            data_compra=nota.data_compra,
            valor_total=nota.valor_total,
            desconto=nota.desconto,
            imagem_id=nota.imagem_id,
            itens=itens_criados,
        )
