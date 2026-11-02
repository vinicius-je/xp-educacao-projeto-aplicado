# API de Notas Fiscais de Supermercado

Projeto aplicado (XP Educação). Recebe a foto de um cupom fiscal de supermercado, extrai os
produtos e preços e devolve um JSON para o usuário revisar. Depois da confirmação, a compra é
gravada no banco de dados.

```
foto (JPEG/PNG)
  → tratamento de imagem (OpenCV: limite de tamanho, recorte do recibo)
  → OCR (RapidOCR, modelos PP-OCRv6 em ONNX, CPU)
  → LLM local (Ollama + qwen2.5:3b, saída em JSON schema)
  → JSON para revisão do usuário
  → confirmação → Postgres
```

| Serviço       | Função                                              | Porta (só na máquina local) |
|---------------|-----------------------------------------------------|-----------------------------|
| `api`         | FastAPI: upload, OCR, LLM e confirmação             | `127.0.0.1:8000`            |
| `ollama`      | Servidor do LLM                                     | `127.0.0.1:11434`           |
| `ollama-pull` | Baixa o modelo do LLM na subida e encerra           | —                           |
| `postgres`    | Banco de dados (tabelas criadas pelo `init.sql`)    | `127.0.0.1:5432`            |

---

## Executar com Docker

### Pré-requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (no Windows, com backend WSL2)
- ~10 GB livres em disco (imagem do Ollama ~5 GB, modelo ~2 GB, imagem da API ~600 MB)
- Opcional: GPU NVIDIA com driver atualizado (4 GB de VRAM bastam para o `qwen2.5:3b`)

### 1. Configurar variáveis de ambiente

```powershell
Copy-Item .env.example .env      # PowerShell
# cp .env.example .env           # bash
```

Edite o `.env` e troque pelo menos o `POSTGRES_PASSWORD`. A lista completa está em
[Configuração](#configuração).

### 2. Subir os serviços

Com GPU NVIDIA:

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

Sem GPU (somente CPU; o LLM fica bem mais lento):

```bash
docker compose up -d --build
```

Na primeira execução são baixadas as imagens e o modelo `qwen2.5:3b` (~1,9 GB). Para acompanhar
o download:

```bash
docker compose logs -f ollama-pull
```

### 3. Verificar

```bash
docker compose ps -a
```

Resultado esperado:

| Serviço       | Status esperado |
|---------------|-----------------|
| `api`         | `Up`            |
| `ollama`      | `healthy`       |
| `postgres`    | `healthy`       |
| `ollama-pull` | `Exited (0)`    |

A documentação interativa (Swagger) fica em <http://127.0.0.1:8000/docs>.

Para conferir se o LLM está na GPU (depois da primeira requisição):

```bash
docker compose exec ollama ollama ps     # coluna PROCESSOR: "100% GPU"
```

### 4. Testar com o cupom de exemplo

Os comandos abaixo funcionam no PowerShell e no bash. No bash, `curl` também serve.

```bash
# Extrai a nota: o JSON fica em nota.json
curl.exe -o nota.json -F "file=@src/images/compra.png;type=image/png" http://127.0.0.1:8000/notas

# (opcional) corrija produtos/valores no nota.json, como o usuário faria na tela

# Confirma e grava no banco
curl.exe -X POST -H "Content-Type: application/json" --data-binary "@nota.json" http://127.0.0.1:8000/notas/confirmar
```

Para conferir o que foi gravado:

```bash
docker compose exec postgres psql -U app -d nota_fiscal -c "SELECT * FROM nota_fiscal"
```

### Comandos do dia a dia

| Ação                                     | Comando                                                       |
|------------------------------------------|---------------------------------------------------------------|
| Ver logs da API                          | `docker compose logs -f api`                                  |
| Reconstruir a API após alterar o código  | `docker compose up -d --build api`                            |
| Parar tudo (mantém os dados)             | `docker compose down`                                         |
| Parar e **apagar** banco, modelo e imagens enviadas | `docker compose down -v`                           |
| Trocar o modelo do LLM                   | altere `LLM_MODEL` no `.env` e rode `docker compose up -d`    |

> Se você subiu com o override de GPU, repita `-f docker-compose.yml -f docker-compose.gpu.yml`
> nos comandos `up`.

### Recriar o banco

O esquema completo está em `docker/postgres/init.sql`, que só roda quando o volume do Postgres
é criado. Depois de alterar esse arquivo (ou para começar com o banco vazio), apague **apenas** o
volume do banco. O modelo do LLM e as imagens enviadas são mantidos:

```bash
docker compose down
docker volume rm xp-educacao-projeto-aplicado_postgres_data
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

O prefixo do volume é o nome da pasta do projeto; confira com `docker volume ls`.
**Todos os dados do banco são apagados.**

---

## Endpoints

### `POST /notas`

Recebe `multipart/form-data` com o campo `file` (JPEG ou PNG, até `MAX_UPLOAD_MB`). Devolve a
nota extraída e o `imagem_id` da foto original guardada.

```json
{
  "empresa": "EMPRESA TESTE",
  "data": "28/03/2018",
  "itens": [
    {"produto": "MONSTER", "quantidade": 1.0, "unidade": "UN",
     "preco_unitario": 8.0, "valor_total": 8.0}
  ],
  "valor_total": 43.0,
  "desconto": 0.0,
  "imagem_id": "cef0bbd0ab1b45b8a038476df006ff2f.png"
}
```

`valor_total` e `desconto` são da nota (rodapé do cupom): `valor_total` é o valor pago, já
com desconto ("Valor a Pagar", "Líquido"), e `desconto` é o desconto total da compra.

| Status | Motivo                                                   |
|--------|----------------------------------------------------------|
| 200    | Nota extraída                                            |
| 413    | Arquivo maior que `MAX_UPLOAD_MB`                        |
| 415    | Tipo diferente de JPEG/PNG                               |
| 422    | Arquivo vazio, imagem inválida ou nenhum texto reconhecido |
| 502    | LLM devolveu JSON inválido (o texto bruto vem em `raw`)   |
| 503    | Ollama fora do ar ou modelo não baixado                  |

### `POST /notas/confirmar`

Recebe o JSON revisado pelo usuário (mesmo formato acima) e grava a nota. Responde `201` com os
IDs gerados, ou `422` se faltar data ou algum item tiver campo inválido.

Regras de gravação:
- `nota_fiscal.desconto` é o desconto total informado (sempre positivo; padrão 0).
- `nota_fiscal.valor_total` é o valor pago informado. Se vier vazio, é calculado como soma dos
  itens menos o desconto.
- O desconto não pode ser maior que a soma dos itens.
- A quantidade é gravada com 3 casas decimais (itens em KG).

O modelo de dados está em [docs/diagram.md](docs/diagram.md).

---

## Configuração

Variáveis lidas do `.env`. No Docker, `POSTGRES_HOST`, `OLLAMA_HOST` e `STORAGE_DIR` são
definidos pelo `docker-compose.yml`.

| Variável            | Padrão                    | Descrição                                        |
|---------------------|---------------------------|--------------------------------------------------|
| `POSTGRES_DB`       | `nota_fiscal`             | Nome do banco                                    |
| `POSTGRES_USER`     | `app`                     | Usuário do banco                                 |
| `POSTGRES_PASSWORD` | —                         | Senha do banco (**obrigatória**)                 |
| `POSTGRES_HOST`     | `127.0.0.1`               | Host do banco (execução local)                   |
| `POSTGRES_PORT`     | `5432`                    | Porta do banco                                   |
| `OLLAMA_HOST`       | `http://127.0.0.1:11434`  | Endereço do Ollama (execução local)              |
| `LLM_MODEL`         | `qwen2.5:3b`              | Modelo usado na estruturação                     |
| `LLM_NUM_CTX`       | `8192`                    | Contexto do modelo (cupons longos)               |
| `LLM_TIMEOUT`       | `180`                     | Timeout da chamada ao LLM (segundos)             |
| `MAX_UPLOAD_MB`     | `10`                      | Tamanho máximo do arquivo enviado                |
| `MAX_IMAGE_PIXELS`  | `40000000`                | Resolução máxima aceita (largura × altura)       |
| `STORAGE_DIR`       | `storage/notas`           | Pasta das fotos originais                        |

---

## Desenvolvimento local

A API roda direto na máquina e o Postgres e o Ollama ficam no Docker:

```powershell
python -m venv .venv
.venv\Scripts\activate                     # bash: source .venv/Scripts/activate
pip install -r requirements-dev.txt

docker compose up -d postgres ollama ollama-pull
uvicorn api:app --app-dir src --reload     # http://127.0.0.1:8000/docs
```

Use `127.0.0.1` (e não `localhost`) em `POSTGRES_HOST` e `OLLAMA_HOST`. No Windows,
`localhost` tenta IPv6 primeiro e perde ~2 s a cada conexão nova.

Para rodar os testes:

```bash
pytest
```

Os testes não precisam de Docker: o LLM e o banco são simulados. O teste de OCR baixa os
modelos do RapidOCR (~31 MB) na primeira execução.

---

## Problemas comuns

- **`container name "/ollama" is already in use`**: existe um container com o mesmo nome,
  de outro projeto. Remova com `docker rm ollama` (o mesmo vale para `postgres` e `api`).
- **`could not select device driver "nvidia"`**: o Docker não enxerga a GPU. Atualize o driver
  NVIDIA e o WSL (`wsl --update`) ou suba sem o override de GPU.
- **Porta 5432 ou 11434 ocupada**: há um Postgres ou Ollama instalado direto no Windows.
  Pare o serviço local ou mude a porta no `docker-compose.yml`.
- **Primeira requisição mais lenta (~10 s)**: o modelo é carregado na GPU. O Ollama descarrega
  o modelo depois de 5 minutos sem uso.
- **Git Bash converte caminhos de container** (`/app/...` vira `C:/Program Files/Git/app/...`):
  prefixe o comando com `MSYS_NO_PATHCONV=1`.

---

## Documentação complementar

- [OCR_PARAMETROS.md](OCR_PARAMETROS.md): parâmetros de imagem e OCR, com benchmark
- [docs/diagram.md](docs/diagram.md): modelo de dados
- [main.md](main.md): escopo inicial do projeto
