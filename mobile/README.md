# App mobile — Notas Fiscais

Cliente React Native + TypeScript (Expo SDK 58, Expo Router) da API de notas fiscais.
Como configurar a rede, iniciar e testar: seção **App mobile** do [README principal](../README.md#app-mobile).

Crie `.env` nesta pasta (não versionado) com o IP do PC na rede:

```bash
EXPO_PUBLIC_API_URL=http://<IP-do-PC>:8000
```

```bash
npm install
npx expo start          # leia o QR code com o Expo Go
```

## Fluxo

Duas abas embaixo: **Nova nota** e **Gastos**. Processamento e revisão abrem por cima das abas.

```
Nova nota  →  Processando  →  Revise os dados  →  Confirmar e salvar  →  volta para Nova nota
 foto          POST /notas     foto + edição       POST /notas/confirmar

Gastos: indicadores do período (Este mês | 3 meses | 12 meses), gasto por mês, acumulado
do mês, produtos com mais gasto e preços que mudaram. Recarrega ao voltar para a aba e ao
puxar a tela para baixo.
```

## Estrutura

```
index.js               # entrada no Android/iOS: só importa expo-router/entry
index.web.js           # entrada no web: carrega o CanvasKit (Skia) antes das rotas
public/canvaskit.wasm  # copiado pelo postinstall (setup-skia-web), não versionado
src/
  app/                 # rotas (Expo Router): cada arquivo é uma tela
    _layout.tsx        # Stack raiz, cabeçalhos e Toaster
    (tabs)/
      _layout.tsx      # abas Nova nota | Gastos
      index.tsx        # Nova nota: câmera/galeria e prévia
      gastos.tsx       # dashboard: indicadores, gráficos e listas
    processando.tsx    # animação + chamada a POST /notas (cancelável)
    revisao.tsx        # foto original, campos agrupados, itens em accordion + Confirmar e salvar
  api/
    config.ts          # EXPO_PUBLIC_API_URL e timeouts
    client.ts          # fetch com timeout/cancelamento e mensagens de erro em português
    notas.ts           # extrairNota(), confirmarNota()
    dashboard.ts       # rotas GET /dashboard/* da API
    schema.ts          # tipos gerados do OpenAPI (npm run gen:api) — não editar à mão
  nota/
    formulario.ts      # validação (zod) e conversão API <-> formulário
    store.ts           # estado entre telas (zustand): foto e nota extraída
  dashboard/
    periodo.ts         # filtros de período e formatação de datas/meses
    useDashboard.ts    # busca em paralelo, recarga ao focar a aba, estados de carga/erro
  components/          # componentes do app (Botao, CampoNota, ItemNota, VisualizadorFoto...)
    dashboard/         # CartaoIndicador, PainelGrafico (gráfico/tabela), Graficos, Listas, esqueleto
    ui/                # componentes da Reacticx copiados pela CLI e adaptados (ver abaixo)
  utils/               # números no formato brasileiro, preparo da imagem
  constants/theme.ts   # sistema de design: cores, espaçamentos, fontes, raios, durações
__tests__/             # Jest + Testing Library
```

## Decisões

- **Expo Go**: só bibliotecas incluídas no Expo Go, sem build nativo. Scanner de documento e
  leitura do QR Code da NFC-e exigiriam uma *development build*.
- **Skia no web**: o Skia lê o CanvasKit (WASM) assim que é importado, e as rotas com
  gráficos o importam. Por isso `index.web.js` espera o `LoadSkiaWeb()` e só então carrega as
  rotas. O navegador chama a API de outra origem (`localhost:8081`), que precisa estar em
  `CORS_ORIGINS` no `.env` da raiz.
- **Números como texto no formulário**: o usuário digita `5,98`; a conversão para número
  acontece só no envio (`paraPayload`).
- **Tipos da API gerados do OpenAPI**: mudou `src/schemas.py`? Rode `npm run gen:api` com a
  API no ar e o TypeScript aponta o que precisa ajustar.
- **Aviso de divergência**: se `soma dos itens − desconto ≠ valor pago`, a revisão avisa, mas
  não bloqueia o envio. O mesmo vale por item: `quantidade × preço ≠ valor total`.
- **Origem dos dados na revisão**: cada item guarda o que veio da foto (`extraido`, não vai
  para a API). Assim a tela marca o que o usuário **editou** e o que **não foi encontrado** na
  foto. Itens com pendência já abrem; os demais aparecem como resumo.

## Componentes de UI (Reacticx)

A [Reacticx](https://reacticx.com) não é um pacote npm: a CLI copia o código para
`src/components/ui` (config em `component.config.json`). O código copiado é nosso e foi
adaptado às regras de design (sem blur, sombras fortes ou efeitos elásticos; tokens de
`theme.ts`; acessibilidade). `npx reacticx diff <componente>` mostra o que mudou.

| Necessidade | Componente | Decisão |
|-------------|------------|---------|
| Gráfico de barras (gasto por mês) | Reacticx `bar-chart` (via `GraficoBarras`) | Usado. Cores do tema; o gesto só ativa na horizontal para não travar a rolagem |
| Gráfico de linha (acumulado do mês) | Reacticx `line-chart` (via `GraficoLinha`) | Usado. Sem eixos na lib: maior valor e dias em texto; sem ponto pulsante |
| Seletor de período | Reacticx `tabs` | Usado. Altura de 44 pt, cores do tema, indicador sem quicar, papel `tablist` |
| Carregamento do dashboard | Reacticx `Shimmer` (via `EsqueletoDashboard`) | Usado. Fica parado com "reduzir movimento" ativo |
| Cards de indicadores | — | Próprio (`CartaoIndicador`): a lib não tem card de indicador |
| Mensagens de erro, alerta, sucesso | Reacticx `alert` (via `Aviso`) | Usado. Paleta clara trocada pelos tokens do tema; sem sombra |
| Itens da nota expansíveis | Reacticx `accordion` (via `ItemNota`) | Usado e reescrito: o original mede a altura uma única vez (corta erros que aparecem depois), duplica os campos ao medir e aplica blur. Agora é controlado, desmonta o conteúdo fechado e tem papel/estado acessíveis |
| Confirmação "Nota salva" e "Desfazer" ao remover item | Reacticx `Toast` (via `notificar`) | Usado. Cores do tema, sombra discreta, leitura por leitor de tela, botões com 44 pt; tipo do gesto ajustado ao gesture-handler 3 |
| Foto ampliada | — | Nativo: `Modal` + gestos do gesture-handler. `dialog` e `tray` da Reacticx entram com mola/blur e não têm zoom |
| Botões e campos | — | Nativo (`Botao`, `CampoTexto`): já cobrem estados de pressionado, desabilitado e carregando |
| Fora | `floating-sheet` | Depende de `@lodev09/react-native-true-sheet`, que não roda no Expo Go |

Dependências das peças usadas, todas incluídas no Expo Go: `@expo/vector-icons`,
`expo-haptics`, `react-native-svg`, `@shopify/react-native-skia` (gráficos),
`react-native-reanimated`, `react-native-gesture-handler`.

Todo gráfico fica dentro de `PainelGrafico`: o leitor de tela lê um resumo em texto no lugar do
desenho, e o botão **Tabela** mostra os mesmos dados em linhas.

## Paleta

Base: `#563F2D` (primária) · `#0D0D0D` (texto) · `#F2F2F2` (fundo) · `#B72818` (erro, alta de
gasto) · `#AEC262` (queda de gasto) · `#9E917A` (comparação nos gráficos). Os demais tons de
`constants/theme.ts` complementam a base para manter contraste de 4,5:1 no texto.

- `#AEC262` tem contraste baixo sobre o fundo: só aparece como fundo de selo, com texto escuro.
- `#9E917A` só aparece em gráfico, sobre cartão branco (3,1:1) e com legenda.
- Variação de gasto sempre com seta e sinal (`+25,0%`), nunca só pela cor.

## Comandos

| Comando | O que faz |
|---------|-----------|
| `npm test` | Testes |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | Lint |
| `npm run gen:api` | Regenera `src/api/schema.ts` (API em `127.0.0.1:8000`) |
