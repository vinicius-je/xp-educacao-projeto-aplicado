from datetime import date
from decimal import Decimal
from typing import Optional

from sqlalchemy import Date, ForeignKey, Numeric, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Produto(Base):
    __tablename__ = 'produtos'

    id: Mapped[int] = mapped_column(primary_key=True)
    # Nome para exibição (primeiro nome original visto); o produto é identificado pelo normalizado
    nome: Mapped[str] = mapped_column(String(255), nullable=False)
    nome_normalizado: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)


class NotaFiscal(Base):
    __tablename__ = 'nota_fiscal'

    id: Mapped[int] = mapped_column(primary_key=True)
    empresa: Mapped[Optional[str]] = mapped_column(String(255))
    valor_total: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    desconto: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    data_compra: Mapped[date] = mapped_column(Date, nullable=False)
    imagem_id: Mapped[Optional[str]] = mapped_column(String(64))

    itens: Mapped[list['ItemProduto']] = relationship(back_populates='nota_fiscal')


class ItemProduto(Base):
    __tablename__ = 'itens_produtos'

    id: Mapped[int] = mapped_column(primary_key=True)
    nota_fiscal_id: Mapped[int] = mapped_column(ForeignKey('nota_fiscal.id'), nullable=False)
    produto_id: Mapped[int] = mapped_column(ForeignKey('produtos.id'), nullable=False)
    produto_nome_original: Mapped[str] = mapped_column(String(255), nullable=False)
    valor_unitario: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    quantidade: Mapped[Decimal] = mapped_column(Numeric(10, 3), nullable=False)
    unidade: Mapped[Optional[str]] = mapped_column(String(5))
    valor_total: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    nota_fiscal: Mapped['NotaFiscal'] = relationship(back_populates='itens')
    produto: Mapped['Produto'] = relationship()
