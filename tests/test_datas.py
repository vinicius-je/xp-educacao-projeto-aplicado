from datetime import date

import pytest

from utils.datas import extrair_data_texto, formatar_data_br, parse_data_br


@pytest.mark.parametrize(
    'valor, esperado',
    [
        ('28/03/2018', date(2018, 3, 28)),
        ('28/03/2018 16:31:00', date(2018, 3, 28)),
        ('28.03.2018', date(2018, 3, 28)),
        ('28-03-2018', date(2018, 3, 28)),
        ('28/03/18', date(2018, 3, 28)),
        ('1/3/2018', date(2018, 3, 1)),
        ('2018-03-28', date(2018, 3, 28)),
        ('2018-03-28T16:31:00', date(2018, 3, 28)),
        (' Data...:28/03/2018 ', date(2018, 3, 28)),
    ],
)
def test_parse_data_br_formatos_validos(valor, esperado):
    assert parse_data_br(valor) == esperado


@pytest.mark.parametrize('valor', [None, '', 'sem data', '31/02/2018', '28/13/2018', '123/03/2018'])
def test_parse_data_br_invalidas(valor):
    assert parse_data_br(valor) is None


def test_extrair_data_texto_ignora_datas_invalidas():
    texto = 'Fone 99/99/9999\nData...:28/03/2018 16:31:00'
    assert extrair_data_texto(texto) == date(2018, 3, 28)


def test_extrair_data_texto_sem_data():
    assert extrair_data_texto('CERVEJA 1,000 x R$ 6,000') is None


def test_formatar_data_br():
    assert formatar_data_br(date(2018, 3, 8)) == '08/03/2018'
