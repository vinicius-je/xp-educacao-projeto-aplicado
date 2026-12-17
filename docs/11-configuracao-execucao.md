---
titulo: Configuração e execução
descricao: Variáveis de ambiente, como subir a stack com Docker (com ou sem GPU), desenvolvimento local, app no celular e no navegador, comandos do dia a dia e problemas comuns.
tags: [configuracao, execucao, docker, env, instalacao, desenvolvimento, troubleshooting]
atualizado: 2026-12-14
fontes:
  - GUIA_EXECUCAO.md
  - .env.example
  - docker-compose.yml
  - docker-compose.gpu.yml
  - Dockerfile
  - src/config.py
  - mobile/package.json
---

# Configuração e execução

A stack de notas fiscais roda em Docker na máquina do usuário. O app roda no celular pelo Expo Go ou no navegador.

## Pré-requisitos

- Docker Desktop (no Windows, com backend WSL2).
- Cerca de 10 GB livres em disco: imagem do Ollama (~5 GB), modelo `qwen2.5:3b` (~1,9 GB) e imagem da API (~600 MB).
- Opcional: GPU NVIDIA com driver atualizado; 4 GB de VRAM bastam para o `qwen2.5:3b`.
- Para o app: Node.js 22.13+ e o app Expo Go num celular Android na mesma rede Wi-Fi do computador.

## Variáveis de ambiente da API

As variáveis ficam num arquivo `.env` na raiz, que não é versionado (o `.gitignore` bloqueia todo `.env`). No Docker, `POSTGRES_HOST`, `OLLAMA_HOST` e `STORAGE_DIR` são definidos pelo `docker-compose.yml`.

| Variável | Padrão | Descrição |
|---|---|---|
| `POSTGRES_DB` | `nota_fiscal` | Nome do banco |
| `POSTGRES_USER` | `app` | Usuário do banco |
| `POSTGRES_PASSWORD` | — | Senha do banco, obrigatória |
| `POSTGRES_HOST` | `127.0.0.1` | Host do banco (execução local) |
| `POSTGRES_PORT` | `5432` | Porta do banco |
| `OLLAMA_HOST` | `http://127.0.0.1:11434` | Endereço do Ollama (execução local) |
| `LLM_MODEL` | `qwen2.5:3b` | Modelo de estruturação |
| `LLM_NUM_CTX` | `8192` | Contexto do modelo (cupons longos) |
| `LLM_TIMEOUT` | `180` | Timeout da chamada ao LLM, em segundos |
| `MAX_UPLOAD_MB` | `10` | Tamanho máximo do arquivo enviado |
| `MAX_IMAGE_PIXELS` | `40000000` | Resolução máxima (largura × altura) |
| `STORAGE_DIR` | `storage/notas` | Pasta das fotos originais, relativa à raiz |
| `API_BIND_HOST` | `127.0.0.1` | Interface da porta da API no Docker; `0.0.0.0` expõe na rede local |
| `CORS_ORIGINS` | `http://localhost:8081,http://127.0.0.1:8081` | Origens do navegador liberadas, separadas por vírgula; sem `*` |

Use `127.0.0.1`, e não `localhost`, nos hosts: no Windows, `localhost` tenta IPv6 primeiro e perde cerca de 2 s a cada conexão nova.

## Subir com Docker

Com GPU NVIDIA:

```bash
docker compose -f docker-compose.yml -f docker-compose.gpu.yml up -d --build
```

Sem GPU (só CPU; o LLM fica bem mais lento):

```bash
docker compose up -d --build
```

Na primeira execução, as imagens e o modelo são baixados. Para acompanhar: `docker compose logs -f ollama-pull`. Para conferir: `docker compose ps -a` deve mostrar `api` Up, `ollama` e `postgres` healthy e `ollama-pull` Exited (0). O Swagger fica em `http://127.0.0.1:8000/docs`. Para ver se o LLM está na GPU: `docker compose exec ollama ollama ps` (coluna PROCESSOR = "100% GPU").

## Testar com o cupom de exemplo

```bash
# extrai a nota para nota.json
curl.exe -o nota.json -F "file=@src/images/compra.png;type=image/png" http://127.0.0.1:8000/notas
# (opcional) corrija o nota.json como o usuário faria na revisão
# confirma e grava
curl.exe -X POST -H "Content-Type: application/json" --data-binary "@nota.json" http://127.0.0.1:8000/notas/confirmar
# confere o banco
docker compose exec postgres psql -U app -d nota_fiscal -c "SELECT * FROM nota_fiscal"
```

## Comandos do dia a dia

| Ação | Comando |
|---|---|
| Ver logs da API | `docker compose logs -f api` |
| Reconstruir a API após mudar o código | `docker compose up -d --build api` |
| Parar tudo, mantendo os dados | `docker compose down` |
| Parar e apagar banco, modelo e fotos | `docker compose down -v` |
| Trocar o modelo do LLM | mudar `LLM_MODEL` no `.env` e `docker compose up -d` |

Quem subiu com GPU repete `-f docker-compose.yml -f docker-compose.gpu.yml` nos comandos `up`.

## Desenvolvimento local da API

A API roda direto na máquina; Postgres e Ollama ficam no Docker.

```powershell
python -m venv .venv
.venv\Scripts\activate                     # bash: source .venv/Scripts/activate
pip install -r requirements-dev.txt
docker compose up -d postgres ollama ollama-pull
uvicorn api:app --app-dir src --reload     # http://127.0.0.1:8000/docs
```

## App no celular (Expo Go)

1. No `.env` da raiz, defina `API_BIND_HOST=0.0.0.0` e recrie a API. A API não tem autenticação: use só em rede confiável e volte para `127.0.0.1` depois.
2. No Windows, libere as portas 8000 (API) e 8081 (Metro) no firewall, num PowerShell como administrador:
   `New-NetFirewallRule -DisplayName "Notas Fiscais - API e Metro" -Direction Inbound -Protocol TCP -LocalPort 8000,8081 -Action Allow -Profile Private`
3. Teste `http://<IP-do-PC>:8000/docs` no navegador do celular (o IP aparece em `ipconfig`).
4. Crie `mobile/.env` com `EXPO_PUBLIC_API_URL=http://<IP-do-PC>:8000`. No celular, `127.0.0.1` aponta para o próprio aparelho.
5. Em `mobile/`: `npm install` e `npx expo start`; leia o QR code com o Expo Go. Se a rede bloquear, use `npx expo start --tunnel`.

Depois de mudar o `.env` do app, reinicie o `npx expo start` e recarregue o app.

## App no navegador (Expo web)

Rode `npx expo start` em `mobile/` e abra a versão web. O navegador chama a API a partir de `http://localhost:8081`, que precisa estar em `CORS_ORIGINS` (já é o padrão).

## Comandos do app

| Comando (em `mobile/`) | O que faz |
|---|---|
| `npm test` | Testes (Jest + Testing Library) |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | Lint |
| `npm run gen:api` | Regenera `src/api/schema.ts` a partir do OpenAPI (com a API no ar) |

## Banco: recriar e migrar

- O `init.sql` só roda quando o volume do Postgres é criado.
- Recriar do zero: `docker compose down`, `docker volume rm <pasta-do-projeto>_postgres_data` e subir de novo. Apaga todos os dados do banco.
- Atualizar banco antigo sem perder dados: backup com `pg_dump` e `python scripts/migrar_normalizacao_produtos.py`. Ver [06-normalizacao-produtos.md](06-normalizacao-produtos.md).

## Problemas comuns

- **`container name "/ollama" is already in use`:** há um container com o mesmo nome de outro projeto. Remova com `docker rm ollama` (o mesmo vale para `postgres` e `api`).
- **`could not select device driver "nvidia"`:** o Docker não enxerga a GPU. Atualize o driver NVIDIA e o WSL (`wsl --update`) ou suba sem o override de GPU.
- **Porta 5432 ou 11434 ocupada:** há um Postgres ou Ollama instalado no Windows. Pare o serviço local ou mude a porta no compose.
- **Primeira requisição lenta (~10 s):** o modelo está sendo carregado. O Ollama descarrega o modelo após 5 minutos sem uso.
- **App mostra "Sem conexão com o servidor":** confira `EXPO_PUBLIC_API_URL` (IP do PC, não `127.0.0.1`), `API_BIND_HOST=0.0.0.0` e a regra de firewall da porta 8000.
- **Expo Go recusa o projeto por versão de SDK:** atualize o Expo Go pela Play Store.
- **Git Bash converte caminhos de container** (`/app/...` vira `C:/Program Files/Git/app/...`): prefixe o comando com `MSYS_NO_PATHCONV=1`.
