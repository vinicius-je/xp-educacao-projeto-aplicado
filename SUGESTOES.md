# Sugestões para o Projeto — API de Notas Fiscais

Documento de recomendações a partir do objetivo descrito em [main.md](main.md).
Escopo: **MVP prático + roadmap**, mantendo **Python** e **LLM local (Ollama)**, reaproveitando os módulos de imagem/OCR/LLM que já existem.

---

## 1. O que já existe × o que falta

O núcleo do processamento **já está pronto e é reaproveitável**. Falta a camada de serviço (API), o armazenamento e a persistência.

| Etapa (main.md) | Atende hoje | Falta |
|---|---|---|
| Recebe NF em JPEG/PNG | — | Endpoint de upload |
| Nota é armazenada | — | MinIO (arquivo) + registro no banco |
| Correção da imagem | [modules/process_imagem.py](modules/process_imagem.py) | Só orquestrar |
| OCR | [modules/process_orc.py](modules/process_orc.py) | Só orquestrar |
| LLM sobre os dados | [modules/process_llm.py](modules/process_llm.py) + [modules/prompt.py](modules/prompt.py) | Validar saída |
| JSON na tela do usuário | parcial (`print` em [main.py](main.py)) | Resposta HTTP |
| Usuário corrige os dados | — | Endpoint de update |
| Registra a compra na base | — | Banco de dados (modelo relacional) |

**Conclusão:** não reescrever OCR/LLM/imagem. Construir em volta deles.

---

## 2. Tecnologias recomendadas

| Camada | Recomendado | Por quê |
|---|---|---|
| **API** | **FastAPI** | Mesma linguagem do pipeline (zero reescrita). `UploadFile` nativo pra receber JPEG/PNG. Swagger/OpenAPI automático. `async` ajuda no I/O de MinIO/DB. |
| Servidor | **uvicorn** | Servidor ASGI padrão do FastAPI. |
| Imagem | **OpenCV** (mantido) | Já validado — ver [OCR_PARAMETROS.md](OCR_PARAMETROS.md). |
| OCR | **pytesseract / Tesseract** (mantido) | Já validado. |
| LLM | **Ollama + qwen2.5** (mantido) | Local, sem custo por chamada, dado não sai da máquina. |
| Validação | **Pydantic** | Já vem com FastAPI. Modela a NF e reforça o JSON de saída do LLM. |
| ORM | **SQLAlchemy 2.x** + **Alembic** | Acesso ao banco + migrações versionadas. |
| Objetos | **SDK `minio`** | Cliente pro MinIO (ou `boto3`, compatível S3). |

**Alternativa à API:** Flask, se preferir algo mais simples e síncrono — mas perde upload nativo, docs automáticas e async. Recomendação continua sendo FastAPI.

---

## 3. Banco de dados — **PostgreSQL**

Dados são **relacionais** (uma compra tem N itens). Postgres ainda oferece `JSONB` pra guardar o JSON bruto do LLM ao lado dos campos normalizados. Roda fácil em Docker.

> SQLite serve só pra protótipo local. Como o projeto já sobe MinIO + Ollama em Docker, subir Postgres junto é o caminho coerente.

### Modelo proposto

```
nota_fiscal
  id                PK
  object_key_orig   texto   -- chave do arquivo original no MinIO
  object_key_proc   texto   -- chave da imagem processada no MinIO
  status            enum    -- RECEBIDA | PROCESSADA | REVISADA | CONFIRMADA
  json_bruto        JSONB   -- saída crua do LLM
  criado_em         timestamp

compra
  id                PK
  nota_fiscal_id    FK -> nota_fiscal
  empresa           texto
  data_compra       date
  total             numeric
  criado_em         timestamp

item_compra
  id                PK
  compra_id         FK -> compra
  produto           texto
  quantidade        numeric
  preco_unitario    numeric
  valor_total       numeric
  desconto          numeric
```

O campo `status` cobre o passo *"usuário corrige antes de salvar"*:
`RECEBIDA → PROCESSADA → REVISADA → CONFIRMADA`.

---

## 4. Armazenamento de objetos — **MinIO**

MinIO é um S3 self-hosted. Guarda os **binários** (imagem original + processada) fora do banco; o banco guarda só a `object_key`. Mantém o Postgres leve e permite servir/baixar a imagem depois.

- **Buckets:** `notas-originais/`, `notas-processadas/`
- **Portas:** `9000` (API S3), `9001` (console web)
- Credenciais via variável de ambiente, volume persistente.

Adicionar ao `docker-compose.yml`:

```yaml
  minio:
    image: minio/minio
    container_name: minio
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    volumes:
      - minio_data:/data
    restart: unless-stopped

  postgres:
    image: postgres:16
    container_name: postgres
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: notas
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

# adicionar em volumes:
#   minio_data:
#   postgres_data:
```

**Fluxo de armazenamento:** upload chega → salva original no MinIO → processa → salva processada no MinIO → grava as duas keys em `nota_fiscal`.

---

## 5. Desenho arquitetural

```mermaid
flowchart TD
    U[Usuário] -->|POST imagem JPEG/PNG| API[FastAPI]
    API -->|salva original| M[(MinIO)]
    API --> P[Pipeline]

    subgraph P[Pipeline - modules atuais]
        IMG[process_imagem] --> OCR[process_orc] --> LLM[process_llm + prompt]
    end

    P -->|salva imagem processada| M
    P -->|JSON extraído| API
    API -->|status PROCESSADA| DB[(PostgreSQL)]
    API -->|JSON na tela| U

    U -->|PUT dados corrigidos| API
    API -->|persiste compra + itens, status CONFIRMADA| DB
```

### Estrutura de pastas proposta

```
app/
  main.py              # rotas FastAPI
  schemas.py           # modelos Pydantic (NotaFiscal, Item...)
  db.py                # engine/session SQLAlchemy
  models.py            # tabelas ORM
  storage.py           # cliente MinIO (upload/download)
  services/
    pipeline.py        # orquestra os modules/ existentes
modules/               # MANTIDOS como estão
  process_imagem.py
  process_orc.py
  process_llm.py
  prompt.py
```

`services/pipeline.py` apenas encadeia o que já existe:

```python
# pseudo — reaproveita os módulos atuais
img  = process_imagem.process_image(path)
text = process_orc.process_ocr_to_string(img)
json = process_llm.process_llm_request(text)
```

### Endpoints do MVP

| Método | Rota | Faz |
|---|---|---|
| `POST` | `/notas` | Recebe imagem, salva no MinIO, roda pipeline, devolve JSON + `id`. Status `PROCESSADA`. |
| `GET` | `/notas/{id}` | Retorna status e JSON da nota. |
| `PUT` | `/notas/{id}` | Recebe o JSON corrigido pelo usuário, persiste `compra` + `item_compra`. Status `CONFIRMADA`. |

> No MVP o pipeline roda **síncrono** dentro do `POST`. Fila/worker fica no roadmap.

---

## 6. Melhorias propostas (roadmap)

Ordenado por custo/benefício.

1. **Alinhar parâmetros de OCR.** [modules/process_orc.py](modules/process_orc.py) usa `OEM=2 / PSM=4`, mas [OCR_PARAMETROS.md](OCR_PARAMETROS.md) conclui que **PSM 6 / OEM 3** venceu. Divergência real — corrigir o código pro que foi medido.
2. **Validar saída do LLM.** Hoje [main.py](main.py) só imprime erro se o JSON vier inválido. Validar com Pydantic e **reprompt automático** quando não vier JSON válido.
3. **Score de confiança por campo.** Usar `pytesseract.image_to_data` pra pegar confiança do OCR e **destacar campos duvidosos** na tela de correção.
4. **Processamento assíncrono.** Quando o volume subir: fila (Celery/RQ + Redis) ou `BackgroundTasks`, com `POST` retornando `202` e o cliente consultando via `GET /notas/{id}`.
5. **Deduplicação.** Hash da imagem pra não gravar a mesma compra duas vezes.
6. **Autenticação.** API key simples antes de expor a API.
7. **Testes.** `pytest` sobre `modules/`, usando as imagens de [images/](images/) como fixtures (comparar JSON extraído com um esperado).
8. **Observabilidade.** Log estruturado + tempo de cada etapa (imagem/OCR/LLM) — o próprio `OCR_PARAMETROS.md` diz *"sempre medir no seu caso real"*.
9. **Configuração por env var.** Host do Ollama ([modules/process_llm.py](modules/process_llm.py)) e caminho do Tesseract ([modules/process_orc.py](modules/process_orc.py)) estão hardcoded — mover pra variáveis de ambiente.

---

## Resumo de uma linha

Manter o pipeline atual intacto, embrulhar em **FastAPI**, guardar arquivos no **MinIO** e dados no **PostgreSQL**, com um fluxo de 3 endpoints (upload → correção → persistência).
