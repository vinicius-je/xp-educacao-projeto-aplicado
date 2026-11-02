# Parâmetros de OCR e Processamento de Imagem

Leitura complementar. Explica cada parâmetro do pipeline de extração da nota fiscal.

## Ordem de impacto

**Imagem boa > OCR bom > LLM bom.**

Sempre medir no seu caso real; nem toda "otimização" ajuda. Exemplo: a binarização
adaptativa, que parecia ajudar o Tesseract, dobrava o erro de caracteres (ver benchmark).

Pipeline: `decode_image` → `process_image` (imagem) → `process_ocr_to_string` (OCR) → `process_llm_request` (estrutura em JSON).

---

## Benchmark (`src/images/compra.png`)

CER = taxa de erro por caractere contra a transcrição manual do cupom (menor é melhor).

| Configuração | CER | Tempo (CPU i7-12650H) |
|---|---|---|
| Tesseract 5, PSM 6 + binarização adaptativa + ampliação 2× (pipeline antigo) | 5,9% | — |
| Tesseract 5, cinza + ampliação 2×, sem binarização | 2,9% | — |
| **RapidOCR 3.10, PP-OCRv6 small (padrão)** ← **usado** | **1,4%** | ~1,5 s |
| RapidOCR, PP-OCRv6 medium | 1,8% | ~12,5 s |
| RapidOCR, PP-OCRv5 det + rec latino | 2,1% | ~1,4 s |

Com o PP-OCRv6 small todos os produtos e valores saíram corretos. Erros restantes:
`×` no lugar de `x` (normalizado no código) e `Líquido` sem acento.
Ampliar a imagem não melhorou o RapidOCR (ele redimensiona internamente).

Limitação: uma única imagem limpa, não uma foto de celular. Montar um conjunto de
fotos reais com o resultado esperado antes de trocar parâmetros.

---

## OCR — `modules/process_ocr.py`

### Motor: RapidOCR (modelos PaddleOCR em ONNX)
Detecção de caixas de texto + reconhecimento de cada caixa, rodando em `onnxruntime` (CPU).
Modelos padrão do `rapidocr` 3.10: **PP-OCRv6 small**, multilíngue (inclui português).
- ~31 MB de modelos, baixados de modelscope.cn **na primeira execução** e guardados em
  `site-packages/rapidocr/models`.
- **Deploy:** baixar os modelos no build da imagem Docker (rodar um OCR de aquecimento no
  `Dockerfile`), senão o primeiro request depende de internet.

### `OCR_PARAMS = {'Global.log_level': 'error'}`
Parâmetros repassados ao `RapidOCR(params=...)`. Outras chaves úteis:
- `'Det.model_type'` / `'Rec.model_type'`: `ModelType.TINY` (mais rápido) ou `ModelType.MEDIUM` (8× mais lento, não melhorou aqui)
- `'Global.text_score'` (padrão `0.5`): descarta caixas com confiança menor
- `'Global.max_side_len'` (padrão `2000`): lado máximo usado internamente

### `LINE_TOLERANCE = 0.5`
O RapidOCR devolve **caixas soltas**, não linhas. `agrupar_linhas` junta caixas cujo centro
vertical difere menos de 50% da altura da caixa e ordena da esquerda para a direita.
Isso reconstrói linhas como `Total R$ --> 43,00`, essenciais para o LLM associar valores.
- Maior (`0.8`) = junta linhas vizinhas por engano em recibo torto
- Menor (`0.3`) = quebra uma linha em duas quando a foto está levemente inclinada

### Motor único + lock
O modelo é carregado uma vez (`lru_cache`). O objeto `RapidOCR` guarda parâmetros a cada
chamada, então o acesso é serializado com `threading.Lock`.

---

## Imagem — `modules/process_imagem.py`

Pipeline: `decode (Pillow header + cv2.imdecode) → limitar tamanho → recorte do recibo`.
A imagem segue **colorida**: o RapidOCR foi treinado com imagens naturais. Blur,
binarização adaptativa e ampliação 2× foram removidos.

### `MAX_IMAGE_PIXELS` (env, padrão 40 MP)
Lido só do cabeçalho (Pillow) antes de decodificar. Barra imagens gigantes (ex.: PNG de
30000×30000 que ocuparia GBs de memória).

### `MAX_SIDE = 2000`
Reduz (`INTER_AREA`) fotos maiores — celular de 12 MP vira ~2000×1500. Nunca amplia.

### Recorte: `CROP_MIN_AREA = 0.20`, `CROP_MAX_AREA = 0.95`
Otsu + maior contorno isola o recibo do fundo escuro da mesa. Só aplica se o contorno
ocupar entre 20% e 95% da imagem:
- `> 95%`: contorno é a foto inteira (fundo claro) — recorte inútil
- `< 20%`: pegou um pedaço do recibo ou um objeto — recorte perigoso

### Rotação EXIF
`cv2.imdecode(..., IMREAD_COLOR)` aplica a orientação gravada pelo celular.

---

## Próximos passos (fora do escopo atual)

- Correção de perspectiva (4 cantos do papel) e de inclinação
- Detecção de foto borrada (variância do Laplaciano) para pedir nova foto
- Conjunto de teste com fotos reais para medir CER e acurácia por campo
