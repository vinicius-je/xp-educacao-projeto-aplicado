---
titulo: Segurança e privacidade
descricao: Como o projeto protege dados de notas fiscais - processamento local, dados sensíveis fora do repositório, exposição de rede, limites de upload, SQL seguro, riscos atuais e pontos de LGPD.
tags: [seguranca, privacidade, lgpd, autenticacao, cors, upload, dados-sensiveis]
atualizado: 2026-12-14
fontes:
  - src/config.py
  - src/api.py
  - src/modules/process_imagem.py
  - src/repositories/dashboard_repository.py
  - docker-compose.yml
  - Dockerfile
  - .gitignore
  - .dockerignore
---

# Segurança e privacidade

Notas fiscais mostram onde, quando e o que uma pessoa compra. O projeto trata esses dados como sensíveis. Este documento descreve as proteções existentes e os riscos que ainda precisam ser resolvidos antes de qualquer uso fora da rede local.

## Processamento local

- O OCR (RapidOCR) roda dentro do processo da API, e o LLM (Ollama) roda num container local. Fotos e textos das notas não são enviados para serviços externos.
- Os modelos do RapidOCR são baixados no build da imagem Docker; o modelo do LLM é baixado pelo serviço `ollama-pull` na primeira subida. Depois disso, a extração não depende de internet.

## Dados sensíveis fora do repositório e da imagem

- **`.env`:** nenhum arquivo `.env` é versionado, em nenhuma pasta (`.env`, `.env.*`, `*.env` no `.gitignore`).
- **Notas reais:** nada em `src/images` entra no git, exceto o cupom de exemplo `compra.png`; arquivos `NF*` também são bloqueados.
- **Fotos enviadas:** a pasta `storage/` não é versionada.
- **Imagem Docker:** o `.dockerignore` exclui `.env`, `storage`, `src/images`, testes, documentação e o app.
- **Credenciais locais de ferramentas** (projeto do DBeaver) também estão no `.gitignore`.

## Exposição de rede

- Todas as portas do Docker ficam em `127.0.0.1` por padrão. A porta da API só vai para a rede local com `API_BIND_HOST=0.0.0.0`, necessário para o celular, e a recomendação é usar só em rede confiável e voltar depois.
- A regra de firewall sugerida para o Windows vale apenas para o perfil de rede privada.
- **CORS:** só as origens listadas em `CORS_ORIGINS` (padrão: o Expo web em `localhost:8081`), métodos GET e POST e o cabeçalho `Content-Type`. Nunca `*`.

## Proteção contra entradas maliciosas

- **Tipo do arquivo:** só JPEG e PNG pelo `Content-Type`; o conteúdo ainda precisa ser decodificado pelo Pillow e pelo OpenCV.
- **Tamanho do arquivo:** a API lê no máximo o limite + 1 byte, então um upload enorme não é carregado inteiro na memória.
- **Bomba de descompressão:** a resolução é lida só do cabeçalho antes de decodificar; acima de `MAX_IMAGE_PIXELS`, a imagem é recusada.
- **Nome do arquivo gravado:** gerado pelo servidor (UUID), nunca vindo do cliente. Na confirmação, `imagem_id` precisa seguir `^[0-9a-f]{32}\.(jpg|png)$`, o que impede caminhos como `../`.
- **SQL:** todas as consultas usam parâmetros. A ordenação do ranking vem de um dicionário fixo (`ORDENS_RANKING`); o SQL nunca recebe texto da requisição.
- **Limites de parâmetros:** `limite` de 1 a 50, `meses` de 1 a 36, período de no máximo 731 dias, `mes` no formato AAAA-MM.

## Container e banco

- O container da API roda com usuário sem privilégios (`app`, uid 1000).
- A senha do Postgres é obrigatória para a API (`POSTGRES_PASSWORD`); sem ela, a conexão falha com mensagem clara. O compose usa `changeme` como padrão só se a variável faltar, por isso o `.env` deve definir uma senha própria.

## Riscos atuais

- **Sem autenticação:** qualquer pessoa que alcance a API lê todas as notas e grava novas. Por isso a API fica em `127.0.0.1` por padrão.
- **Sem separação por usuário:** o painel soma todas as notas do banco.
- **HTTP sem TLS:** na rede local, o tráfego entre celular e PC não é criptografado.
- **Fotos órfãs:** a foto é gravada na extração; se o usuário descartar a nota, o arquivo continua no armazenamento.
- **Sem limite de taxa:** nada impede muitas requisições seguidas a `POST /notas`, que são caras (OCR + LLM).

Antes de expor a API fora da rede local são necessários, no mínimo: autenticação, coluna de usuário em `nota_fiscal` com filtro em todas as consultas, HTTPS e limite de taxa.

## Pontos de LGPD

Uma versão com vários usuários tratará dados pessoais (hábitos de consumo e locais de compra). Pontos a considerar:

- base legal e consentimento explícito para guardar notas e fotos;
- direito de acesso, correção e exclusão (hoje não há exclusão de notas);
- prazo de retenção das fotos originais, que podem conter CPF quando o consumidor o informa na nota;
- minimização: o app já guarda só os campos necessários, e o prompt manda ignorar CNPJ, endereço, dados de pagamento e chave de acesso.
