from types import SimpleNamespace

import httpx
import ollama
import pytest

import config
import modules.process_llm as pl
from schemas import NotaExtraida, NotaLLM

NOTA_JSON = (
    '{"empresa": "EMPRESA TESTE", "data": "28/03/2018", "itens": ['
    '{"produto": "MONSTER", "quantidade": 1.0, "unidade": "UN", '
    '"preco_unitario": 8.0, "valor_total": 8.0}], '
    '"valor_total": 8.0, "desconto": 0.0}'
)


class FakeClient:
    def __init__(self, content=None, erro=None):
        self.content = content
        self.erro = erro
        self.kwargs = None

    def chat(self, **kwargs):
        self.kwargs = kwargs
        if self.erro:
            raise self.erro
        return SimpleNamespace(message=SimpleNamespace(content=self.content))


@pytest.fixture
def usar_client(monkeypatch):
    def _usar(client):
        monkeypatch.setattr(pl, '_get_client', lambda: client)
        return client

    return _usar


def test_chama_ollama_com_schema_temperatura_zero_e_contexto(usar_client):
    client = usar_client(FakeClient(content=NOTA_JSON))

    nota = pl.process_llm_request('41 MONSTER UN')

    assert isinstance(nota, NotaExtraida)
    assert nota.itens[0].produto == 'MONSTER'
    assert (nota.valor_total, nota.desconto) == (8.0, 0.0)
    assert client.kwargs['model'] == config.LLM_MODEL
    assert client.kwargs['format'] == NotaLLM.model_json_schema()
    assert client.kwargs['options'] == {'temperature': 0, 'num_ctx': config.LLM_NUM_CTX}
    roles = [m['role'] for m in client.kwargs['messages']]
    assert roles == ['system', 'user']
    assert '41 MONSTER UN' in client.kwargs['messages'][1]['content']


def test_empresa_vazia_vira_none(usar_client):
    usar_client(FakeClient(content=NOTA_JSON.replace('"EMPRESA TESTE"', '"  "')))
    assert pl.process_llm_request('texto').empresa is None


def test_empresa_com_cabecalho_inteiro_fica_so_primeira_linha(usar_client):
    usar_client(FakeClient(content=NOTA_JSON.replace(
        '"EMPRESA TESTE"', r'"EMPRESA TESTE\nRUA DAS OLIVEIRAS,,1234\nCNPJ I.E."')))
    assert pl.process_llm_request('texto').empresa == 'EMPRESA TESTE'


@pytest.mark.parametrize(
    'content',
    [
        '```json\n' + NOTA_JSON + '\n```',
        '{"itens": [{"quantidade": "1,000"}]}',
        NOTA_JSON.replace('"quantidade": 1.0', '"quantidade": null'),
        NOTA_JSON.replace('"UN"', '"CX"'),
        NOTA_JSON.replace('"empresa": "EMPRESA TESTE", ', ''),
        NOTA_JSON.replace(', "desconto": 0.0', ''),
        '',
    ],
)
def test_resposta_invalida_gera_llm_output_error(usar_client, content):
    usar_client(FakeClient(content=content))

    with pytest.raises(pl.LLMOutputError) as exc:
        pl.process_llm_request('texto')
    assert exc.value.raw == content


@pytest.mark.parametrize(
    'erro',
    [
        ConnectionError('Failed to connect to Ollama'),
        httpx.ReadTimeout('timeout'),
        ollama.ResponseError("model 'qwen2.5:3b' not found", 404),
    ],
)
def test_falha_do_ollama_gera_llm_indisponivel(usar_client, erro):
    usar_client(FakeClient(erro=erro))

    with pytest.raises(pl.LLMIndisponivelError):
        pl.process_llm_request('texto')
