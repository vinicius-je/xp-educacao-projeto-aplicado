---
titulo: Regras de negócio
descricao: Regras numeradas (RN-xx) de extração, revisão, gravação de notas fiscais, identificação de produtos e cálculo dos indicadores do painel de gastos.
tags: [regras-de-negocio, validacao, nota-fiscal, produto, desconto, dashboard, periodo]
atualizado: 2026-12-14
fontes:
  - src/services/nota_confirmacao_service.py
  - src/services/pipeline_service.py
  - src/services/dashboard_service.py
  - src/repositories/dashboard_repository.py
  - src/api.py
  - src/schemas.py
  - src/utils/datas.py
  - mobile/src/nota/formulario.ts
  - mobile/src/app/revisao.tsx
  - mobile/src/dashboard/periodo.ts
---

# Regras de negócio

Cada regra tem um ID estável (RN-xx). Quando a regra existe na API e no app, as duas camadas são citadas. A API é a fonte da verdade: o app valida antes para dar retorno rápido ao usuário, mas a API valida de novo na gravação.

## Nota fiscal: campos obrigatórios e formatos

- **RN-01 Ao menos um item.** Uma nota fiscal só é gravada com pelo menos um item. API: 422 "A nota precisa ter ao menos um item.". App: "Adicione ao menos um item".
- **RN-02 Data da compra obrigatória.** A API aceita DD/MM/AAAA (separador `/`, `.` ou `-`, com ou sem hora), ano com 2 dígitos (vira 20xx) e AAAA-MM-DD. Datas inexistentes, como 31/02, são rejeitadas. O app exige DD/MM/AAAA e insere as barras enquanto o usuário digita. Erros da API: "Nota sem data de compra." e "Formato de data invalido (esperado DD/MM/YYYY)".
- **RN-03 Estabelecimento opcional.** O nome do estabelecimento (`empresa`) tem os espaços das pontas removidos, vira nulo se ficar vazio e é cortado em 255 caracteres.
- **RN-04 Foto vinculada opcional.** O `imagem_id` enviado na confirmação precisa seguir o formato `^[0-9a-f]{32}\.(jpg|png)$` (32 caracteres hexadecimais e extensão). Fora do formato, a API responde 422.

## Nota fiscal: valor pago e desconto

- **RN-05 Desconto é da nota inteira.** O desconto pertence à nota, não a cada item. É sempre gravado como número positivo (o sinal é removido, porque o LLM pode copiar "DESCONTO R$ -1,10"). Sem desconto informado, vale 0.
- **RN-06 Desconto limitado.** O desconto não pode ser maior que a soma dos valores dos itens. API: 422 "Desconto maior que a soma dos itens.".
- **RN-07 Valor pago.** O `valor_total` da nota é o valor pago, já com desconto (linhas "Valor a Pagar", "Líquido" do cupom). Se vier vazio, a API calcula: soma dos valores dos itens − desconto, arredondado ao centavo. O valor pago não pode ser negativo.

## Itens da nota

- **RN-08 Produto obrigatório.** Todo item precisa de nome de produto não vazio, que depois de normalizado ainda tenha letra ou número (um nome só com pontuação, como "...", é rejeitado). O nome é cortado em 255 caracteres.
- **RN-09 Quantidade.** Obrigatória e maior que zero. Gravada com 3 casas decimais para itens vendidos por peso (ex.: 0,176 KG).
- **RN-10 Preço unitário.** Obrigatório e maior ou igual a zero (itens gratuitos são aceitos).
- **RN-11 Valor total do item.** Opcional e maior ou igual a zero. Prevalece o valor impresso no cupom: a API não recalcula. Se vier vazio, a API grava quantidade × preço unitário, arredondado ao centavo (`ROUND_HALF_UP`).
- **RN-12 Unidade.** Opcional, gravada em maiúsculas e cortada em 5 caracteres. Na extração, o LLM só pode devolver `UN` ou `KG`. Item adicionado à mão no app começa com quantidade 1 e unidade `UN`.

## Gravação da nota

- **RN-13 Validar tudo antes de gravar.** A API valida todos os itens e os totais antes de criar qualquer produto. Um item inválido no fim da lista não deixa produtos órfãos no banco.
- **RN-14 Transação única.** Produtos novos, nota e itens são gravados numa única transação. Qualquer erro desfaz tudo (rollback).
- **RN-15 Revisão humana obrigatória.** `POST /notas` só extrai e devolve os dados; nada vai para o banco. A gravação acontece apenas em `POST /notas/confirmar`, depois da revisão do usuário.

## Produtos

- **RN-16 Identidade pelo nome normalizado.** Um produto é identificado pelo nome normalizado, que é único no banco. Grafias que normalizam igual ("BISC. CHOC" e "Biscoito Chocolate") são o mesmo produto. Algoritmo em [06-normalizacao-produtos.md](06-normalizacao-produtos.md).
- **RN-17 Nome de exibição.** O nome exibido do produto é o primeiro nome original visto para ele, e não muda em compras seguintes.
- **RN-18 Nome original por item.** Cada item guarda o nome do produto como veio na nota, já revisado pelo usuário (`produto_nome_original`).
- **RN-19 Sem unificação aproximada.** A normalização é determinística, sem IA nem comparação aproximada. Nomes que continuam diferentes após a normalização são produtos diferentes; mesclar produtos é decisão manual.

## Extração da foto

- **RN-20 Tipos e tamanhos aceitos.** Só `image/jpeg` e `image/png` (senão 415). Arquivo vazio: 422. Acima de `MAX_UPLOAD_MB` (padrão 10 MB): 413. Acima de `MAX_IMAGE_PIXELS` (padrão 40 milhões de pixels): 422.
- **RN-21 Data extraída.** Vale a data devolvida pelo LLM. Se ela faltar ou for inválida, a API usa a primeira data válida encontrada no texto do OCR. Se não houver nenhuma, a data volta nula e o usuário preenche na revisão.
- **RN-22 Estabelecimento extraído.** Fica só a primeira linha do que o LLM devolveu (modelos pequenos às vezes copiam o cabeçalho inteiro).
- **RN-23 O que não vira item.** Linhas de desconto, subtotal, total, troco, forma de pagamento, CNPJ, endereço, tributos e dados fiscais nunca viram item (regras do prompt).
- **RN-24 Foto só após sucesso.** A foto original só é gravada quando a extração termina sem erro.

## Revisão no app

- **RN-25 Divergência do total avisa, não bloqueia.** Se o valor pago difere de (soma dos itens − desconto) em mais de R$ 0,01, a revisão mostra um aviso com a diferença. O usuário pode salvar mesmo assim.
- **RN-26 Divergência do item avisa, não bloqueia.** Se o valor total do item difere de quantidade × preço unitário em mais de R$ 0,01, o item recebe o selo "Conferir valores". Ajuda a achar dígitos lidos errado.
- **RN-27 Soma dos itens.** Usa o valor total de cada item; sem ele, quantidade × preço unitário.
- **RN-28 Campo ausente.** Campo que veio vazio da foto e continua vazio é marcado "Não encontrado na foto". Campos sinalizados: estabelecimento, data e valor pago da nota; produto, quantidade e preço unitário de cada item.
- **RN-29 Campo editado.** Campo diferente do valor extraído é marcado "Editado".
- **RN-30 Situação do item.** Ordem de urgência do selo: erro de validação ("Corrigir") > campo ausente ("Conferir") > conta que não fecha ("Conferir valores") > item adicionado ("Adicionado") > item editado ("Editado") > sem selo. Itens com campo ausente ou conta que não fecha já abrem expandidos.
- **RN-31 Validação do formulário.** Produto obrigatório; quantidade obrigatória e maior que zero; preço unitário obrigatório e não negativo; valor total do item, desconto e valor pago opcionais e não negativos; unidade com até 5 caracteres; data DD/MM/AAAA existente no calendário.
- **RN-32 Descartar exige confirmação.** Sair da revisão sem salvar pede confirmação, porque os dados extraídos só existem em memória. Escolher nova foto descarta a nota extraída anterior.
- **RN-33 Desfazer remoção.** Remover item mostra uma notificação com **Desfazer**, que devolve o item à mesma posição.

## Painel de gastos: períodos

- **RN-34 Períodos inclusivos.** Nas consultas do painel, a data inicial e a final entram no período.
- **RN-35 Período padrão.** Sem datas: do dia 1 do mês corrente até hoje. Só com data final: do dia 1 do mês da data final até ela.
- **RN-36 Limites do período.** Data inicial menor ou igual à final; no máximo 731 dias (dois anos); o mês da evolução diária não pode estar no futuro. Violação: 422 com a explicação.
- **RN-37 Período anterior para comparação.** Se o período começa no dia 1 e termina no mesmo mês, compara com os mesmos dias do mês anterior (1 a 3/11 com 1 a 3/10; o mês inteiro com o mês anterior inteiro; o dia final é limitado ao último dia do mês anterior). Nos demais casos, compara com o mesmo número de dias imediatamente antes.
- **RN-38 Filtros do app.** Este mês, 3 meses e 12 meses vão sempre do dia 1 do mês inicial até hoje, pela data local do aparelho. Ex.: "3 meses" em novembro = 1º de setembro até hoje.

## Painel de gastos: indicadores

Fórmulas com exemplos numéricos em [09-dashboard-indicadores.md](09-dashboard-indicadores.md).

- **RN-39 Total gasto.** Soma do valor pago (já com desconto) das notas do período.
- **RN-40 Ticket médio.** Total gasto ÷ número de notas, com 2 casas. Sem notas, 0.
- **RN-41 Variação percentual.** (valor atual ÷ valor anterior − 1) × 100, com 1 casa. Nula quando o valor anterior é zero ("Sem comparação" no app).
- **RN-42 Previsão do mês.** Gasto até hoje ÷ dia de hoje × dias do mês. Só calculada quando o período começa no dia 1 do mês corrente e vai até hoje ou depois.
- **RN-43 Valor bruto e economia.** Valor bruto = valor pago + desconto. Percentual de desconto = desconto ÷ valor bruto × 100.
- **RN-44 Variação de preço.** Calculada por par produto + unidade (preço por KG não se compara com preço por UN). Compara o preço unitário da primeira e da última compra do período. Exige compras em datas diferentes e preço inicial maior que zero. Ordem: maior alta relativa primeiro.
- **RN-45 Ranking de produtos.** Por gasto (soma do valor total dos itens) ou por frequência (número de notas em que o produto aparece). Empate: o outro critério e depois o nome. Limite de 1 a 50 (padrão 10; o app usa 5).
- **RN-46 Preço por estabelecimento.** Último preço pago em cada estabelecimento, agrupando o nome sem diferenciar maiúsculas. Notas sem estabelecimento ficam de fora. Ordem: do mais barato ao mais caro.
- **RN-47 Séries completas.** Meses e dias sem compra aparecem com zero; os sete dias da semana sempre aparecem.
- **RN-48 Sem separação por usuário.** O painel soma todas as notas do banco, porque não há usuários na versão atual.
