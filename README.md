# Notas Fiscais de Supermercado

Projeto Aplicado (XP Educação). O app lê a foto de um cupom fiscal de supermercado, extrai
produtos e preços, deixa o usuário revisar e grava a compra no banco. Com o histórico, um painel
mostra gastos, descontos e variação de preços.

```
foto (JPEG/PNG)
  → tratamento de imagem (OpenCV)
  → OCR (RapidOCR, PP-OCRv6 em ONNX)
  → LLM local (Ollama + qwen2.5:3b) → JSON
  → revisão do usuário (app mobile)
  → Postgres → dashboard
```

## Apresentação

<a href="https://www.youtube.com/shorts/OR8x-WzHNBM">
  <img src="https://img.youtube.com/vi/OR8x-WzHNBM/hqdefault.jpg" alt="Assistir à apresentação do projeto no YouTube" width="360">
</a>

[▶ Assistir à apresentação no YouTube](https://www.youtube.com/shorts/OR8x-WzHNBM)

## Início rápido

```bash
# 1. crie o .env na raiz (modelo no guia de execução)
# 2. suba os serviços (sem GPU: só docker compose up -d --build)
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
# 3. abra o Swagger
http://127.0.0.1:8000/docs
```

Passo a passo completo em [GUIA_EXECUCAO.md](GUIA_EXECUCAO.md#executar-com-docker).

---

## Índice

### Entrega do Projeto Aplicado

| Documento | Conteúdo |
|---|---|
| [projeto-aplicado/](projeto-aplicado/README.md) | Índice da entrega |
| [Relatório do Projeto Aplicado.pdf](<projeto-aplicado/Relatório do Projeto Aplicado.pdf>) | Relatório final (PDF) |
| [diagramas-arquitetura.md](projeto-aplicado/diagramas-arquitetura.md) | C4, arquitetura na AWS, alta disponibilidade, redes, recuperação de desastres e backup |
| [Apresentação em vídeo](https://www.youtube.com/shorts/OR8x-WzHNBM) | Demonstração do app (YouTube) |

### Execução e uso

[GUIA_EXECUCAO.md](GUIA_EXECUCAO.md) reúne como rodar e usar o projeto:

| Seção | Conteúdo |
|---|---|
| [Executar com Docker](GUIA_EXECUCAO.md#executar-com-docker) | Pré-requisitos, `.env`, subir serviços, teste com o cupom de exemplo, recriar e migrar o banco |
| [Endpoints](GUIA_EXECUCAO.md#endpoints) | `POST /notas`, `POST /notas/confirmar` e normalização do nome do produto |
| [Dashboard](GUIA_EXECUCAO.md#dashboard) | Rotas de leitura do painel de gastos |
| [Configuração](GUIA_EXECUCAO.md#configuração) | Variáveis de ambiente |
| [Desenvolvimento local](GUIA_EXECUCAO.md#desenvolvimento-local) | API fora do Docker e testes (`pytest`) |
| [App mobile](GUIA_EXECUCAO.md#app-mobile) | Rede local, Expo Go e comandos do app |
| [Problemas comuns](GUIA_EXECUCAO.md#problemas-comuns) | Erros frequentes e como resolver |

### Documentação técnica

Índice completo e ordem de leitura em [docs/README.md](docs/README.md).

| Tema | Documentos |
|---|---|
| Produto | [01 Visão geral](docs/01-visao-geral.md) · [02 Requisitos](docs/02-requisitos.md) · [03 Regras de negócio](docs/03-regras-de-negocio.md) · [14 Limitações e roadmap](docs/14-limitacoes-roadmap.md) |
| Técnica | [04 Arquitetura](docs/04-arquitetura.md) · [05 Pipeline de extração](docs/05-pipeline-extracao.md) · [06 Normalização de produtos](docs/06-normalizacao-produtos.md) · [07 Modelo de dados](docs/07-modelo-de-dados.md) · [08 API](docs/08-api-referencia.md) · [09 Dashboard](docs/09-dashboard-indicadores.md) |
| App | [10 App mobile](docs/10-app-mobile.md) · [mobile/README.md](mobile/README.md) |
| Operação | [11 Configuração e execução](docs/11-configuracao-execucao.md) · [12 Testes](docs/12-testes-qualidade.md) · [13 Segurança e privacidade](docs/13-seguranca-privacidade.md) |
| Referência | [15 Glossário e FAQ](docs/15-glossario-faq.md) · [Diagrama do modelo de dados](docs/diagram.md) · [Parâmetros de OCR](OCR_PARAMETROS.md) |

---

## Estrutura do repositório

```
├── src/                 API FastAPI (api.py, api_dashboard.py), serviços, OCR, LLM e acesso ao banco
├── tests/               testes unitários (pytest) e de integração (tests/integracao)
├── mobile/              app React Native + Expo
├── docker/postgres/     init.sql com o esquema do banco
├── scripts/             migração do banco existente
├── docs/                documentação técnica (base para RAG)
├── projeto-aplicado/    entrega: relatório PDF e diagramas de arquitetura
├── docker-compose.yml   serviços api, ollama, ollama-pull e postgres
├── GUIA_EXECUCAO.md     como rodar e usar a API e o app
└── OCR_PARAMETROS.md    parâmetros de imagem e OCR, com benchmark
```
