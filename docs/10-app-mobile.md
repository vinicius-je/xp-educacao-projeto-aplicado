---
titulo: App mobile
descricao: Telas, fluxo, estado, formulário de revisão, cliente HTTP, preparo da imagem, sistema de design, acessibilidade e decisões do app React Native (Expo) de notas fiscais.
tags: [mobile, react-native, expo, telas, formulario, ux, acessibilidade, design-system]
atualizado: 2026-12-14
fontes:
  - mobile/src/app/
  - mobile/src/api/
  - mobile/src/nota/formulario.ts
  - mobile/src/nota/store.ts
  - mobile/src/dashboard/
  - mobile/src/utils/
  - mobile/src/constants/theme.ts
  - mobile/README.md
---

# App mobile

O app de notas fiscais é um cliente React Native com TypeScript, feito com Expo SDK 58 e Expo Router. Roda no Android pelo Expo Go e também no navegador (Expo web). O código fica em `mobile/`.

## Navegação e telas

O app tem duas abas embaixo, **Nova nota** e **Gastos**. As telas de processamento e revisão abrem por cima das abas.

```
Nova nota  →  Processando  →  Revise os dados  →  Confirmar e salvar  →  volta para Nova nota
 foto          POST /notas     foto + edição       POST /notas/confirmar
```

| Tela | Arquivo | O que faz |
|---|---|---|
| Nova nota | `src/app/(tabs)/index.tsx` | Tira foto ou escolhe da galeria, recorta e mostra a prévia |
| Processando | `src/app/processando.tsx` | Animação de leitura enquanto a API roda OCR e LLM; cancelável |
| Revise os dados | `src/app/revisao.tsx` | Edita estabelecimento, data, itens, desconto e valor pago; salva |
| Gastos | `src/app/(tabs)/gastos.tsx` | Painel com indicadores, gráficos e listas do período |

## Tela Nova nota

- Botões **Tirar foto** (pede permissão da câmera) e **Escolher da galeria**. Sem permissão, mostra aviso e o botão **Abrir configurações**.
- O seletor abre o editor de recorte (`allowsEditing`), porque recortar só o cupom melhora o OCR.
- Sem foto, mostra o estado vazio com a dica: "Fotografe o cupom inteiro, bem iluminado e sem dobras. Depois recorte só a nota."
- Com foto, mostra a prévia e os botões **Processar nota** e **Trocar foto**.

## Preparo da imagem no aparelho

Antes de guardar a foto, o app chama `prepararImagem` (`src/utils/imagem.ts`): reduz para no máximo 2000 px no maior lado (mesmo limite do servidor) e salva em JPEG com qualidade 0,8. O upload fica menor, e formatos como HEIC (iPhone) viram JPEG, aceito pela API.

## Tela Processando

- Envia a foto para `POST /notas` com timeout de 120 s.
- Mostra a foto com animação de leitura e mensagens que se alternam a cada 2,5 s: "Lendo a nota…", "Reconhecendo produtos…", "Organizando os dados…". A API responde de uma vez; as mensagens só indicam que o trabalho continua.
- **Cancelar** ou o voltar do Android aborta a requisição.
- Em erro: título "Não deu para ler a nota", a mensagem traduzida e os botões **Tentar novamente** e **Escolher outra foto**.
- Em sucesso: guarda a nota no estado e substitui a tela pela revisão.

## Tela Revise os dados

- Mostra a foto original no topo, ampliável em tela cheia com zoom (botão **Ver foto** no cabeçalho).
- **Compra:** estabelecimento e data (com máscara DD/MM/AAAA).
- **Itens:** cada item aparece como resumo (produto, quantidade × preço, total, selo) e abre para edição num painel recolhível. Botões **Adicionar item** e remover item.
- **Valores:** soma dos itens (calculada), desconto e valor pago.
- **Confirmar e salvar** no rodapé fixo. Em sucesso: notificação "Nota salva" com o valor da compra e volta para **Nova nota**.
- Se nada foi reconhecido (sem itens, estabelecimento, data e valor pago), avisa e oferece **Escolher outra foto**.
- Se há campos não encontrados, mostra quantos ("3 campos para conferir").
- Ao tentar salvar com erros, abre os itens com erro e mostra quantos campos corrigir. Erros da API aparecem no rodapé e o usuário continua na tela.

## Origem dos campos e situação dos itens

Cada item guarda o que veio da foto em `extraido` (não vai para a API). Comparando o valor atual com o extraído, a revisão classifica cada campo (`origemDoCampo` em `src/nota/formulario.ts`):

- **ausente:** não veio na foto e continua vazio → "Não encontrado na foto. Preencha se souber.";
- **editado:** o usuário mudou o valor → "Editado";
- **extraído:** segue como veio da foto.

A situação do item define o selo, da mais para a menos urgente: erro de validação ("Corrigir") > campo ausente ("Conferir") > total diferente de quantidade × preço ("Conferir valores") > item novo ("Adicionado") > item editado ("Editado") > sem selo. Itens com campo ausente ou conta que não fecha já abrem expandidos.

## Avisos de divergência

- **Total da nota:** se o valor pago difere de (soma dos itens − desconto) em mais de R$ 0,01, a revisão mostra a diferença.
- **Item:** se o valor total difere de quantidade × preço unitário em mais de R$ 0,01, o item recebe "Conferir valores".

Os dois avisos não bloqueiam o envio. O cupom pode ter arredondamentos próprios, e o usuário decide.

## Formulário e validação

- **Bibliotecas:** react-hook-form com schema zod (`notaSchema`, `itemSchema`), validação ao sair do campo.
- **Números como texto:** o usuário digita `5,98`; a conversão para número só acontece no envio (`paraPayload`), com `parseNumeroBR` (`"1.234,56"` → 1234.56; sem vírgula, o ponto é decimal).
- **Regras:** produto obrigatório; quantidade obrigatória e maior que zero; preço unitário obrigatório e não negativo; valor total, desconto e valor pago opcionais e não negativos; unidade com até 5 caracteres; data DD/MM/AAAA existente; ao menos um item.
- **Conversões:** `paraFormulario` formata os números da API em texto brasileiro (dinheiro com 2 casas, quantidade com até 3). `paraPayload` converte de volta, troca texto vazio por `null` e põe a unidade em maiúsculas.

## Remover, desfazer e descartar

- Remover item mostra a notificação "Item removido" com **Desfazer**, que devolve o item à mesma posição.
- Sair da revisão sem salvar pede confirmação ("Descartar nota?"), porque os dados extraídos só existem em memória.

## Estado entre telas

O estado compartilhado fica num store zustand (`src/nota/store.ts`) com a imagem preparada e a nota extraída. Escolher nova foto descarta a nota anterior. Depois de salvar, só a imagem é limpa, para a tela **Nova nota** voltar ao início sem afetar a revisão que está saindo. Telas abertas sem os dados necessários redirecionam para o início.

## Cliente HTTP e mensagens de erro

`src/api/client.ts` faz as requisições com `fetch`:

- **Endereço:** `EXPO_PUBLIC_API_URL` (no celular, o IP do PC na rede; padrão `http://127.0.0.1:8000`).
- **Timeouts:** 120 s para extração e 30 s para o resto.
- **Cancelamento:** um `AbortController` atende o timeout e o cancelamento da tela. Cancelamento pelo app não mostra erro.
- **Upload:** a foto vai como `File` do `expo-file-system`, porque o `fetch` do Expo não aceita `{ uri, name, type }` no `FormData`.

| Situação | Mensagem ao usuário |
|---|---|
| 413 | A foto é muito grande. Tente uma foto menor. |
| 415 | Formato não suportado. Envie uma foto JPEG ou PNG. |
| 422 | O `detail` da API ou "Dados inválidos. Revise e tente novamente." |
| 502 | Não foi possível interpretar a nota. Tente uma foto mais nítida. |
| 503 | O serviço de leitura está indisponível. Tente novamente em instantes. |
| Outros 5xx | Erro no servidor (código). Tente novamente. |
| Timeout | O servidor demorou demais para responder. Tente novamente. |
| Sem rede | Sem conexão com o servidor (endereço). Verifique a rede. |

## Tela Gastos

Descrita em detalhes em [09-dashboard-indicadores.md](09-dashboard-indicadores.md). Resumo: filtros Este mês, 3 meses e 12 meses; cartões Total gasto (com variação e previsão do mês), Notas, Ticket médio e Descontos; gráfico de gasto por mês; e, em "Ver detalhes", acumulado do mês, produtos com mais gasto e preços que mudaram. Carregamento com esqueleto (shimmer), recarga ao voltar para a aba e ao puxar para baixo.

## Sistema de design

O sistema de design fica em `src/constants/theme.ts` (cores, tipografia, espaçamentos, raios, sombras, durações).

- **Paleta "Fresh & Modern":** `#16A36A` principal, `#DDF5E7` secundária, `#F7FAF7` fundo, `#26352D` texto, `#FFB547` acento, `#E8EFEB` bordas, `#B72818` erro e alta de gasto.
- **Uso do verde:** `#16A36A` tem contraste 3,2:1 sobre branco, então só aparece em ícone ativo, série de gráfico e progresso. Botões e textos verdes usam `#0E7C50` (5,2:1).
- **Acento:** `#FFB547` só como fundo ou contorno, com texto escuro por cima; o texto de alerta é `#8A5300`.
- **Tipografia:** Inter em quatro pesos (400, 500, 600, 700). Escala: título de tela 26, seção 18, cartão 16, corpo 16, rótulo 14, auxiliar 13, valor 20, valor principal 32, com números tabulares.
- **Espaço:** múltiplos de 4; 16 dentro dos cartões, 24 entre seções, 8 entre itens ligados; área de toque de 48.

## Acessibilidade

- Contraste de 4,5:1 para texto e 3:1 para ícones, contornos e séries de gráfico.
- Rótulos e papéis acessíveis em botões, itens da nota (resumo lido em uma frase), indicadores e listas.
- Todo gráfico fica dentro de `PainelGrafico`: o leitor de tela lê um resumo em texto, e o botão **Tabela** mostra os dados em linhas.
- Variação sempre com seta e sinal, nunca só cor; selos sempre com texto.
- O carregamento com shimmer fica parado quando "reduzir movimento" está ativo; os componentes não usam efeitos elásticos nem blur.

## Componentes de UI

Alguns componentes vêm da Reacticx, que não é pacote npm: a CLI copia o código para `src/components/ui`, e ele foi adaptado às regras de design (sem blur nem efeitos elásticos, tokens do tema, acessibilidade). Usados: `bar-chart` (gasto por mês), `line-chart` (acumulado), `tabs` (filtro de período), `Shimmer` (carregamento), `alert` (avisos), `accordion` (itens da nota, reescrito para ser controlado e acessível) e `Toast` (notificações). Componentes próprios: `Cartao`, `CabecalhoTela`, `BarraAcoes` (rodapé com ações), `EstadoVazio`, `SecaoRecolhivel`, `Botao` (primária, secundária, perigo e texto), `Etiqueta` (selo), `Aviso`, `CampoTexto`/`CampoNota` e `CartaoIndicador`. A foto ampliada usa `Modal` nativo com gestos.

## App no navegador

O Skia (gráficos) precisa carregar o CanvasKit (WASM) antes de ser importado. Por isso `index.web.js` espera o `LoadSkiaWeb()` e só então carrega as rotas; o `postinstall` copia o `canvaskit.wasm` para `public/`. O navegador chama a API de outra origem (`localhost:8081`), que precisa estar em `CORS_ORIGINS`.

## Decisões do app

- **Só Expo Go:** apenas bibliotecas incluídas no Expo Go, sem build nativo. Scanner de documento e leitura do QR Code da NFC-e ficaram de fora porque exigem development build.
- **Tipos gerados:** `npm run gen:api` gera `src/api/schema.ts` do OpenAPI da API. Não editar à mão.
- **Telas finas:** telas orquestram estado e navegação; a aparência fica nos componentes e as regras em `src/nota` e `src/dashboard`. Variantes são mapas (`ESTILO_VARIANTE` no `Botao`), então estender é acrescentar uma entrada.
