---
titulo: Arquitetura da solução
descricao: Componentes, serviços Docker, camadas do backend e do app, tecnologias, decisões de arquitetura (ADR) e evolução do projeto de notas fiscais.
tags: [arquitetura, componentes, docker, camadas, adr, decisoes, tecnologias]
atualizado: 2026-12-14
fontes:
  - src/api.py
  - src/services/
  - src/repositories/
  - src/storage/image_storage.py
  - src/db/
  - docker-compose.yml
  - docker-compose.gpu.yml
  - Dockerfile
  - mobile/src/
  - OCR_PARAMETROS.md
---

# Arquitetura da solução

A solução de notas fiscais tem dois lados: um app React Native no celular e um backend em Docker na máquina do usuário. O backend é uma API FastAPI que trata a imagem (OpenCV), lê o texto (RapidOCR), estrutura os dados com um modelo de linguagem local (Ollama) e grava no PostgreSQL.

## Visão de componentes

O diagrama mostra quem fala com quem. O OCR roda dentro do processo da API; o LLM roda num container separado.

```mermaid
flowchart LR
  subgraph Celular
    App["App React Native<br/>(Expo Go ou navegador)"]
  end
  subgraph Docker["Docker na máquina do usuário"]
    API["API FastAPI<br/>OpenCV + RapidOCR"]
    Ollama["Ollama<br/>qwen2.5:3b"]
    PG[("PostgreSQL 16")]
    Fotos[("Volume<br/>fotos originais")]
  end
  App -- "HTTP: multipart e JSON" --> API
  API -- "texto do cupom + JSON schema" --> Ollama
  API -- "SQLAlchemy" --> PG
  API -- "grava foto" --> Fotos
```

## Fluxo de extração e confirmação

A sequência abaixo cobre o caminho principal: da foto até a nota gravada.

```mermaid
sequenceDiagram
  actor U as Usuário
  participant A as App
  participant API as API
  participant O as Ollama
  participant DB as Postgres
  U->>A: tira a foto e recorta o cupom
  A->>A: reduz para 2000 px e converte para JPEG
  A->>API: POST /notas (multipart, campo file)
  API->>API: OpenCV (limite, recorte) + RapidOCR (texto)
  API->>O: prompt + texto do OCR + JSON schema
  O-->>API: JSON da nota
  API->>API: pós-processamento (data, desconto, empresa)
  API->>API: grava a foto original (imagem_id)
  API-->>A: nota extraída + imagem_id
  U->>A: revisa e corrige os campos
  A->>API: POST /notas/confirmar (JSON)
  API->>DB: produtos + nota + itens (uma transação)
  API-->>A: 201 com os IDs gerados
```

## Serviços Docker

O `docker-compose.yml` sobe quatro serviços. As portas ficam presas a `127.0.0.1`, exceto a da API quando `API_BIND_HOST=0.0.0.0` (para o celular alcançá-la na rede local).

| Serviço | Imagem | Função | Porta |
|---|---|---|---|
| `api` | build do `Dockerfile` (Python 3.12 slim) | FastAPI: upload, OCR, LLM, confirmação e painel | 8000 |
| `ollama` | `ollama/ollama` | Servidor do LLM | 11434 |
| `ollama-pull` | `ollama/ollama` | Baixa o modelo na subida e encerra | — |
| `postgres` | `postgres:16-alpine` | Banco; esquema criado pelo `init.sql` | 5432 |

A `api` só sobe depois que o Postgres está saudável e o `ollama-pull` terminou com sucesso. Volumes: `postgres_data` (banco), `ollama_data` (modelos) e `notas_storage` (fotos). O arquivo `docker-compose.gpu.yml` reserva a GPU NVIDIA para o Ollama.

## Camadas do backend

O backend em `src/` segue camadas com dependências apontando para dentro. As rotas não conhecem SQL, e os serviços não conhecem SQLAlchemy.

- **Rotas** (`api.py`, `api_dashboard.py`): validam a requisição HTTP, chamam o serviço e traduzem exceções de domínio em status HTTP. Dependências entram por `Depends` do FastAPI, o que permite trocá-las nos testes.
- **Serviços** (`services/`):
  - `pipeline_service.py` orquestra imagem → OCR → LLM → pós-processamento.
  - `nota_confirmacao_service.py` aplica as regras de gravação (validação, desconto, valor pago, normalização do produto).
  - `dashboard_service.py` resolve períodos e calcula indicadores em `Decimal`.
- **Módulos de extração** (`modules/`): `process_imagem.py` (OpenCV), `process_ocr.py` (RapidOCR), `process_llm.py` (cliente Ollama) e `prompt.py` (prompt do sistema).
- **Repositórios** (`repositories/`): `interfaces.py` define as portas como `Protocol` (`ProdutoRepositoryPort`, `NotaFiscalRepositoryPort`, `DashboardRepositoryPort`) e os DTOs. As implementações usam SQLAlchemy; o painel usa SQL textual com parâmetros (`text()`).
- **Armazenamento** (`storage/image_storage.py`): porta `ImageStoragePort` e implementação `LocalImageStorage` em disco. Trocar por MinIO ou Cloudflare R2 é implementar a mesma porta.
- **Banco** (`db/`): `models.py` (ORM) e `connection.py` (engine criada sob demanda, `pool_pre_ping`, uma sessão por requisição).
- **Utilitários** (`utils/`): datas, normalização de nomes e dicionário de abreviações.
- **Configuração** (`config.py`): lê o `.env` da raiz e expõe constantes.

## Estrutura de pastas do repositório

```
src/                    API (FastAPI) e regras do backend
  api.py, api_dashboard.py, schemas.py, config.py
  modules/              imagem, OCR, LLM, prompt
  services/             pipeline, confirmação, painel
  repositories/         portas (Protocol) e implementações SQLAlchemy
  storage/              armazenamento das fotos
  db/                   modelos ORM e conexão
  utils/                datas, texto, abreviações
  images/compra.png     cupom de exemplo (único versionado)
tests/                  pytest (unitários e integracao/)
scripts/                migração de bancos antigos
docker/postgres/init.sql  esquema do banco
mobile/                 app React Native (Expo)
docs/                   esta documentação
```

## Camadas do app mobile

O app em `mobile/src/` separa telas, regras e aparência. Telas só orquestram estado e navegação.

- `app/`: rotas do Expo Router; cada arquivo é uma tela (`(tabs)/index.tsx`, `(tabs)/gastos.tsx`, `processando.tsx`, `revisao.tsx`).
- `api/`: cliente HTTP com timeout e cancelamento, funções por endpoint e tipos gerados do OpenAPI (`schema.ts`).
- `nota/`: validação e conversão do formulário (`formulario.ts`) e estado entre telas (`store.ts`, zustand).
- `dashboard/`: períodos, texto de variação e o hook que busca os dados do painel.
- `components/`: componentes do app e componentes de UI copiados da Reacticx (`components/ui`).
- `utils/` e `constants/theme.ts`: números no formato brasileiro, preparo da imagem e sistema de design.

Detalhes em [10-app-mobile.md](10-app-mobile.md).

## Tecnologias

| Camada | Tecnologia |
|---|---|
| API | Python 3.12, FastAPI, Uvicorn, Pydantic |
| Imagem | OpenCV (headless), Pillow, NumPy |
| OCR | RapidOCR 3.10+ com modelos PP-OCRv6 small (PaddleOCR) em ONNX Runtime, CPU |
| LLM | Ollama com `qwen2.5:3b`, saída restrita por JSON schema |
| Banco | PostgreSQL 16, SQLAlchemy 2, psycopg2 |
| Infra | Docker Compose; GPU NVIDIA opcional |
| App | React Native 0.88, Expo SDK 58, Expo Router, TypeScript |
| Formulário e estado | react-hook-form, zod, zustand |
| Gráficos e animação | @shopify/react-native-skia, react-native-reanimated, react-native-gesture-handler |
| Testes | pytest (backend); Jest e Testing Library (app) |

## Decisões de arquitetura (ADR)

- **ADR-01 LLM local em vez de API na nuvem.** Notas fiscais revelam hábitos de compra. Rodar o `qwen2.5:3b` no Ollama mantém os dados na máquina, não tem custo por requisição e cabe numa GPU de 4 GB (ou roda em CPU, mais devagar). Custo da escolha: um modelo pequeno erra mais, o que é compensado pelas ADR-02 e ADR-05.
- **ADR-02 Saída estruturada por JSON schema.** O schema `NotaLLM` é enviado no parâmetro `format` do Ollama, com todos os campos obrigatórios e unidade restrita a `UN`/`KG`. Sem isso, modelos pequenos deixavam quantidade e unidade nulas. Temperatura 0 deixa a saída reprodutível. Depois de validado, o resultado vira `NotaExtraida`, com campos opcionais, para a revisão.
- **ADR-03 RapidOCR em vez de Tesseract.** No cupom de exemplo, o PP-OCRv6 small teve 1,4% de erro por caractere (CER), contra 2,9% do Tesseract 5 sem binarização e 5,9% do pipeline antigo com binarização adaptativa. Leva cerca de 1,5 s em CPU. Ver [05-pipeline-extracao.md](05-pipeline-extracao.md).
- **ADR-04 OCR e LLM em etapas separadas.** O OCR produz texto em linhas; o LLM interpreta o significado. Cupons de sistemas diferentes (NFC-e, SAT, ECF) têm layouts diferentes, então regras fixas por posição ou expressão regular não bastam.
- **ADR-05 Revisão humana obrigatória.** A extração nunca grava no banco. O usuário confere tudo ao lado da foto, e o app destaca campos ausentes e contas que não fecham. Isso tolera erros do OCR e do LLM sem sujar o histórico.
- **ADR-06 Normalização determinística de produtos.** Unificar produtos por regras fixas (minúsculas, sem acentos, sem pontuação, abreviações) é previsível e testável. Sem IA nem comparação aproximada; o nome original é guardado em cada item. Ver [06-normalizacao-produtos.md](06-normalizacao-produtos.md).
- **ADR-07 Portas e adaptadores.** Repositórios e armazenamento são `Protocol`. Os serviços são testados com implementações falsas, sem banco, e o armazenamento local pode virar MinIO ou R2 sem mexer nos serviços.
- **ADR-08 Sem usuários na versão atual.** O escopo do Projeto Aplicado é um usuário local. Antes de expor a API fora da rede local, são necessários autenticação e uma coluna de usuário em `nota_fiscal`.
- **ADR-09 App só com bibliotecas do Expo Go.** Dispensa build nativo e roda no celular pelo Expo Go. A troca: scanner de documento e leitura do QR Code da NFC-e ficam de fora, porque exigiriam uma development build.
- **ADR-10 Tipos do app gerados do OpenAPI.** `npm run gen:api` gera `mobile/src/api/schema.ts` a partir do OpenAPI da API. Mudou um schema Pydantic, o TypeScript aponta o que ajustar no app.
- **ADR-11 Dinheiro em Decimal.** Valores monetários são `Decimal` no backend e `DECIMAL(10,2)` no banco, com arredondamento `ROUND_HALF_UP`. Só viram `float` na resposta JSON.
- **ADR-12 Esquema em `init.sql`, sem ferramenta de migração.** O esquema completo fica num arquivo SQL que roda quando o volume do banco é criado. Mudanças em bancos existentes usam scripts idempotentes e transacionais, como `scripts/migrar_normalizacao_produtos.py`.

## Evolução do projeto

O histórico do git mostra as fases da solução:

1. **Base:** API FastAPI de upload, processamento de imagem e OCR com Tesseract (binarização adaptativa e ampliação 2×), diagrama do modelo de dados.
2. **Persistência:** PostgreSQL, `init.sql`, camada de repositórios e configuração por variáveis de ambiente.
3. **Novo pipeline:** troca para RapidOCR e `qwen2.5:3b` com saída estruturada, suíte pytest, Docker Compose com GPU opcional, prompt genérico para layouts variados, desconto e valor pago no nível da nota.
4. **App mobile:** envio da foto, tela de processamento e revisão da nota; arquivos `.env` fora do repositório.
5. **Painel e produtos:** revisão com componentes Reacticx e sistema de design, normalização de nomes de produto, endpoints do painel e tela de gastos.
6. **Acabamento:** Expo SDK 58.1, suporte ao Expo web (CORS na API e CanvasKit do Skia), paleta verde com fonte Inter, componentes reutilizáveis e detalhes recolhíveis na tela de gastos.
