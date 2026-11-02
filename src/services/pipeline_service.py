import modules.process_imagem as pi
import modules.process_llm as pl
import modules.process_ocr as po
from modules.process_imagem import ImagemInvalidaError
from modules.process_llm import LLMIndisponivelError, LLMOutputError
from schemas import NotaExtraida
from utils.datas import extrair_data_texto, formatar_data_br, parse_data_br

__all__ = [
    'ImagemInvalidaError',
    'LLMIndisponivelError',
    'LLMOutputError',
    'TextoNaoReconhecidoError',
    'process_nota',
]


class TextoNaoReconhecidoError(Exception):
    pass


def process_nota(image_bytes: bytes) -> NotaExtraida:
    img = pi.decode_image(image_bytes)
    img = pi.process_image(img)

    text = po.process_ocr_to_string(img)
    if not text.strip():
        raise TextoNaoReconhecidoError('Nenhum texto reconhecido na imagem.')

    nota = pl.process_llm_request(text)

    # Data padronizada em DD/MM/AAAA; se o LLM falhar, busca direto no texto do OCR
    data = parse_data_br(nota.data) or extrair_data_texto(text)
    nota.data = formatar_data_br(data) if data else None

    # Modelo pode copiar o sinal da linha "DESCONTO R$ -1,00"
    for item in nota.itens:
        if item.desconto is not None:
            item.desconto = abs(item.desconto)
    return nota
