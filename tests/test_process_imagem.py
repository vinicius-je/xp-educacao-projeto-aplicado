import cv2
import numpy as np
import pytest

import config
from modules.process_imagem import MAX_SIDE, ImagemInvalidaError, decode_image, process_image


def _png(image: np.ndarray) -> bytes:
    ok, buffer = cv2.imencode('.png', image)
    assert ok
    return buffer.tobytes()


def test_decode_bytes_invalidos():
    with pytest.raises(ImagemInvalidaError):
        decode_image(b'isto nao e uma imagem')


def test_decode_rejeita_imagem_acima_do_limite_de_pixels(monkeypatch):
    monkeypatch.setattr(config, 'MAX_IMAGE_PIXELS', 100)
    with pytest.raises(ImagemInvalidaError, match='muito grande'):
        decode_image(_png(np.zeros((20, 20, 3), np.uint8)))


def test_decode_png_valido():
    image = decode_image(_png(np.full((30, 40, 3), 255, np.uint8)))
    assert image.shape == (30, 40, 3)


def test_reduz_imagem_grande_sem_ampliar_pequena():
    grande = process_image(np.full((1000, 3000, 3), 255, np.uint8))
    assert max(grande.shape[:2]) == MAX_SIDE

    pequena = process_image(np.full((466, 290, 3), 255, np.uint8))
    assert pequena.shape[:2] == (466, 290)


def test_nao_recorta_quando_fundo_e_branco():
    image = np.full((600, 400, 3), 255, np.uint8)
    cv2.putText(image, 'TOTAL 43,00', (20, 300), cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 0, 0), 2)
    assert process_image(image).shape == image.shape


def test_recorta_recibo_sobre_fundo_escuro():
    image = np.full((800, 600, 3), 30, np.uint8)
    image[150:650, 150:450] = 255  # recibo ocupa ~31% da foto
    recortada = process_image(image)
    assert recortada.shape[:2] == (500, 300)
