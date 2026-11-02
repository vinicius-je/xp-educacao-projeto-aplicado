import io

import cv2
import numpy as np
from PIL import Image

import config

# RapidOCR já limita a 2000px; reduzir antes economiza memória
MAX_SIDE = 2000            
# recorte só vale se o recibo ocupar entre 20% e 95% da foto
CROP_MIN_AREA = 0.20       
CROP_MAX_AREA = 0.95


class ImagemInvalidaError(Exception):
    pass


def decode_image(image_bytes: bytes) -> np.ndarray:
    # Lê só o cabeçalho para barrar imagens gigantes antes de decodificar
    try:
        with Image.open(io.BytesIO(image_bytes)) as header:
            width, height = header.size
    except Image.DecompressionBombError as e:
        raise ImagemInvalidaError('Imagem muito grande.') from e
    except Exception as e:
        raise ImagemInvalidaError('Imagem inválida ou corrompida.') from e

    if width * height > config.MAX_IMAGE_PIXELS:
        raise ImagemInvalidaError(
            f'Imagem muito grande ({width}x{height}). Limite: {config.MAX_IMAGE_PIXELS} pixels.'
        )

    # IMREAD_COLOR já corrige a orientação via EXIF (foto em pé não vem deitada).
    image = cv2.imdecode(np.frombuffer(image_bytes, np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        raise ImagemInvalidaError('Imagem inválida ou corrompida.')
    return image


def process_image(image: np.ndarray) -> np.ndarray:
    image = _limitar_tamanho(image)
    return _recortar_recibo(image)


def _limitar_tamanho(image: np.ndarray) -> np.ndarray:
    height, width = image.shape[:2]
    maior_lado = max(height, width)
    if maior_lado <= MAX_SIDE:
        return image

    escala = MAX_SIDE / maior_lado
    return cv2.resize(image, None, fx=escala, fy=escala, interpolation=cv2.INTER_AREA)


def _recortar_recibo(image: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    _, thresh = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return image

    largest = max(contours, key=cv2.contourArea)
    x, y, w, h = cv2.boundingRect(largest)
    proporcao = (w * h) / (image.shape[0] * image.shape[1])

    # Fora da faixa: contorno é o fundo inteiro ou um pedaço pequeno — não confiável
    if not CROP_MIN_AREA <= proporcao <= CROP_MAX_AREA:
        return image
    return image[y:y + h, x:x + w]
