from functools import lru_cache

import httpx
import ollama
from pydantic import ValidationError

import config
from schemas import NotaExtraida, NotaLLM

from .prompt import build_messages

# JSON schema enviado ao Ollama: a geração fica restrita a esta estrutura
NOTA_SCHEMA = NotaLLM.model_json_schema()


class LLMOutputError(Exception):
    def __init__(self, raw: str):
        self.raw = raw
        super().__init__('LLM não retornou JSON válido')


class LLMIndisponivelError(Exception):
    pass


@lru_cache
def _get_client() -> ollama.Client:
    return ollama.Client(host=config.OLLAMA_HOST, timeout=config.LLM_TIMEOUT)


def process_llm_request(text: str) -> NotaExtraida:
    try:
        response = _get_client().chat(
            model=config.LLM_MODEL,
            messages=build_messages(text),
            format=NOTA_SCHEMA,
            options={'temperature': 0, 'num_ctx': config.LLM_NUM_CTX},
        )
    except (ConnectionError, httpx.TimeoutException) as e:
        raise LLMIndisponivelError(f'LLM indisponível em {config.OLLAMA_HOST}: {e}') from e
    except ollama.ResponseError as e:
        # ex.: modelo não baixado ("model 'qwen2.5:3b' not found")
        raise LLMIndisponivelError(f'Erro do Ollama: {e.error}') from e

    raw = response.message.content or ''
    try:
        nota = NotaLLM.model_validate_json(raw)
    except ValidationError as e:
        raise LLMOutputError(raw) from e
    extraida = NotaExtraida.model_validate(nota.model_dump())
    # Modelo pequeno às vezes copia o cabeçalho inteiro: fica só a primeira linha
    linhas = extraida.empresa.strip().splitlines()
    extraida.empresa = linhas[0].strip() if linhas else None
    return extraida
