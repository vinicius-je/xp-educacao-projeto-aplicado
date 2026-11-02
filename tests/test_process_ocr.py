from pathlib import Path

from modules.process_imagem import decode_image, process_image
from modules.process_ocr import agrupar_linhas, process_ocr_to_string

COMPRA_PNG = Path(__file__).resolve().parent.parent / 'src' / 'images' / 'compra.png'


def _box(x, y, w, h):
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]


def test_agrupar_linhas_junta_caixas_da_mesma_linha_em_ordem_de_x():
    boxes = [
        _box(200, 52, 60, 20),   # mesma linha que "Total", levemente deslocada
        _box(10, 50, 50, 20),
        _box(10, 10, 120, 20),
        _box(80, 51, 40, 20),
    ]
    txts = ['43,00', 'Total', 'EMPRESA TESTE', 'R$ -->']

    assert agrupar_linhas(boxes, txts) == 'EMPRESA TESTE\nTotal R$ --> 43,00'


def test_agrupar_linhas_normaliza_sinal_de_multiplicacao():
    assert agrupar_linhas([_box(0, 0, 100, 20)], ['1,000 × R$ 6,000']) == '1,000 x R$ 6,000'


def test_agrupar_linhas_vazio():
    assert agrupar_linhas([], []) == ''


def test_ocr_compra_png():
    image = process_image(decode_image(COMPRA_PNG.read_bytes()))
    texto = process_ocr_to_string(image)
    linhas = texto.splitlines()

    assert '41 MONSTER UN' in linhas
    assert '1,000 x R$ 10,000 => R$ 10,000' in linhas
    assert 'Total R$ --> 43,00' in linhas
    assert 'Data...:28/03/2018 16:31:00' in linhas
