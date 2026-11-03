from datetime import date
from decimal import ROUND_HALF_UP, Decimal

from repositories.interfaces import (
    ItemParaPersistir,
    NotaFiscalCriada,
    NotaFiscalRepositoryPort,
    ProdutoRepositoryPort,
)
from utils.datas import parse_data_br
from utils.texto import normalizar_nome_produto

CENTAVOS = Decimal('0.01')
TAMANHO_NOME = 255  # VARCHAR(255) no banco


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

        data_compra = self._parse_data(nota.data)

        # Valida tudo antes de criar produtos no banco
        itens_validados = []
        for item in nota.itens:
            nome_original, nome_normalizado = self._nomes_do_produto(item.produto)

            quantidade = self._to_decimal_obrigatorio(item.quantidade, 'quantidade')
            if quantidade <= 0:
                raise ItemInvalidoError('Quantidade deve ser maior que zero: ' + nome_original)

            valor_unitario = self._to_decimal_obrigatorio(item.preco_unitario, 'preco_unitario')
            if valor_unitario < 0:
                raise ItemInvalidoError('Preço unitário negativo: ' + nome_original)

            valor_total_item = self._to_decimal(item.valor_total)
            if valor_total_item is None:
                valor_total_item = (quantidade * valor_unitario).quantize(
                    CENTAVOS, rounding=ROUND_HALF_UP
                )
            if valor_total_item < 0:
                raise ItemInvalidoError('Valor total negativo: ' + nome_original)

            itens_validados.append(
                (nome_original, nome_normalizado, quantidade,
                 self._normalizar_unidade(item.unidade), valor_unitario, valor_total_item)
            )

        valor_bruto = sum((valor_total for *_, valor_total in itens_validados), Decimal('0.00'))

        # Desconto é da nota inteira; LLM pode devolver com sinal (ex.: -1.10)
        desconto = abs(self._to_decimal(nota.desconto) or Decimal('0.00'))
        if desconto > valor_bruto:
            raise ItemInvalidoError('Desconto maior que a soma dos itens.')

        # valor_total da nota = valor pago; sem ele, soma dos itens - desconto
        valor_total_nota = self._to_decimal(nota.valor_total)
        if valor_total_nota is None:
            valor_total_nota = (valor_bruto - desconto).quantize(CENTAVOS, rounding=ROUND_HALF_UP)
        if valor_total_nota < 0:
            raise ItemInvalidoError('Valor total da nota negativo.')

        itens_para_persistir = []
        for (nome_original, nome_normalizado, quantidade, unidade, valor_unitario,
             valor_total_item) in itens_validados:
            # Mesmo nome normalizado = mesmo produto ("BISC CHOC" e "Biscoito Chocolate")
            produto = self._produto_repository.obter_ou_criar(nome_original, nome_normalizado)
            itens_para_persistir.append(
                ItemParaPersistir(
                    produto_id=produto.id,
                    produto_nome_original=nome_original,
                    produto_nome_normalizado=produto.nome_normalizado,
                    quantidade=quantidade,
                    unidade=unidade,
                    valor_unitario=valor_unitario,
                    valor_total=valor_total_item,
                )
            )

        return self._nota_fiscal_repository.criar_nota_com_itens(
            empresa=self._normalizar_empresa(nota.empresa),
            data_compra=data_compra,
            desconto=desconto,
            valor_total=valor_total_nota,
            imagem_id=getattr(nota, 'imagem_id', None),
            itens=itens_para_persistir,
        )

    @staticmethod
    def _nomes_do_produto(nome):
        """(nome como veio na nota, nome normalizado que identifica o produto)."""
        if nome is None or not nome.strip():
            raise ItemInvalidoError('Item com produto vazio ou nulo.')
        original = nome.strip()[:TAMANHO_NOME]
        normalizado = normalizar_nome_produto(original)[:TAMANHO_NOME].rstrip()
        if not normalizado:
            raise ItemInvalidoError('Nome de produto sem letras ou números: ' + original)
        return original, normalizado

    @staticmethod
    def _normalizar_unidade(unidade):
        if unidade is None or not unidade.strip():
            return None
        return unidade.strip().upper()[:5]

    @staticmethod
    def _normalizar_empresa(empresa):
        if empresa is None or not empresa.strip():
            return None
        return empresa.strip()[:255]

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
        data = parse_data_br(valor)
        if data is None:
            raise ItemInvalidoError('Formato de data invalido (esperado DD/MM/YYYY): ' + valor)
        return data
