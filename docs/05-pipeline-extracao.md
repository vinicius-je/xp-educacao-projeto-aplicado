---
titulo: Pipeline de extração da nota fiscal
descricao: Como a API transforma a foto do cupom em JSON - decodificação, tratamento de imagem com OpenCV, OCR com RapidOCR, estruturação com LLM local e pós-processamento.
tags: [pipeline, ocr, llm, imagem, opencv, rapidocr, ollama, prompt, extracao]
atualizado: 2026-12-14
fontes:
  - src/services/pipeline_service.py
  - src/modules/process_imagem.py
  - src/modules/process_ocr.py
  - src/modules/process_llm.py
  - src/modules/prompt.py
  - src/schemas.py
  - src/api.py
  - OCR_PARAMETROS.md
---

# Pipeline de extração da nota fiscal

O pipeline de extração roda em `POST /notas`. Ele recebe os bytes da foto e devolve a nota estruturada para revisão. Nada é gravado no banco nesta etapa; só a foto original é guardada no fim.

## Etapas em ordem

```
bytes da foto (JPEG/PNG)
  → decode_image          limite de pixels pelo cabeçalho, decodificação, rotação EXIF
  → process_image         redução para 2000 px e recorte do recibo
  → process_ocr_to_string RapidOCR + reconstrução das linhas
  → process_llm_request   Ollama (qwen2.5:3b) com JSON schema
  → pós-processamento     data, desconto, estabelecimento
  → grava a foto          imagem_id
  → JSON para revisão
```

A ordem de impacto na qualidade é: **imagem boa > OCR bom > LLM bom**. Toda mudança de parâmetro deve ser medida num caso real, porque nem toda "otimização" ajuda. A binarização adaptativa, por exemplo, parecia ajudar o Tesseract, mas dobrava o erro.

A orquestração fica em `process_nota` (`src/services/pipeline_service.py`). OCR e LLM são bloqueantes, então a rota os executa fora do event loop (`run_in_threadpool`).

## Validação do upload

Antes do pipeline, a rota `POST /notas` confere o arquivo:

- tipo `image/jpeg` ou `image/png`, senão 415;
- lê no máximo `MAX_UPLOAD_BYTES + 1` bytes, o suficiente para saber se passou do limite (413 acima de `MAX_UPLOAD_MB`, padrão 10 MB);
- arquivo vazio: 422.

## Etapa 1: decodificação da imagem

`decode_image` (`src/modules/process_imagem.py`):

- Lê só o cabeçalho com Pillow para saber largura e altura **antes** de decodificar. Imagens acima de `MAX_IMAGE_PIXELS` (padrão 40 milhões de pixels) são recusadas. Isso barra "bombas de descompressão", como um PNG de 30000 × 30000 que ocuparia gigabytes de memória.
- Decodifica com `cv2.imdecode(..., IMREAD_COLOR)`, que já aplica a rotação EXIF gravada pelo celular (foto em pé não chega deitada).
- Bytes inválidos ou corrompidos geram `ImagemInvalidaError` (422).

## Etapa 2: tratamento da imagem

`process_image` faz só dois ajustes; a imagem segue colorida, porque o RapidOCR foi treinado com imagens naturais. Desfoque, binarização adaptativa e ampliação 2× foram removidos do pipeline.

- **Limite de tamanho (`MAX_SIDE = 2000`):** fotos com lado maior que 2000 px são reduzidas com `INTER_AREA`. Um celular de 12 MP vira cerca de 2000 × 1500. Imagens menores nunca são ampliadas. O app já reduz para 2000 px antes do envio, e o RapidOCR também limita a 2000 px internamente.
- **Recorte do recibo (`CROP_MIN_AREA = 0.20`, `CROP_MAX_AREA = 0.95`):** limiarização de Otsu e maior contorno isolam o papel do fundo escuro da mesa. O recorte só é aplicado se o retângulo do contorno ocupar entre 20% e 95% da imagem. Acima de 95%, o contorno é a foto inteira (fundo claro) e recortar é inútil. Abaixo de 20%, o contorno é um pedaço do recibo ou outro objeto, e recortar seria perigoso.

## Etapa 3: OCR com RapidOCR

`process_ocr_to_string` (`src/modules/process_ocr.py`):

- **Motor:** RapidOCR com os modelos padrão da versão 3.10, PP-OCRv6 small, multilíngue (inclui português), rodando em ONNX Runtime na CPU. São cerca de 31 MB de modelos, baixados no build da imagem Docker para o container não depender de internet na primeira requisição.
- **Instância única e trava:** o motor é carregado uma vez (`lru_cache`). Como o objeto `RapidOCR` guarda parâmetros a cada chamada, o acesso é serializado com `threading.Lock`.
- **Parâmetros (`OCR_PARAMS`):** só `Global.log_level = error`. Outras chaves úteis: `Det.model_type`/`Rec.model_type` (TINY é mais rápido; MEDIUM ficou 8× mais lento e não melhorou), `Global.text_score` (padrão 0,5, descarta caixas com confiança menor) e `Global.max_side_len` (padrão 2000).
- **Reconstrução das linhas (`agrupar_linhas`, `LINE_TOLERANCE = 0.5`):** o RapidOCR devolve caixas de texto soltas, não linhas. A função junta caixas cujo centro vertical difere menos de 50% da altura da menor caixa e ordena cada linha da esquerda para a direita. Isso reconstrói linhas como `Total R$ --> 43,00`, essenciais para o LLM associar valores a rótulos. Tolerância maior (0,8) junta linhas vizinhas em recibo torto; menor (0,3) quebra linhas em fotos levemente inclinadas.
- **Normalização de caracteres:** o sinal `×` vira `x`.
- **Sem texto:** se o OCR não reconhecer nada, a API responde 422 "Nenhum texto reconhecido na imagem.".

## Etapa 4: estruturação com o LLM

`process_llm_request` (`src/modules/process_llm.py`) chama o Ollama com:

- modelo `LLM_MODEL` (padrão `qwen2.5:3b`);
- mensagens: o prompt do sistema (`src/modules/prompt.py`) e "Texto do cupom:" seguido do texto do OCR;
- `format` = JSON schema de `NotaLLM`, que restringe a geração à estrutura esperada;
- `temperature: 0` e `num_ctx` = `LLM_NUM_CTX` (padrão 8192, para cupons longos);
- timeout do cliente = `LLM_TIMEOUT` (padrão 180 s).

O schema `NotaLLM` exige todos os campos: `empresa`, `data`, `itens` (cada um com `produto`, `quantidade`, `unidade` em `UN` ou `KG`, `preco_unitario`, `valor_total`), `valor_total` e `desconto`. Sem a informação, o modelo devolve texto vazio. O resultado validado é convertido para `NotaExtraida`, em que todos os campos são opcionais.

## Regras do prompt do LLM

O prompt do sistema descreve o modelo como extrator de dados de cupons fiscais vindos de OCR. Pontos principais:

- **Contexto:** o texto pode ter letras trocadas, espaços faltando e colunas desalinhadas; layouts variam entre NFC-e, SAT e ECF; números usam vírgula decimal.
- **Empresa:** nome do estabelecimento no topo; prefere nome fantasia à razão social; sem CNPJ, endereço, telefone ou inscrição estadual.
- **Data:** data de emissão em DD/MM/AAAA, sem hora.
- **Produto:** remove número do item, código do produto ou de barras e a unidade solta no fim; **mantém** tamanho e volume que fazem parte do nome ("5KG", "2L", "350ML"); corrige só erros evidentes de OCR ("HONSTER" → "MONSTER"); não inventa produtos.
- **Quantidade e unidade:** números do nome não são quantidade; quantidade ilegível vira 1 quando preço unitário e total são iguais.
- **Preços:** copiados exatamente como aparecem, sem recalcular.
- **Descontos:** linhas de desconto nunca viram item.
- **Totais:** `valor_total` é o valor final pago ("Valor a Pagar", "Total a Pagar", "Líquido", "Valor Pago"); `desconto` é o total de descontos, positivo, ou 0. Não confundir com "Valor Total" ou "Subtotal", que são antes do desconto.
- **Ignorar:** CNPJ, endereço, operador, caixa, subtotal, troco, forma de pagamento, autorização, NSU, tributos, chave de acesso, QR Code.
- **Exemplos de layout:** `6UN x 4,99 29,94`, `BANANA PRATA 0,176KG x 5,98 1,05`, `1,000 x R$ 6,000 => R$ 6,000` e colunas sem "x" com código de barras. Quando nome e valores estão em linhas separadas, os números pertencem ao produto da linha de cima.

## Etapa 5: pós-processamento

Depois do LLM, o backend corrige o que modelos pequenos costumam errar:

- **Estabelecimento:** fica só a primeira linha (o modelo às vezes copia o cabeçalho inteiro); vazio vira nulo.
- **Data:** a data do LLM é convertida com `parse_data_br`. Se faltar ou for inválida, a API procura a primeira data válida no texto do OCR (`extrair_data_texto`). O resultado sai em DD/MM/AAAA, ou nulo.
- **Desconto:** vira valor absoluto, porque o modelo pode copiar o sinal da linha "DESCONTO R$ -1,00".

## Gravação da foto original

Só depois da extração bem-sucedida a foto é gravada por `LocalImageStorage` em `STORAGE_DIR` (padrão `storage/notas`; no Docker, o volume `notas_storage`). O nome do arquivo é um UUID hexadecimal de 32 caracteres mais a extensão (`.jpg` ou `.png`), devolvido como `imagem_id`.

## Erros do pipeline e status HTTP

| Situação | Exceção | Status |
|---|---|---|
| Imagem inválida, corrompida ou grande demais | `ImagemInvalidaError` | 422 |
| Nenhum texto reconhecido | `TextoNaoReconhecidoError` | 422 |
| LLM devolveu JSON fora do schema | `LLMOutputError` | 502, com o texto bruto em `raw` |
| Ollama fora do ar, timeout ou modelo não baixado | `LLMIndisponivelError` | 503 |

## Benchmark do OCR

Medido no cupom de exemplo `src/images/compra.png`. CER é a taxa de erro por caractere contra a transcrição manual (menor é melhor).

| Configuração | CER | Tempo (CPU i7-12650H) |
|---|---|---|
| Tesseract 5, PSM 6 + binarização adaptativa + ampliação 2× (pipeline antigo) | 5,9% | — |
| Tesseract 5, cinza + ampliação 2×, sem binarização | 2,9% | — |
| **RapidOCR 3.10, PP-OCRv6 small (usado)** | **1,4%** | ~1,5 s |
| RapidOCR, PP-OCRv6 medium | 1,8% | ~12,5 s |
| RapidOCR, PP-OCRv5 det + rec latino | 2,1% | ~1,4 s |

Com o PP-OCRv6 small, todos os produtos e valores do cupom de exemplo saíram corretos. Erros restantes: `×` no lugar de `x` (normalizado no código) e "Líquido" sem acento. Ampliar a imagem não melhorou o RapidOCR. Limitação: o benchmark usa uma única imagem limpa, não uma foto de celular.

## Exemplo de saída

Resposta de `POST /notas` para o cupom de exemplo (trecho):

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
