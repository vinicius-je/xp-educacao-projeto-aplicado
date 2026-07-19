import json
import os
import tempfile

import modules.process_imagem as pi
import modules.process_orc as po
import modules.process_llm as pl


class LLMOutputError(Exception):
    def __init__(self, raw: str):
        self.raw = raw
        super().__init__('LLM não retornou JSON válido')


def process_nota(image_bytes: bytes, suffix: str) -> dict:
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(image_bytes)
            tmp_path = tmp.name

        img = pi.process_image(tmp_path)
        text = po.process_ocr_to_string(img)
        response = pl.process_llm_request(text)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)

    try:
        return json.loads(response)
    except json.JSONDecodeError:
        raise LLMOutputError(response)
