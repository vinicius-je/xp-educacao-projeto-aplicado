import threading
from functools import lru_cache
from typing import Sequence

import numpy as np
from rapidocr import RapidOCR

# PP-OCRv6 small (padrão do rapidocr 3.10): melhor custo/benefício medido — ver OCR_PARAMETROS.md
OCR_PARAMS = {'Global.log_level': 'error'}
LINE_TOLERANCE = 0.5    # caixas na mesma linha se o centro vertical diferir < 50% da altura

_lock = threading.Lock()


@lru_cache
def _get_engine() -> RapidOCR:
    return RapidOCR(params=OCR_PARAMS)


def process_ocr_to_string(image: np.ndarray) -> str:
    engine = _get_engine()
    # RapidOCR guarda parâmetros no objeto a cada chamada: serializa o acesso
    with _lock:
        result = engine(image)

    if result.boxes is None or result.txts is None:
        return ''
    return agrupar_linhas(result.boxes, result.txts)


def agrupar_linhas(boxes: Sequence, txts: Sequence[str]) -> str:
    """Reconstrói as linhas do recibo a partir das caixas de texto detectadas."""
    itens = []
    for box, txt in zip(boxes, txts):
        pontos = np.asarray(box, dtype=float)
        ys, xs = pontos[:, 1], pontos[:, 0]
        itens.append((ys.mean(), xs.min(), ys.max() - ys.min(), _normalizar(txt)))
    itens.sort(key=lambda item: (item[0], item[1]))

    linhas = []
    for centro_y, x, altura, txt in itens:
        if linhas:
            ultima = linhas[-1]
            if abs(centro_y - ultima['y']) < LINE_TOLERANCE * min(altura, ultima['altura']):
                ultima['partes'].append((x, txt))
                continue
        linhas.append({'y': centro_y, 'altura': altura, 'partes': [(x, txt)]})

    return '\n'.join(
        ' '.join(txt for _, txt in sorted(linha['partes'], key=lambda parte: parte[0]))
        for linha in linhas
    )


def _normalizar(txt: str) -> str:
    return txt.replace('×', 'x').strip()
