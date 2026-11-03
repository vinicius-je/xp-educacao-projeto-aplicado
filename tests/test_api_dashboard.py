from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient

import api
from api_dashboard import get_dashboard_service
from repositories.interfaces import GastoMensal, ProdutoDTO, ProdutoRanking, TotaisPeriodo
from services.dashboard_service import DashboardService

HOJE = date(2026, 11, 3)


@pytest.fixture
def repo(dashboard_repo):
    return dashboard_repo


@pytest.fixture
def client(repo):
    api.app.dependency_overrides[get_dashboard_service] = lambda: DashboardService(
        repo, hoje=lambda: HOJE
    )
    yield TestClient(api.app)
    api.app.dependency_overrides.clear()


def test_resumo(client, repo):
    repo.totais_por_periodo[(date(2026, 11, 1), HOJE)] = TotaisPeriodo(
        2, Decimal('20.50'), Decimal('1.00')
    )

    response = client.get('/dashboard/resumo')

    assert response.status_code == 200
    body = response.json()
    assert body['inicio'] == '2026-11-01'
    assert body['fim'] == '2026-11-03'
    assert body['total_gasto'] == 20.5
    assert body['ticket_medio'] == 10.25
    assert body['periodo_anterior'] == {
        'inicio': '2026-10-01', 'fim': '2026-10-03', 'qtd_notas': 0, 'total_gasto': 0.0
    }
    assert body['variacao_total_pct'] is None


@pytest.mark.parametrize(
    'url',
    [
        '/dashboard/resumo?inicio=2026-11-05&fim=2026-11-01',  # período invertido
        '/dashboard/resumo?inicio=05/11/2026',                 # formato de data
        '/dashboard/evolucao/mensal?meses=0',
        '/dashboard/evolucao/diaria?mes=2026-1',
        '/dashboard/evolucao/diaria?mes=2027-01',               # mês no futuro
        '/dashboard/produtos?ordem=preco',
        '/dashboard/produtos?limite=51',
    ],
)
def test_parametros_invalidos(client, url):
    assert client.get(url).status_code == 422


def test_erro_de_periodo_explica_o_problema(client):
    response = client.get('/dashboard/economia?inicio=2026-11-05&fim=2026-11-01')
    assert response.json() == {'detail': 'A data inicial deve ser anterior ou igual à final.'}


def test_evolucao_mensal(client, repo):
    repo.mensais = [GastoMensal(date(2026, 11, 1), Decimal('12.30'), Decimal('0'), 1)]

    response = client.get('/dashboard/evolucao/mensal?meses=3')

    assert response.json() == [{'mes': '2026-11', 'total': 12.3, 'qtd_notas': 1}]


def test_evolucao_diaria(client):
    body = client.get('/dashboard/evolucao/diaria').json()
    assert body['atual']['mes'] == '2026-11'
    assert body['atual']['dias'][-1] == {'dia': 3, 'total': 3.0, 'acumulado': 6.0}


def test_dia_semana(client):
    body = client.get('/dashboard/evolucao/dia-semana').json()
    assert len(body) == 7
    assert body[5] == {'dia_semana': 6, 'nome': 'sábado', 'qtd_notas': 0, 'total': 0.0}


def test_economia(client, repo):
    repo.mensais = [GastoMensal(date(2026, 11, 1), Decimal('45.00'), Decimal('5.00'), 1)]

    body = client.get('/dashboard/economia').json()

    assert body['total_bruto'] == 50.0
    assert body['pct_desconto'] == 10.0
    assert body['meses'][0]['mes'] == '2026-11'


def test_ranking_de_produtos(client, repo, monkeypatch):
    linha = ProdutoRanking(1, 'BISC CHOC', Decimal('8.90'), 2, date(2026, 11, 2))
    monkeypatch.setattr(repo, 'ranking_produtos', lambda *args: [linha])

    body = client.get('/dashboard/produtos?ordem=frequencia&limite=5').json()

    assert body == [{
        'produto_id': 1, 'nome': 'BISC CHOC', 'total_gasto': 8.9, 'compras': 2,
        'ultima_compra': '2026-11-02',
    }]


def test_detalhe_de_produto(client, repo):
    repo.produto = ProdutoDTO(7, 'BISC CHOC', 'biscoito chocolate')

    body = client.get('/produtos/7').json()

    assert body['nome_normalizado'] == 'biscoito chocolate'
    assert body['historico_precos'] == []


def test_produto_inexistente(client):
    response = client.get('/produtos/99')
    assert response.status_code == 404
    assert response.json() == {'detail': 'Produto 99 não encontrado.'}
