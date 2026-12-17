---
titulo: Visão geral do projeto
descricao: Problema, origem, justificativas, solução proposta e escopo do app que transforma a foto da nota fiscal de supermercado em histórico de gastos.
tags: [visao-geral, problema, justificativa, proposta, escopo, negocio]
atualizado: 2026-12-14
fontes:
  - GUIA_EXECUCAO.md
  - mobile/README.md
---

# Visão geral do projeto

Projeto Aplicado da XP Educação. É um aplicativo que lê a foto da nota fiscal (cupom fiscal) de supermercado, identifica os produtos e preços, deixa o usuário revisar os dados e guarda a compra num banco de dados. Com o histórico salvo, o app mostra indicadores de gastos e de variação de preços.

## O projeto em poucas palavras

- **Para quem:** consumidores brasileiros que fazem compras de supermercado com frequência e não têm tempo de registrar gastos à mão.
- **O que faz:** foto da nota → leitura automática (OCR + LLM) → revisão pelo usuário → gravação → painel de gastos.
- **Diferencial:** o usuário não digita a compra. Ele só confere o que o app leu.
- **Como roda hoje:** API Python (FastAPI), OCR (RapidOCR), modelo de linguagem local (Ollama com `qwen2.5:3b`) e PostgreSQL em Docker na máquina do usuário. O app React Native (Expo) roda no celular, na mesma rede.

## O problema: controlar os gastos de supermercado

Controlar gastos é difícil para a maioria dos brasileiros: 67% dizem ter dificuldade para gerir as despesas do mês (Datafolha). Pesam a falta de educação financeira, a falta de tempo, o consumismo e a pouca consciência sobre a importância do controle.

O supermercado é um dos maiores pesos do orçamento, cerca de 31% em média (Serasa). Mesmo assim, o planejamento ainda é manual: 53% definem antes o que vão comprar (ABAD/NielsenIQ), em geral numa lista de papel ou num app de anotações.

Três fatores impedem ver para onde vai o dinheiro do supermercado:

- **Preços mudam o tempo todo**, e o consumidor não percebe a variação. Muitos seguem comprando as mesmas marcas.
- **A nota fiscal vai para o lixo** logo depois da compra, e com ela o registro do preço pago.
- **Anotar à mão cansa.** Caderno e planilha exigem tempo e disciplina. 48% não controlam o orçamento (CNDL/SPC Brasil): 25% confiam na memória, 20% não registram nada e 2% deixam isso com outra pessoa.

A tecnologia ainda não resolveu: 81% usam app de banco, mas menos de 20% usam app de gestão financeira, e 38% não controlam as finanças por falta de disciplina e de tempo (pesquisa "Do PIX ao planejamento financeiro"). Resultado: a pessoa sente que gasta demais, mas não sabe em quais produtos, porque não tem histórico organizado nem como comparar preços ao longo do tempo.

## A proposta do Projeto Aplicado

Este Projeto Aplicado define a arquitetura de um app que transforma a foto da nota fiscal em dados: identifica produtos e preços, guarda tudo de forma estruturada e gera indicadores de consumo, evolução dos gastos e variação de preços.

## Origem do projeto

A ideia surgiu da observação de familiares, colegas de trabalho e estudantes universitários. Mesmo quem usava planilhas, cadernos ou apps de finanças conhecidos tinha dificuldade em manter o registro das compras de supermercado, porque preencher cada item à mão toma muito tempo. O registro começava e logo era abandonado.

## Justificativas

As dores que o app de notas fiscais resolve:

1. Brasileiros compram em supermercado com frequência, mas não têm tempo de revisar as notas fiscais.
2. Não conseguem identificar quais produtos consomem a maior fatia do orçamento de compras.
3. Não têm forma prática de consultar o histórico de compras ao longo do tempo.
4. Sem esse histórico, ficam sem referência de preços e sem entender o próprio padrão de consumo.

## Solução proposta

A solução simplifica a gestão dos gastos com supermercado. O fluxo do usuário no app:

1. Tira a foto do cupom fiscal (ou escolhe da galeria) e recorta só a nota.
2. O app envia a foto para a API, que reconhece estabelecimento, data, produtos, quantidades, preços, desconto e valor pago.
3. O usuário revisa os dados ao lado da foto original e corrige o que foi lido errado.
4. Ao confirmar, a compra é gravada. Produtos com nomes escritos de formas diferentes ("BISC. CHOC" e "BISCOITO CHOCOLATE") viram o mesmo produto.
5. Com o tempo, o painel **Gastos** mostra totais por período, comparação com o período anterior, previsão do mês, produtos com mais gasto e preços que mudaram.

A revisão é obrigatória: nada extraído da foto é gravado sem a confirmação do usuário.

## Insights oferecidos e status atual

A proposta prevê quatro insights. A tabela mostra o que já existe no código em dezembro de 2026.

| Insight proposto | Status | Onde aparece |
|---|---|---|
| Histórico de compras | Parcial | Gasto por mês no app; histórico de preços por produto na API (`GET /produtos/{id}`). Não há tela que liste as notas salvas. |
| Total gasto por período | Implementado | Aba Gastos (Este mês, 3 meses, 12 meses) e `GET /dashboard/resumo`. |
| Flutuação de preços entre produtos e ao longo do tempo | Implementado | Lista "Preços que mudaram" no app e `GET /dashboard/produtos/variacao-preco`; último preço por estabelecimento em `GET /produtos/{id}`. |
| Controle do orçamento de supermercado | Planejado | Hoje existe só a previsão de gasto do mês (projeção). Não há meta de orçamento nem alerta. |

Detalhes do que falta estão em [14-limitacoes-roadmap.md](14-limitacoes-roadmap.md).

## Público-alvo

O público do app de notas fiscais são consumidores brasileiros que:

- fazem compras de supermercado com frequência (famílias, estudantes, trabalhadores);
- sentem que gastam demais, mas não sabem em quê;
- já tentaram planilha, caderno ou app de finanças e desistiram por causa da digitação.

## Escopo atual

- Cupons fiscais em português de supermercados. O prompt do LLM também aceita padarias, farmácias e outros comércios, e layouts de sistemas diferentes (NFC-e, SAT, ECF).
- Foto pela câmera ou da galeria, em JPEG ou PNG.
- Execução local: API, OCR, LLM e banco em Docker na máquina do usuário; app no celular pelo Expo Go, na mesma rede Wi-Fi, ou no navegador (Expo web).
- Um único usuário: não há login, e o painel soma todas as notas do banco.

## Fora do escopo (por enquanto)

- Login, vários usuários e hospedagem na nuvem.
- Leitura do QR Code da NFC-e ou consulta à SEFAZ.
- Categorias de produtos, metas de orçamento e exportação de dados.
- Edição ou exclusão de notas já salvas.

## Mapa da documentação

- Requisitos funcionais e não funcionais: [02-requisitos.md](02-requisitos.md)
- Regras de negócio numeradas: [03-regras-de-negocio.md](03-regras-de-negocio.md)
- Arquitetura e decisões: [04-arquitetura.md](04-arquitetura.md)
- Índice completo: [README.md](README.md)
