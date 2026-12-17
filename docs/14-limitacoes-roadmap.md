---
titulo: Limitações e roadmap
descricao: O que o app de notas fiscais ainda não faz, limitações técnicas conhecidas com seu impacto e próximos passos propostos.
tags: [limitacoes, roadmap, proximos-passos, divida-tecnica, melhorias]
atualizado: 2026-12-14
fontes:
  - src/
  - mobile/src/
  - OCR_PARAMETROS.md
  - GUIA_EXECUCAO.md
---

# Limitações e roadmap

Este documento lista o que falta em relação à proposta do Projeto Aplicado e as limitações técnicas conhecidas em dezembro de 2026. Os próximos passos são propostas, não compromissos.

## Funcionalidades da proposta ainda não entregues

- **Controle de orçamento:** a proposta prevê controlar o orçamento destinado às compras de supermercado. Hoje existe só a previsão de gasto do mês; não há meta mensal, acompanhamento do quanto resta nem alerta ao se aproximar do limite.
- **Histórico de compras navegável:** não há tela que liste as notas salvas nem que mostre uma nota antiga com sua foto. O histórico aparece apenas agregado (gasto por mês, ranking, variação de preço).
- **Detalhe de produto no app:** a API já entrega histórico de preços, último preço por estabelecimento e consumo mensal (`GET /produtos/{id}`), mas o app não tem essa tela.
- **Outros indicadores prontos na API:** economia com descontos (`/dashboard/economia`), gastos por dia da semana (`/dashboard/evolucao/dia-semana`) e ranking por frequência ainda não aparecem no app.

## Limitações de dados e regras

- **Sem edição nem exclusão de nota salva:** um erro percebido depois de salvar não pode ser corrigido pelo app.
- **Sem detecção de nota duplicada:** a mesma nota confirmada duas vezes é gravada duas vezes.
- **Datas futuras aceitas:** a confirmação não recusa data de compra no futuro.
- **`imagem_id` não verificado:** a confirmação confere o formato do identificador, mas não se o arquivo existe.
- **Fotos órfãs:** fotos de notas descartadas na revisão continuam no armazenamento.
- **Sem categorias de produto:** não é possível ver gasto por categoria (limpeza, hortifrúti, bebidas).
- **Normalização sem comparação aproximada:** variações na ordem das palavras ou erros de OCR não corrigidos criam produtos separados; não há tela para mesclar produtos.
- **Fuso horário:** os filtros do app usam a data do aparelho, e a API usa a data do servidor para "hoje". Perto da meia-noite, com fusos diferentes, os períodos podem divergir em um dia.

## Limitações da extração

- **Sem correção de perspectiva e inclinação:** fotos tortas dependem só do recorte e da tolerância de linhas do OCR.
- **Sem detecção de foto borrada:** o usuário só descobre o problema depois da extração.
- **Benchmark limitado:** o CER foi medido numa única imagem limpa, não em fotos de celular. Falta um conjunto de fotos reais com o resultado esperado para medir acurácia por campo.
- **Modelo pequeno:** o `qwen2.5:3b` pode confundir totais e descontos em layouts incomuns; a revisão humana compensa.
- **Unidade restrita na extração:** o LLM só devolve `UN` ou `KG`; outras unidades precisam ser corrigidas na revisão.
- **Sem leitura do QR Code da NFC-e:** o QR Code daria os dados oficiais da nota, mas exige development build no app e integração com a consulta pública da SEFAZ.
- **Extração síncrona:** a requisição fica aberta durante OCR e LLM (até minutos em CPU); não há fila nem progresso real.

## Limitações de plataforma e operação

- **Um usuário, sem autenticação:** impede uso compartilhado ou exposto à internet. Ver [13-seguranca-privacidade.md](13-seguranca-privacidade.md).
- **Execução local:** o usuário precisa de um computador com Docker ligado e na mesma rede do celular.
- **Armazenamento em disco local:** a porta `ImageStoragePort` está pronta, mas não há implementação para MinIO ou R2.
- **Sem ferramenta de migração de banco:** mudanças de esquema exigem recriar o banco ou escrever scripts.
- **App só testado no Android (Expo Go) e no navegador.**

## Próximos passos propostos

Curto prazo (completam a proposta):

1. Orçamento mensal: meta de gasto, progresso no painel usando a projeção existente e alerta ao passar de um percentual.
2. Tela de histórico: lista de notas por data com total e estabelecimento; detalhe com foto e itens.
3. Tela de detalhe de produto usando `GET /produtos/{id}`, aberta a partir das listas do painel.
4. Editar e excluir nota salva, apagando também a foto.

Médio prazo (qualidade dos dados):

5. Conjunto de fotos reais rotuladas e métricas de acurácia por campo.
6. Detecção de foto borrada (variância do Laplaciano) e correção de perspectiva (quatro cantos do papel).
7. Aviso de possível nota duplicada (mesmo estabelecimento, data e valor).
8. Categorias de produto e tela para mesclar produtos.

Longo prazo (produto multiusuário):

9. Autenticação, coluna de usuário em `nota_fiscal`, HTTPS e limite de taxa.
10. Armazenamento de fotos em serviço de objetos e extração assíncrona com fila.
11. Leitura do QR Code da NFC-e com development build.
