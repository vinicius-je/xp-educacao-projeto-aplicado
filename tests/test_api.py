import pytest
from fastapi.testclient import TestClient

import api
import config
from db.connection import get_db
from schemas import ItemNota, NotaExtraida
from services.nota_confirmacao_service import NotaConfirmacaoService
from services.pipeline_service import LLMIndisponivelError, LLMOutputError
from storage.image_storage import LocalImageStorage

PNG_FALSO = b'\x89PNG conteudo'


class FakeSession:
    def __init__(self):
        self.commits = 0
        self.rollbacks = 0

    def commit(self):
        self.commits += 1

    def rollback(self):
        self.rollbacks += 1


@pytest.fixture
def storage_dir(tmp_path):
    return tmp_path / 'notas'


@pytest.fixture
def session():
    return FakeSession()


@pytest.fixture
def client(storage_dir, session, produto_repo, nota_repo):
    api.app.dependency_overrides[api.get_image_storage] = lambda: LocalImageStorage(storage_dir)
    api.app.dependency_overrides[get_db] = lambda: session
    api.app.dependency_overrides[api.get_nota_confirmacao_service] = (
        lambda: NotaConfirmacaoService(produto_repo, nota_repo)
    )
    yield TestClient(api.app)
    api.app.dependency_overrides.clear()


def _upload(client, conteudo=PNG_FALSO, content_type='image/png'):
    return client.post('/notas', files={'file': ('nota.png', conteudo, content_type)})


def _process_nota_retorna(monkeypatch, resultado=None, erro=None):
    def fake(image_bytes):
        if erro:
            raise erro
        return resultado

    monkeypatch.setattr(api, 'process_nota', fake)


def _preflight(client, origem):
    return client.options(
        '/notas/confirmar',
        headers={
            'Origin': origem,
            'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'Content-Type',
        },
    )


def test_cors_libera_origem_configurada(client):
    origem = config.CORS_ORIGINS[0]
    resposta = _preflight(client, origem)

    assert resposta.status_code == 200
    assert resposta.headers['access-control-allow-origin'] == origem


def test_cors_bloqueia_origem_desconhecida(client):
    resposta = _preflight(client, 'http://site-desconhecido.example')

    assert 'access-control-allow-origin' not in resposta.headers


def test_tipo_nao_suportado(client):
    assert _upload(client, content_type='text/plain').status_code == 415


def test_arquivo_vazio(client):
    assert _upload(client, conteudo=b'').status_code == 422


def test_arquivo_acima_do_limite(client, monkeypatch):
    monkeypatch.setattr(config, 'MAX_UPLOAD_BYTES', 10)
    assert _upload(client, conteudo=b'x' * 11).status_code == 413


def test_imagem_invalida(client, storage_dir):
    response = _upload(client, conteudo=b'texto renomeado para png')
    assert response.status_code == 422
    assert not storage_dir.exists()


def test_llm_retorna_json_invalido(client, monkeypatch):
    _process_nota_retorna(monkeypatch, erro=LLMOutputError('```json {}```'))
    response = _upload(client)
    assert response.status_code == 502
    assert response.json()['detail']['raw'] == '```json {}```'


def test_llm_indisponivel(client, monkeypatch):
    _process_nota_retorna(monkeypatch, erro=LLMIndisponivelError('fora do ar'))
    assert _upload(client).status_code == 503


def test_extrai_nota_e_guarda_imagem_original(client, monkeypatch, storage_dir):
    nota = NotaExtraida(
        empresa='EMPRESA TESTE',
        data='28/03/2018',
        itens=[ItemNota(produto='MONSTER', quantidade=1, unidade='UN', preco_unitario=8, valor_total=8)],
    )
    _process_nota_retorna(monkeypatch, resultado=nota)

    response = _upload(client)

    assert response.status_code == 200
    body = response.json()
    assert body['itens'][0]['produto'] == 'MONSTER'
    assert (storage_dir / body['imagem_id']).read_bytes() == PNG_FALSO


def test_confirmar_nota(client, session):
    payload = {
        'empresa': 'EMPRESA TESTE',
        'data': '28/03/2018 16:31:00',
        'imagem_id': 'a' * 32 + '.png',
        'itens': [
            {'produto': 'banana', 'quantidade': 0.176, 'unidade': 'KG', 'preco_unitario': 5.98,
             'valor_total': 1.05},
        ],
        'desconto': 0.05,
    }

    response = client.post('/notas/confirmar', json=payload)

    assert response.status_code == 201
    body = response.json()
    assert body['data'] == '2018-03-28'
    assert body['empresa'] == 'EMPRESA TESTE'
    assert body['desconto'] == 0.05
    assert body['valor_total'] == 1.0
    assert body['itens'][0]['quantidade'] == 0.176
    assert body['itens'][0]['unidade'] == 'KG'
    assert body['itens'][0]['produto'] == 'banana'
    assert body['itens'][0]['produto_normalizado'] == 'banana'
    assert 'desconto' not in body['itens'][0]
    assert session.commits == 1


def test_confirmar_item_invalido_faz_rollback(client, session):
    payload = {'data': '28/03/2018', 'itens': [{'produto': 'A', 'quantidade': 0, 'preco_unitario': 1}]}

    response = client.post('/notas/confirmar', json=payload)

    assert response.status_code == 422
    assert session.rollbacks == 1


@pytest.mark.parametrize('imagem_id', ['../../etc/passwd', 'a' * 32 + '.exe', 'abc.png'])
def test_confirmar_rejeita_imagem_id_invalido(client, imagem_id):
    payload = {'data': '28/03/2018', 'imagem_id': imagem_id,
               'itens': [{'produto': 'A', 'quantidade': 1, 'preco_unitario': 1}]}
    assert client.post('/notas/confirmar', json=payload).status_code == 422
