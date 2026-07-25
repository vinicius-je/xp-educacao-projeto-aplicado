from datetime import date
from decimal import Decimal

from sqlalchemy import Date, ForeignKey, Numeric, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class Produto(Base):
    __tablename__ = 'produtos'

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)


class NotaFiscal(Base):
    __tablename__ = 'nota_fiscal'

    id: Mapped[int] = mapped_column(primary_key=True)
    valor_total: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    desconto: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=0)
    data_compra: Mapped[date] = mapped_column(Date, nullable=False)

    itens: Mapped[list['ItemProduto']] = relationship(back_populates='nota_fiscal')


class ItemProduto(Base):
    __tablename__ = 'itens_produtos'

    id: Mapped[int] = mapped_column(primary_key=True)
    nota_fiscal_id: Mapped[int] = mapped_column(ForeignKey('nota_fiscal.id'), nullable=False)
    produto_id: Mapped[int] = mapped_column(ForeignKey('produtos.id'), nullable=False)
    valor_unitario: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    quantidade: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    valor_total: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    nota_fiscal: Mapped['NotaFiscal'] = relationship(back_populates='itens')
    produto: Mapped['Produto'] = relationship()
