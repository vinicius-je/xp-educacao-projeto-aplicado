# Guia de execução e uso da API

> Voltar ao [índice do repositório](README.md).

Projeto aplicado (XP Educação). Recebe a foto de um cupom fiscal de supermercado, extrai os
produtos e preços e devolve um JSON para o usuário revisar. Depois da confirmação, a compra é
gravada no banco de dados. O app mobile em [`mobile/`](#app-mobile) é o cliente desse fluxo.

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

Crie um arquivo `.env` na raiz do projeto. **Nenhum `.env` é versionado** (o `.gitignore`
bloqueia todos), então cada máquina tem o seu. Modelo:

```bash
# Postgres
POSTGRES_DB=nota_fiscal
POSTGRES_USER=app
POSTGRES_PASSWORD=troque-esta-senha
POSTGRES_HOST=127.0.0.1
POSTGRES_PORT=5432

# LLM (Ollama)
OLLAMA_HOST=http://127.0.0.1:11434
LLM_MODEL=qwen2.5:3b
LLM_NUM_CTX=8192
LLM_TIMEOUT=180

# Rede da API no Docker: 127.0.0.1 = só esta máquina; 0.0.0.0 = rede local (app no celular)
API_BIND_HOST=127.0.0.1

# Origens do navegador liberadas no CORS (app no Expo web), separadas por vírgula
CORS_ORIGINS=http://localhost:8081,http://127.0.0.1:8081

# Upload e armazenamento
MAX_UPLOAD_MB=10
MAX_IMAGE_PIXELS=40000000
STORAGE_DIR=storage/notas
```

Troque pelo menos o `POSTGRES_PASSWORD`. Use `127.0.0.1` (e não `localhost`) nos hosts: no
Windows, `localhost` tenta IPv6 primeiro e perde ~2 s a cada conexão nova. Descrição de cada
variável em [Configuração](#configuração).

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

### Atualizar um banco existente sem perder dados

Bancos criados antes da normalização de nomes de produto não têm `produtos.nome_normalizado`,
`itens_produtos.produto_nome_original` nem os índices do dashboard. Para atualizar no lugar:

```bash
# backup antes (a pasta storage/ não vai para o git)
docker exec postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --no-owner' > storage/backups/nota_fiscal.sql

python scripts/migrar_normalizacao_produtos.py
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build api
```

O script roda numa transação (se algo falhar, nada muda) e pode ser executado mais de uma
vez. Se dois produtos existentes ficarem com o mesmo nome normalizado, ele para sem alterar
nada: mesclar produtos é uma decisão manual. Nos itens antigos, o nome original fica igual ao
nome do produto, porque o texto de cada item não era guardado.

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
- O produto é identificado pelo **nome normalizado** (ver abaixo). Cada item guarda também o
  nome como veio na nota (`produto_nome_original`); a resposta traz os dois (`produto` e
  `produto_normalizado`).

#### Normalização do nome do produto

`normalizar_nome_produto` ([src/utils/texto.py](src/utils/texto.py)) evita produtos duplicados
por diferença de escrita. Regras, nesta ordem: minúsculas, sem acentos, pontuação vira espaço,
espaços repetidos removidos e abreviações conhecidas expandidas.

| Na nota | Normalizado |
|---------|-------------|
| `AÇÚCAR REFINADO` | `acucar refinado` |
| `LEITE-INTEGRAL` | `leite integral` |
| `BISC. CHOC` | `biscoito chocolate` |
| `SUCO S/AÇÚCAR 1,5L` | `suco sem acucar 1.5l` |

- Números, unidades e palavras como `zero`, `light`, `diet` e `integral` são mantidos.
- Vírgula ou ponto entre dígitos é separador decimal e vira `.` (`1,5L` = `1.5L`).
- As abreviações ficam em [src/utils/abreviacoes.py](src/utils/abreviacoes.py) e só são
  trocadas por palavra inteira. Para incluir uma, adicione a chave já normalizada (ex.:
  `'requeij': 'requeijao'`) e rode `pytest tests/test_texto.py`: os testes conferem se o
  dicionário está consistente.
- Não há IA nem comparação aproximada: nomes diferentes depois da normalização continuam sendo
  produtos diferentes.

### Dashboard

Rotas de leitura (`GET`). Datas em `AAAA-MM-DD`, períodos inclusivos. Sem `inicio`/`fim`, o
período é o mês corrente até hoje. Valores em reais; percentuais com uma casa decimal.

| Rota | O que devolve |
|------|---------------|
| `/dashboard/resumo?inicio&fim` | Notas, total gasto, ticket médio, descontos; comparação com o período anterior; projeção do mês corrente |
| `/dashboard/evolucao/mensal?meses=12` | Gasto por mês até o mês corrente (meses sem compra com zero) |
| `/dashboard/evolucao/diaria?mes=AAAA-MM` | Gasto acumulado dia a dia no mês e no mês anterior |
| `/dashboard/evolucao/dia-semana?inicio&fim` | Notas e gasto por dia da semana |
| `/dashboard/economia?inicio&fim` | Descontos por mês e % sobre o valor bruto (pago + desconto) |
| `/dashboard/produtos?inicio&fim&ordem=gasto\|frequencia&limite=10` | Produtos com maior gasto ou que mais aparecem nas notas |
| `/dashboard/produtos/variacao-preco?inicio&fim&limite=10` | Primeiro x último preço unitário no período, por produto e unidade |
| `/produtos/{id}` | Histórico de preços, último preço por estabelecimento e consumo mensal |

Período de comparação do resumo: se o período começa no dia 1 e fica dentro de um mês, compara
com os mesmos dias do mês anterior (1 a 3/11 com 1 a 3/10; o mês inteiro com o mês anterior
inteiro). Nos demais casos, com o mesmo número de dias imediatamente antes.

`422` para período inválido (início depois do fim, mais de 2 anos, mês no futuro) e `404` para
produto inexistente.

> Não há usuários: o dashboard mostra todas as notas do banco. Antes de expor a API fora da
> rede local, é preciso autenticação e uma coluna de usuário em `nota_fiscal`.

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
| `API_BIND_HOST`     | `127.0.0.1`               | Interface da porta da API no Docker (`0.0.0.0` = rede local) |
| `CORS_ORIGINS`      | `http://localhost:8081,http://127.0.0.1:8081` | Origens do navegador liberadas (Expo web), separadas por vírgula. Sem `*`: a API não tem autenticação |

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

Os testes unitários não precisam de Docker: o LLM e o banco são simulados. O teste de OCR
baixa os modelos do RapidOCR (~31 MB) na primeira execução.

Os testes em `tests/integracao` rodam as consultas no Postgres do Docker, num banco separado
(`<POSTGRES_DB>_test`, criado automaticamente e recriado a partir do `init.sql`). O banco
principal não é tocado. Sem o Postgres no ar, eles são pulados.

```bash
pytest -m "not integracao"   # só os unitários
pytest tests/integracao      # só os de integração
```

---

## App mobile

App React Native + TypeScript (Expo SDK 58, Expo Router) em [`mobile/`](mobile/README.md):

| Tela | O que faz |
|------|-----------|
| Nova nota | Tira foto ou escolhe da galeria, recorta o cupom e mostra a prévia |
| Processando | Animação de leitura enquanto a API roda OCR + LLM; botão Cancelar |
| Revisar nota | Edita estabelecimento, data, itens (adicionar/remover), desconto e valor pago; **Salvar** grava no banco |

A foto é reduzida para no máximo 2000 px e convertida para JPEG no próprio celular antes do envio.

### Pré-requisitos

- Node.js 22.13+ (recomendado: a versão LTS atual)
- Celular Android com o app **Expo Go** (Play Store), na mesma rede Wi-Fi do computador
- Stack Docker no ar (seção [Executar com Docker](#executar-com-docker))

### 1. Expor a API na rede local

Por padrão a API só aceita conexões desta máquina. Para o celular alcançá-la, defina no `.env`
da raiz:

```bash
API_BIND_HOST=0.0.0.0
```

e recrie a API: `docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d`.

> A API não tem autenticação. Use `0.0.0.0` apenas em uma rede confiável e volte para
> `127.0.0.1` quando terminar.

No Windows, libere as portas da API (8000) e do Metro (8081) no firewall, em um PowerShell
**como administrador**:

```powershell
New-NetFirewallRule -DisplayName "Notas Fiscais - API e Metro" -Direction Inbound -Protocol TCP -LocalPort 8000,8081 -Action Allow -Profile Private
```

Teste abrindo `http://<IP-do-PC>:8000/docs` no navegador do celular (o IP aparece em `ipconfig`).

### 2. Configurar e iniciar o app

Crie `mobile/.env` (não versionado) com o IP do PC na rede, que aparece em `ipconfig`.
No celular, `127.0.0.1` aponta para o próprio aparelho.

```bash
EXPO_PUBLIC_API_URL=http://<IP-do-PC>:8000
```

```powershell
cd mobile
npm install
npx expo start
```

Leia o QR code com o Expo Go. Se a rede bloquear a conexão, use `npx expo start --tunnel`.
Depois de alterar o `.env` do app, reinicie o `npx expo start` e recarregue o app.

### Comandos do app

| Comando (em `mobile/`) | O que faz |
|------------------------|-----------|
| `npm test`             | Testes (Jest + Testing Library) |
| `npm run typecheck`    | Verificação de tipos |
| `npm run lint`         | Lint |
| `npm run gen:api`      | Regenera `src/api/schema.ts` a partir do OpenAPI da API (com a API no ar) |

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
- **App mostra "Sem conexão com o servidor"**: confira `EXPO_PUBLIC_API_URL` em `mobile/.env`
  (IP do PC, não `127.0.0.1`), `API_BIND_HOST=0.0.0.0` e a regra de firewall da porta 8000.
- **Expo Go recusa o projeto por versão de SDK**: atualize o Expo Go pela Play Store; ele só
  roda a SDK mais recente.
- **Git Bash converte caminhos de container** (`/app/...` vira `C:/Program Files/Git/app/...`):
  prefixe o comando com `MSYS_NO_PATHCONV=1`.

---

## Documentação complementar

- [OCR_PARAMETROS.md](OCR_PARAMETROS.md): parâmetros de imagem e OCR, com benchmark
- [docs/diagram.md](docs/diagram.md): modelo de dados
- [mobile/README.md](mobile/README.md): estrutura do app mobile
