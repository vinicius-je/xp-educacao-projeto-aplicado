from pathlib import Path

import pytest

import modules.process_llm as pl
import modules.process_ocr as po
from schemas import ItemNota, NotaExtraida
from services.pipeline_service import TextoNaoReconhecidoError, process_nota

COMPRA_PNG = (Path(__file__).resolve().parent.parent / 'src' / 'images' / 'compra.png').read_bytes()


@pytest.fixture
def ocr_texto(monkeypatch):
    def _usar(texto):
        monkeypatch.setattr(po, 'process_ocr_to_string', lambda image: texto)

    return _usar


@pytest.fixture
def llm_retorna(monkeypatch):
    def _usar(nota):
        monkeypatch.setattr(pl, 'process_llm_request', lambda text: nota)

    return _usar


def test_normaliza_data_do_llm(ocr_texto, llm_retorna):
    ocr_texto('Data...:28/03/2018 16:31:00')
    llm_retorna(NotaExtraida(data='2018-03-28 16:31:00'))

    assert process_nota(COMPRA_PNG).data == '28/03/2018'


def test_data_ausente_no_llm_e_buscada_no_texto_do_ocr(ocr_texto, llm_retorna):
    ocr_texto('EMPRESA TESTE\nData...:28/03/2018 16:31:00')
    llm_retorna(NotaExtraida(data=None))

    assert process_nota(COMPRA_PNG).data == '28/03/2018'


def test_sem_data_em_lugar_nenhum(ocr_texto, llm_retorna):
    ocr_texto('EMPRESA TESTE')
    llm_retorna(NotaExtraida(data='sem data'))

    assert process_nota(COMPRA_PNG).data is None


@pytest.mark.parametrize('desconto, esperado', [(-1.0, 1.0), (2.5, 2.5), (None, None)])
def test_desconto_da_nota_sempre_positivo(ocr_texto, llm_retorna, desconto, esperado):
    ocr_texto('DESCONTO R$ -1,00')
    llm_retorna(NotaExtraida(itens=[ItemNota(produto='A')], desconto=desconto))

    assert process_nota(COMPRA_PNG).desconto == esperado


def test_texto_vazio(ocr_texto):
    ocr_texto('  \n ')

    with pytest.raises(TextoNaoReconhecidoError):
        process_nota(COMPRA_PNG)
