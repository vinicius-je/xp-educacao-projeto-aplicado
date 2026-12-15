---
titulo: Glossário e perguntas frequentes
descricao: Definição dos termos usados no projeto de notas fiscais e respostas curtas às dúvidas mais comuns sobre uso, regras e funcionamento.
tags: [glossario, faq, termos, definicoes, duvidas]
atualizado: 2026-12-14
fontes:
  - docs/
---

# Glossário e perguntas frequentes

## Glossário: termos do domínio

- **Nota fiscal / cupom fiscal:** comprovante impresso da compra no supermercado. No projeto, cada nota confirmada vira uma linha em `nota_fiscal`.
- **NFC-e:** Nota Fiscal de Consumidor Eletrônica, o cupom fiscal eletrônico atual, com QR Code e chave de acesso.
- **SAT e ECF:** sistemas anteriores ou estaduais de emissão de cupom (SAT em São Paulo; ECF é a impressora fiscal antiga). Têm layouts diferentes da NFC-e.
- **Estabelecimento (empresa):** nome da loja no topo do cupom; o app prefere o nome fantasia.
- **Item:** uma linha de produto no cupom, com quantidade, unidade, preço unitário e valor total.
- **Produto:** o que foi comprado, identificado pelo nome normalizado. Um produto aparece em vários itens de notas diferentes.
- **Nome original:** nome do produto como veio na nota, já revisado pelo usuário. Guardado em cada item.
- **Nome normalizado:** forma canônica do nome (minúsculas, sem acentos, sem pontuação, abreviações expandidas) que identifica o produto.
- **Nome de exibição:** nome mostrado para o produto; é o primeiro nome original visto.
- **Unidade:** como o item é vendido, normalmente `UN` (unidade) ou `KG` (peso).
- **Valor pago (`valor_total` da nota):** valor final da compra, já com desconto.
- **Desconto:** desconto total da compra, sempre positivo, da nota inteira.
- **Valor bruto:** valor pago + desconto; o valor da compra antes do desconto.
- **Soma dos itens:** soma dos valores totais dos itens; deve ser igual a valor pago + desconto.

## Glossário: termos do painel

- **Total gasto:** soma dos valores pagos no período.
- **Ticket médio:** total gasto ÷ número de notas.
- **Período anterior:** período equivalente usado para comparação (mesmos dias do mês anterior ou o mesmo número de dias antes).
- **Variação:** diferença percentual em relação ao período anterior; "alta" quando gastou mais, "queda" quando gastou menos.
- **Previsão do mês (projeção):** gasto até hoje estendido ao mês inteiro no mesmo ritmo.
- **Variação de preço:** diferença entre o primeiro e o último preço unitário de um produto no período, na mesma unidade.
- **Ranking:** lista de produtos ordenada por gasto ou por frequência (número de notas).

## Glossário: termos técnicos

- **OCR (reconhecimento óptico de caracteres):** técnica que lê o texto da foto. O projeto usa RapidOCR.
- **RapidOCR / PP-OCRv6:** biblioteca de OCR que roda modelos do PaddleOCR em ONNX; PP-OCRv6 small é o modelo padrão usado.
- **CER (taxa de erro por caractere):** proporção de caracteres errados na leitura em relação à transcrição correta. Menor é melhor.
- **LLM (modelo de linguagem):** modelo que interpreta o texto do OCR e devolve a nota em JSON. O projeto usa `qwen2.5:3b`.
- **Ollama:** servidor que roda o LLM localmente.
- **JSON schema / saída estruturada:** estrutura enviada ao Ollama que obriga o modelo a devolver exatamente os campos esperados.
- **Prompt:** instruções dadas ao LLM sobre como ler o cupom.
- **Pipeline de extração:** sequência imagem → OCR → LLM → pós-processamento.
- **Revisão:** etapa em que o usuário confere e corrige os dados antes de gravar.
- **`imagem_id`:** nome do arquivo da foto original guardada pela API.
- **Expo Go:** app que roda projetos Expo no celular sem build nativo.
- **Development build:** versão do app com módulos nativos próprios, necessária para scanner de documento ou leitura de QR Code.
- **Porta (Protocol):** interface que separa as regras de negócio do banco ou do armazenamento, permitindo trocar a implementação.

## FAQ: uso do app

**Preciso digitar os produtos da nota?**
Não. O app lê a foto e preenche tudo. O usuário só confere e corrige o que estiver errado antes de salvar.

**Como tirar uma boa foto do cupom?**
Fotografe o cupom inteiro, bem iluminado, sem dobras e sobre um fundo escuro, e recorte só a nota no editor do app. Imagem boa é o fator que mais melhora a leitura.

**O que significa "Não encontrado na foto"?**
O campo não foi reconhecido na foto e continua vazio. Preencha se souber; produto, quantidade e preço unitário são obrigatórios para salvar.

**Por que o app avisa que o valor pago não bate com os itens?**
Porque o valor pago difere da soma dos itens menos o desconto em mais de R$ 0,01. Pode ser um número lido errado. O aviso não impede salvar.

**Removi um item sem querer. Consigo voltar?**
Sim. Toque em **Desfazer** na notificação "Item removido".

**Posso editar ou apagar uma nota já salva?**
Ainda não. Essa funcionalidade está no roadmap.

**Por que "Este mês" no painel mostra 6 meses no gráfico?**
O gráfico de gasto por mês mostra no mínimo 6 meses para dar contexto, mesmo com o filtro "Este mês". Os indicadores usam só o período escolhido.

**O que é a "Previsão para o mês"?**
É quanto você vai gastar no mês se continuar no ritmo atual: gasto até hoje ÷ dia de hoje × dias do mês.

## FAQ: regras e funcionamento

**Como o app sabe que "BISC. CHOC" e "Biscoito Chocolate" são o mesmo produto?**
Os dois viram `biscoito chocolate` na normalização: minúsculas, sem acentos e pontuação, e abreviações conhecidas expandidas. Mesmo nome normalizado = mesmo produto.

**Por que "Leite integral" e "Leite desnatado" não são unificados?**
Porque a normalização preserva palavras que diferenciam produtos (`integral`, `zero`, `light`, `diet`) e também tamanhos e unidades (`1l`, `350ml`).

**O desconto é aplicado a cada item?**
Não. O desconto é da nota inteira. O preço de cada item fica como impresso no cupom.

**Por que a variação de preço separa KG e UN?**
Porque preço por quilo e preço por unidade não são comparáveis. Cada par produto + unidade é analisado separadamente.

**A foto ou os dados da nota vão para a internet?**
Não. OCR e LLM rodam na máquina do usuário. Ver [13-seguranca-privacidade.md](13-seguranca-privacidade.md).

**Quanto tempo leva para ler uma nota?**
Com GPU, alguns segundos. Só com CPU, o LLM pode levar minutos. O app espera até 120 s.

**O que acontece se o Ollama estiver desligado?**
A API responde 503, e o app mostra "O serviço de leitura está indisponível. Tente novamente em instantes."

**Por que não ler o QR Code da NFC-e em vez da foto?**
Ler o QR Code exige uma development build do app (fora do Expo Go) e integração com a consulta da SEFAZ. Está no roadmap.

**Vários usuários podem usar o mesmo servidor?**
Ainda não. Não há login; o painel soma todas as notas do banco.
