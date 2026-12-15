---
titulo: Índice da documentação
descricao: Lista e ordem de leitura dos documentos do projeto de notas fiscais de supermercado, com uma frase sobre cada um.
tags: [indice, documentacao, navegacao]
atualizado: 2026-12-14
fontes:
  - docs/
---

# Documentação do projeto de notas fiscais

Documentação do Projeto Aplicado (XP Educação): um app que lê a foto da nota fiscal de supermercado, extrai produtos e preços, deixa o usuário revisar e monta um histórico de gastos com indicadores. Cada arquivo trata de um tema e pode ser lido sozinho.

## Documentos

| Arquivo | Do que trata |
|---|---|
| [01-visao-geral.md](01-visao-geral.md) | Problema, origem, justificativas, solução proposta, status dos insights e escopo |
| [02-requisitos.md](02-requisitos.md) | Requisitos funcionais (RF) e não funcionais (RNF) |
| [03-regras-de-negocio.md](03-regras-de-negocio.md) | Regras numeradas (RN) de extração, revisão, gravação, produtos e painel |
| [04-arquitetura.md](04-arquitetura.md) | Componentes, serviços Docker, camadas, tecnologias, decisões (ADR) e evolução |
| [05-pipeline-extracao.md](05-pipeline-extracao.md) | Da foto ao JSON: imagem, OCR, LLM, prompt, pós-processamento e benchmark |
| [06-normalizacao-produtos.md](06-normalizacao-produtos.md) | Como grafias diferentes viram o mesmo produto; dicionário de abreviações |
| [07-modelo-de-dados.md](07-modelo-de-dados.md) | Tabelas, colunas, índices, relacionamentos e consultas comuns |
| [08-api-referencia.md](08-api-referencia.md) | Endpoints com parâmetros, exemplos e erros |
| [09-dashboard-indicadores.md](09-dashboard-indicadores.md) | Fórmulas e exemplos de cada indicador do painel de gastos |
| [10-app-mobile.md](10-app-mobile.md) | Telas, formulário de revisão, cliente HTTP, design e acessibilidade do app |
| [11-configuracao-execucao.md](11-configuracao-execucao.md) | Variáveis de ambiente, Docker, desenvolvimento local e problemas comuns |
| [12-testes-qualidade.md](12-testes-qualidade.md) | Suítes de teste do backend e do app e como rodá-las |
| [13-seguranca-privacidade.md](13-seguranca-privacidade.md) | Proteções existentes, riscos atuais e pontos de LGPD |
| [14-limitacoes-roadmap.md](14-limitacoes-roadmap.md) | O que falta, limitações conhecidas e próximos passos |
| [15-glossario-faq.md](15-glossario-faq.md) | Termos do projeto e perguntas frequentes |
| [diagram.md](diagram.md) | Diagrama do modelo de dados (versão original) |

## Ordem de leitura sugerida

- **Entender o produto:** 01 → 02 → 03 → 14.
- **Entender a técnica:** 04 → 05 → 06 → 07 → 08 → 09.
- **Rodar e manter:** 11 → 12 → 13.
- **App mobile:** 10, depois 09.

## Convenções destes documentos

- Cada arquivo começa com um cabeçalho YAML (`titulo`, `descricao`, `tags`, `atualizado`, `fontes`). `fontes` lista os arquivos do código que sustentam o texto.
- IDs estáveis para citação: `RF-xx` e `RNF-xx` (requisitos), `RN-xx` (regras de negócio) e `ADR-xx` (decisões de arquitetura).
- Datas da nota em DD/MM/AAAA; datas do painel em AAAA-MM-DD; valores em reais.
- Os termos seguem o [glossário](15-glossario-faq.md): nota fiscal, item, produto, nome normalizado, valor pago, valor bruto.
