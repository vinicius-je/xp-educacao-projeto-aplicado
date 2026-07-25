from datetime import date, datetime
from decimal import ROUND_HALF_UP, Decimal

from repositories.interfaces import (
    ItemParaPersistir,
    NotaFiscalCriada,
    NotaFiscalRepositoryPort,
    ProdutoRepositoryPort,
)


class ItemInvalidoError(Exception):
    pass


class NotaSemItensError(Exception):
    pass


class NotaConfirmacaoService:
    def __init__(
        self,
        produto_repository: ProdutoRepositoryPort,
        nota_fiscal_repository: NotaFiscalRepositoryPort,
    ):
        self._produto_repository = produto_repository
        self._nota_fiscal_repository = nota_fiscal_repository

    def confirmar(self, nota) -> NotaFiscalCriada:
        if not nota.itens:
            raise NotaSemItensError('A nota precisa ter ao menos um item.')

        itens_para_persistir = []
        for item in nota.itens:
            nome_normalizado = self._normalizar_nome_produto(item.produto)
            produto = self._produto_repository.obter_ou_criar(nome_normalizado)

            quantidade = self._to_decimal_obrigatorio(item.quantidade, 'quantidade')
            valor_unitario = self._to_decimal_obrigatorio(item.preco_unitario, 'preco_unitario')
            valor_total_item = self._to_decimal(item.valor_total)
            if valor_total_item is None:
                valor_total_item = (quantidade * valor_unitario).quantize(
                    Decimal('0.01'), rounding=ROUND_HALF_UP
                )

            itens_para_persistir.append(
                ItemParaPersistir(
                    produto_id=produto.id,
                    produto_nome=produto.nome,
                    quantidade=quantidade,
                    valor_unitario=valor_unitario,
                    valor_total=valor_total_item,
                )
            )

        valor_total_nota = sum(
            (item.valor_total for item in itens_para_persistir), Decimal('0.00')
        )
        desconto = Decimal('0.00')
        data_compra = self._parse_data(nota.data)

        return self._nota_fiscal_repository.criar_nota_com_itens(
            data_compra=data_compra,
            desconto=desconto,
            valor_total=valor_total_nota,
            itens=itens_para_persistir,
        )

    @staticmethod
    def _normalizar_nome_produto(nome):
        if nome is None or not nome.strip():
            raise ItemInvalidoError('Item com produto vazio ou nulo.')
        return nome.strip().upper()

    @staticmethod
    def _to_decimal(valor):
        return None if valor is None else Decimal(str(valor))

    @staticmethod
    def _to_decimal_obrigatorio(valor, nome_campo):
        if valor is None:
            raise ItemInvalidoError('Item sem campo obrigatorio: ' + nome_campo)
        return Decimal(str(valor))

    @staticmethod
    def _parse_data(valor) -> date:
        if not valor:
            raise ItemInvalidoError('Nota sem data de compra.')
        try:
            return datetime.strptime(valor.strip(), '%d/%m/%Y').date()
        except ValueError:
            raise ItemInvalidoError('Formato de data invalido (esperado DD/MM/YYYY): ' + valor)
