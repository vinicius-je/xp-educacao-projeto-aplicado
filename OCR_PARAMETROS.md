# Parâmetros de OCR e Processamento de Imagem

Leitura complementar. Explica cada parâmetro do pipeline de extração da nota fiscal.

## Ordem de impacto

**Imagem boa > OCR bom > LLM bom.**

Maior ganho veio do **crop** (isolar o recibo do fundo escuro da mesa). Depois o **PSM** do Tesseract. A whitelist de caracteres foi testada e **piorou** (colou palavras, removeu espaços) — descartada. Sempre medir no seu caso real; nem toda "otimização" ajuda.

Pipeline: `process_image` (imagem) → `process_ocr_to_string` (OCR) → `process_llm_request` (estrutura em JSON).

---

## OCR — `modules/process_orc.py`

### `OCR_LANG = 'por'`
Idioma do modelo treinado. Tesseract usa um modelo por língua.
- `por` = português, `eng` = inglês
- Combinar: `'por+eng'`
- Precisa do pacote instalado (arquivo `por.traineddata`)

### `OCR_OEM = 1` — OCR Engine Mode
Qual motor reconhece a letra:
- `0` legacy (motor velho, baseado em padrões)
- `1` LSTM (rede neural, moderno, melhor) ← **usado**
- `2` legacy + LSTM
- `3` default — Tesseract escolhe

Usamos `1` (LSTM puro): moderno e determinístico.

### `OCR_PSM = 6` — Page Segmentation Mode
**Parâmetro que mais mudou o resultado.** Diz como o texto está disposto na página:
- `3` página automática (default) — tenta achar colunas/blocos sozinho. **Problema:** quebrava as colunas do recibo errado, perdia totais e a data.
- `4` colunas de tamanho variável
- `6` **bloco único uniforme de texto** ← recibo é isso. Lê linha por linha em ordem. **Usado.**
- `11` / `12` texto esparso (palavras soltas espalhadas)

Recibo = um bloco → `6` venceu.

### `OCR_PRESERVE_SPACES = True`
Adiciona `-c preserve_interword_spaces=1`. Mantém os espaços entre colunas (QTDE / VL UNIT / VL TOTAL) — o Tesseract normalmente colapsa espaço múltiplo. Preservar ajuda o LLM a separar os campos.

### `OCR_CONFIG`
Junta OEM + PSM (+ preserve spaces) na string que o Tesseract espera: `--oem 1 --psm 6 -c preserve_interword_spaces=1`. Passada em `pytesseract.image_to_string(..., config=OCR_CONFIG)`.

---

## Imagem — `modules/process_imagem.py`

Pipeline: `imread → gray → GaussianBlur → Otsu → crop (maior contorno) → resize → adaptiveThreshold`.

### `GAUSSIAN_KERNEL = (5, 5)`
Tamanho do desfoque antes de detectar o recibo. Borra para remover ruído e achar a borda do papel limpa.
- Maior (`(9, 9)`) = mais suave, mas borra bordas
- **Sempre ímpar**

### `RESIZE_FACTOR = 2`
Amplia a imagem 2×. Tesseract gosta de texto grande (~30px de altura de letra). Letra pequena → erra.
- Ampliar = lê melhor, mas mais lento
- Faixa boa: 2–3

### `INTERPOLATION = cv2.INTER_CUBIC`
Como inventa os pixels ao ampliar:
- `INTER_CUBIC` / `INTER_LANCZOS4` — melhores para **ampliar** (nítido)
- `INTER_AREA` — melhor para **reduzir**
- `INTER_NEAREST` — rápido, feio (serrilhado)

### `ADAPTIVE_BLOCK_SIZE = 31`
Adaptive threshold decide preto/branco por **região local** — não a imagem toda. Por isso funciona com sombra/iluminação desigual. Block = tamanho da janela onde calcula o limiar.
- **Ímpar**
- Pequeno (`11`) = quebra letras
- Grande (`51`) = perde detalhe local
- `31` bom para texto ampliado 2×

### `ADAPTIVE_C = 10`
Constante subtraída da média local. Baixado de 15 → 10: o 15 comia o texto fino térmico.
- Maior (`25`) = mais pixel vira branco → limpa o fundo, mas pode comer texto fino
- Menor (`5`) = mantém mais preto → texto grosso, mas mais ruído de fundo

---

## Resultado medido (NF01)

Com `PSM 6` + crop + adaptive threshold:
- Empresa e data passaram a ser lidas (antes vazias)
- Todos os 8 itens lidos com produto / qtd / valor unitário / valor total
- Total geral `200,53` confere

Erros restantes (nomes tortos, algum valor errado) vêm do ruído de OCR / interpretação do LLM, não da configuração da imagem.
