import pytest

from utils.abreviacoes import ABREVIACOES
from utils.texto import normalizar_nome_produto


@pytest.mark.parametrize(
    'nome, esperado',
    [
        # Exemplos do pedido, um por regra
        ('LEITE INTEGRAL', 'leite integral'),
        ('AÇÚCAR REFINADO', 'acucar refinado'),
        ('  leite   integral  ', 'leite integral'),
        ('LEITE-INTEGRAL', 'leite integral'),
        ('BISC CHOC', 'biscoito chocolate'),
        # Combinações vindas de cupom
        ('Bisc. Choc.', 'biscoito chocolate'),
        ('REFRIG. COCA-COLA 2L', 'refrigerante coca cola 2l'),
        ('PÃO  FRANCÊS\tKG', 'pao frances kg'),
        ('LEITE DESNAT. 1L', 'leite desnatado 1l'),
    ],
)
def test_normaliza(nome, esperado):
    assert normalizar_nome_produto(nome) == esperado


@pytest.mark.parametrize('nome', [None, '', '   ', '\t\n'])
def test_entrada_vazia_vira_texto_vazio(nome):
    assert normalizar_nome_produto(nome) == ''


def test_so_pontuacao_vira_texto_vazio():
    assert normalizar_nome_produto(' -- ./ ') == ''


@pytest.mark.parametrize(
    'nome, esperado',
    [
        # Separador decimal entre dígitos é preservado (vírgula vira ponto)
        ('AGUA 1,5L', 'agua 1.5l'),
        ('AGUA 1.5L', 'agua 1.5l'),
        ('CERVEJA 12X350ML', 'cerveja 12x350ml'),
        ('IOGURTE 0% GORDURA', 'iogurte 0% gordura'),
        ('REFRIGERANTE 600 ML', 'refrigerante 600 ml'),
    ],
)
def test_preserva_numeros_e_unidades(nome, esperado):
    assert normalizar_nome_produto(nome) == esperado


@pytest.mark.parametrize(
    'nome, esperado',
    [
        ('REFRIG ZERO', 'refrigerante zero'),
        ('IOG LIGHT', 'iogurte light'),
        ('CHOC DIET', 'chocolate diet'),
        ('SUCO S/AÇÚCAR', 'suco sem acucar'),
        ('AGUA C/ GAS', 'agua com gas'),
        ('LEITE INTEG', 'leite integral'),
    ],
)
def test_preserva_palavras_que_diferenciam_produtos(nome, esperado):
    assert normalizar_nome_produto(nome) == esperado


def test_nao_troca_parte_de_palavra():
    # "choc" é abreviação, mas não dentro de "chocolate" nem de "chocante"
    assert normalizar_nome_produto('CHOCOLATE CHOCANTE') == 'chocolate chocante'


def test_letra_solta_nao_e_expandida():
    # "c" e "s" só viram "com"/"sem" nas expressões cadastradas
    assert normalizar_nome_produto('VITAMINA C') == 'vitamina c'
    assert normalizar_nome_produto('TAMANHO S') == 'tamanho s'


def test_expressao_mais_longa_tem_prioridade():
    dicionario = {'pao': 'paozinho', 'pao de queijo': 'pao de queijo mineiro'}
    assert normalizar_nome_produto('PÃO DE QUEIJO', dicionario) == 'pao de queijo mineiro'


def test_dicionario_configuravel():
    assert normalizar_nome_produto('BISC CHOC', {}) == 'bisc choc'
    assert normalizar_nome_produto('BOLACHA', {'bolacha': 'biscoito'}) == 'biscoito'


def test_resultado_nao_depende_da_ordem_do_dicionario():
    dicionario = {'a': 'b', 'b': 'c'}
    invertido = dict(reversed(list(dicionario.items())))
    # Uma única passada: "a" vira "b", que não é trocado de novo
    assert normalizar_nome_produto('a b', dicionario) == 'b c'
    assert normalizar_nome_produto('a b', invertido) == 'b c'


@pytest.mark.parametrize(
    'nome',
    ['BISC. CHOC', 'Suco S/Açúcar 1,5L', 'LEITE-INTEGRAL', 'REFRIG ZERO 2L', 'Ação 0%'],
)
def test_normalizar_de_novo_nao_muda_o_resultado(nome):
    uma_vez = normalizar_nome_produto(nome)
    assert normalizar_nome_produto(uma_vez) == uma_vez


@pytest.mark.parametrize('chave, valor', ABREVIACOES.items())
def test_dicionario_ja_esta_normalizado(chave, valor):
    # Chaves e valores precisam estar na forma que a normalização produz antes da troca
    assert normalizar_nome_produto(chave, {}) == chave
    assert normalizar_nome_produto(valor, {}) == valor


@pytest.mark.parametrize('valor', ABREVIACOES.values())
def test_expansao_nao_contem_outra_abreviacao(valor):
    # Garante que normalizar duas vezes dá o mesmo resultado
    assert normalizar_nome_produto(valor) == valor
