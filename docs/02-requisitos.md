---
titulo: Requisitos funcionais e não funcionais
descricao: Lista numerada (RF e RNF) do que o app de notas fiscais faz e das qualidades que precisa ter, com a tela ou o endpoint que atende cada requisito.
tags: [requisitos, funcionalidades, qualidade, rf, rnf]
atualizado: 2026-12-14
fontes:
  - src/api.py
  - src/api_dashboard.py
  - mobile/src/app/(tabs)/index.tsx
  - mobile/src/app/processando.tsx
  - mobile/src/app/revisao.tsx
  - mobile/src/app/(tabs)/gastos.tsx
  - mobile/README.md
---

# Requisitos funcionais e não funcionais

Os requisitos abaixo descrevem o app de notas fiscais como está implementado. Cada um tem um ID estável (RF-xx para funcional, RNF-xx para não funcional) e indica onde é atendido. Requisitos ainda não implementados estão em [14-limitacoes-roadmap.md](14-limitacoes-roadmap.md).

## Requisitos funcionais: captura da foto

- **RF-01 Capturar a foto do cupom.** O usuário tira a foto pela câmera (o app pede permissão; sem permissão, oferece abrir as configurações do aparelho) ou escolhe uma imagem da galeria. Tela **Nova nota**.
- **RF-02 Recortar e conferir a foto.** O seletor de imagem abre o editor de recorte, porque recortar só o cupom melhora o OCR. A tela mostra a prévia, com as opções **Processar nota** e **Trocar foto**.
- **RF-03 Preparar a imagem no aparelho.** Antes do envio, o app reduz a foto para no máximo 2000 px no maior lado e converte para JPEG com qualidade 0,8. Fotos HEIC (iPhone) viram JPEG.

## Requisitos funcionais: extração dos dados

- **RF-04 Extrair os dados da nota.** A API recebe a foto e devolve estabelecimento, data, itens (produto, quantidade, unidade, preço unitário, valor total), valor pago e desconto. Endpoint `POST /notas`.
- **RF-05 Acompanhar e cancelar a extração.** A tela **Processando** mostra uma animação de leitura e mensagens que se alternam a cada 2,5 s ("Lendo a nota…", "Reconhecendo produtos…", "Organizando os dados…"). O botão **Cancelar** (ou o voltar do Android) aborta a requisição.
- **RF-06 Tratar falhas da extração.** Em erro, a tela mostra a mensagem em português e oferece **Tentar novamente** ou **Escolher outra foto**.
- **RF-07 Guardar a foto original.** Depois de uma extração bem-sucedida, a API grava a foto com um identificador (`imagem_id`) que acompanha a nota até a gravação.

## Requisitos funcionais: revisão e gravação

- **RF-08 Revisar os dados extraídos.** A tela **Revise os dados** mostra a foto original (ampliável com zoom) e os campos agrupados em Compra (estabelecimento, data), Itens e Valores (soma dos itens, desconto, valor pago).
- **RF-09 Editar, adicionar e remover itens.** Cada item abre num painel recolhível para edição. O usuário pode adicionar item e remover item, com opção **Desfazer** na notificação.
- **RF-10 Destacar o que conferir.** A revisão marca campos não encontrados na foto, campos editados pelo usuário e contas que não fecham (valor pago × soma dos itens, quantidade × preço × total do item).
- **RF-11 Confirmar e salvar.** **Confirmar e salvar** grava a nota (`POST /notas/confirmar`), mostra "Nota salva" com o valor da compra e volta para a tela **Nova nota**.
- **RF-12 Proteger dados não salvos.** Sair da revisão sem salvar pede confirmação ("Descartar nota?").
- **RF-13 Unificar produtos.** Na gravação, nomes de produto que ficam iguais após a normalização viram o mesmo produto. Ver [06-normalizacao-produtos.md](06-normalizacao-produtos.md).

## Requisitos funcionais: painel de gastos

- **RF-14 Escolher o período.** A aba **Gastos** tem os filtros Este mês, 3 meses e 12 meses.
- **RF-15 Ver indicadores do período.** Total gasto (com variação contra o período anterior e previsão do mês), número de notas, ticket médio e descontos (com percentual sobre o valor bruto).
- **RF-16 Ver a evolução dos gastos.** Gráfico de gasto por mês (no mínimo 6 meses) e, em "Ver detalhes", o gasto acumulado dia a dia no mês corrente comparado ao mês anterior.
- **RF-17 Ver produtos e preços.** Em "Ver detalhes": os 5 produtos com mais gasto no período e até 5 produtos cujo preço mudou entre a primeira e a última compra do período.
- **RF-18 Atualizar o painel.** O painel recarrega ao voltar para a aba (uma nota recém-salva já aparece) e ao puxar a tela para baixo.
- **RF-19 Ver gráficos como texto.** Todo gráfico tem um botão **Tabela** com os mesmos dados em linhas.

## Requisitos funcionais disponíveis só na API

Estes recursos existem na API, mas ainda não têm tela no app:

- **RF-20 Detalhe de produto.** Histórico de preços pagos, último preço por estabelecimento e consumo mensal. `GET /produtos/{id}`.
- **RF-21 Gastos por dia da semana.** `GET /dashboard/evolucao/dia-semana`.
- **RF-22 Economia com descontos.** Descontos por mês e percentual sobre o valor bruto. `GET /dashboard/economia`.
- **RF-23 Ranking por frequência.** Produtos que mais aparecem nas notas (`ordem=frequencia` em `GET /dashboard/produtos`).

## Requisitos não funcionais: privacidade e segurança

- **RNF-01 Processamento local.** OCR e LLM rodam na máquina do usuário (RapidOCR no processo da API, Ollama em container). Fotos e textos das notas não vão para serviços externos.
- **RNF-02 Dados sensíveis fora do repositório.** Notas reais, arquivos `.env` e fotos enviadas não são versionados nem entram na imagem Docker.
- **RNF-03 Exposição mínima de rede.** A API escuta só em `127.0.0.1` por padrão; CORS aceita só origens listadas, nunca `*`. Detalhes em [13-seguranca-privacidade.md](13-seguranca-privacidade.md).

## Requisitos não funcionais: desempenho e limites

- **RNF-04 Tempo de extração.** OCR leva cerca de 1,5 s em CPU (i7-12650H) no cupom de exemplo. O LLM leva segundos na GPU e pode levar minutos em CPU. A primeira requisição após 5 minutos parado leva cerca de 10 s a mais (carga do modelo).
- **RNF-05 Timeouts.** App: 120 s para extração e 30 s para as demais chamadas. API: 180 s para a chamada ao LLM (`LLM_TIMEOUT`).
- **RNF-06 Limites de entrada.** Só JPEG ou PNG, até 10 MB (`MAX_UPLOAD_MB`) e até 40 milhões de pixels (`MAX_IMAGE_PIXELS`).
- **RNF-07 Concorrência.** OCR e LLM rodam fora do event loop (threadpool). O motor de OCR é carregado uma vez e usado com trava (lock).
- **RNF-08 Funcionamento sem internet no container.** Os modelos do RapidOCR são baixados durante o build da imagem Docker.

## Requisitos não funcionais: dados e precisão

- **RNF-09 Precisão monetária.** Valores em `Decimal` no backend e `DECIMAL(10,2)` no banco, com arredondamento `ROUND_HALF_UP`. Quantidade com 3 casas decimais (itens vendidos por KG).
- **RNF-10 Consistência da gravação.** Nota, itens e produtos são gravados numa única transação; qualquer erro desfaz tudo.

## Requisitos não funcionais: usabilidade e acessibilidade

- **RNF-11 Idioma e formatos.** Interface e mensagens de erro em português; números no formato brasileiro (`5,98`, `R$ 1.234,56`); datas DD/MM/AAAA.
- **RNF-12 Contraste.** Texto com contraste de 4,5:1 ou mais; ícones, contornos de campo e séries de gráfico com 3:1 ou mais.
- **RNF-13 Toque e leitura de tela.** Área de toque de 48 pt; rótulos e papéis acessíveis em botões, itens e indicadores; gráficos com resumo em texto para leitor de tela.
- **RNF-14 Não depender só de cor.** Variação de gasto sempre com seta e sinal (`+25,0%`); selos sempre com texto.
- **RNF-15 Movimento reduzido.** O carregamento com shimmer fica parado quando "reduzir movimento" está ativo.

## Requisitos não funcionais: plataforma e manutenção

- **RNF-16 Portabilidade.** Toda a stack sobe com Docker Compose; GPU NVIDIA opcional por arquivo de override.
- **RNF-17 App sem build nativo.** O app usa só bibliotecas incluídas no Expo Go (Android) e também roda no navegador (Expo web).
- **RNF-18 Manutenibilidade.** Backend em camadas com portas (`Protocol`); tipos do app gerados do OpenAPI da API; testes automatizados no backend e no app. Ver [04-arquitetura.md](04-arquitetura.md) e [12-testes-qualidade.md](12-testes-qualidade.md).
