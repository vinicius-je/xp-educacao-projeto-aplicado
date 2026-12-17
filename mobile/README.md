# App mobile — Notas Fiscais

Cliente React Native + TypeScript (Expo SDK 58, Expo Router) da API de notas fiscais.
Como configurar a rede, iniciar e testar: seção **App mobile** do [guia de execução](../GUIA_EXECUCAO.md#app-mobile).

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
    _layout.tsx        # Stack raiz, fonte Inter (splash até carregar), cabeçalhos e Toaster
    (tabs)/
      _layout.tsx      # abas Nova nota | Gastos
      index.tsx        # Nova nota: câmera/galeria e prévia
      gastos.tsx       # dashboard: indicadores e gráfico mensal; o resto em "Ver detalhes"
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
    variacao.ts        # variação contra o período anterior (texto, leitura, alta/queda)
    useDashboard.ts    # busca em paralelo, recarga ao focar a aba, estados de carga/erro
  components/          # componentes do app (ver "Componentes do app" abaixo)
    dashboard/         # CartaoIndicador, SeloVariacao, PainelGrafico, Graficos, GraficosGastos, Listas, esqueleto
    ui/                # componentes da Reacticx copiados pela CLI e adaptados (ver abaixo)
  utils/               # números no formato brasileiro, preparo da imagem
  constants/theme.ts   # sistema de design: cores, tipografia, espaçamentos, raios, sombras, durações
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
| Seção "Ver detalhes" do dashboard | — | Próprio (`SecaoRecolhivel`): um botão só, com estado `expanded`; o `accordion` desenha divisores de lista |
| Fora | `floating-sheet` | Depende de `@lodev09/react-native-true-sheet`, que não roda no Expo Go |

Dependências das peças usadas, todas incluídas no Expo Go: `@expo/vector-icons`,
`expo-haptics`, `react-native-svg`, `@shopify/react-native-skia` (gráficos),
`react-native-reanimated`, `react-native-gesture-handler`.

Todo gráfico fica dentro de `PainelGrafico`: o leitor de tela lê um resumo em texto no lugar do
desenho, e o botão **Tabela** mostra os mesmos dados em linhas.

## Componentes do app

Telas só orquestram estado e navegação; a aparência fica nos componentes e as regras em
`src/dashboard` e `src/nota`. Variantes e tipos são mapas (`ESTILO_VARIANTE` no `Botao`,
`ESTILO` na `Etiqueta`): estender é acrescentar uma entrada.

| Componente | Para quê |
|------------|----------|
| `Cartao` | Superfície padrão (padding 16, raio 12, borda e sombra discreta), com título, descrição e ação opcionais. `destaque` usa o verde claro |
| `CabecalhoTela` | Título da tela (26) e subtítulo |
| `BarraAcoes` | Rodapé fixo com as ações da tela, ao alcance do polegar |
| `EstadoVazio` | Ícone, título, mensagem e próximo passo quando não há conteúdo |
| `SecaoRecolhivel` | Botão "Ver detalhes" / "Ocultar detalhes"; fechado, o conteúdo não é montado |
| `Botao` | Primária (uma por tela), secundária, perigo e texto; pressionado, desabilitado e carregando |
| `Etiqueta` | O único selo do app: info, alerta, erro, sucesso e neutro, sempre com texto (e ícone quando ajuda) |
| `Aviso` | Mensagem de estado (erro, alerta, sucesso, info) |
| `CampoTexto` / `CampoNota` | Campo com estados ausente, editado, focado (contorno de 2 px) e erro |

## Paleta e tipografia

"Fresh & Modern": `#16A36A` (principal) · `#DDF5E7` (secundária) · `#F7FAF7` (fundo) ·
`#26352D` (texto) · `#FFB547` (acento) · `#E8EFEB` (bordas) · `#B72818` (erro, alta de gasto).
Os pares de `constants/theme.ts` foram conferidos: texto com 4,5:1 ou mais, ícones, contornos
de campo e séries de gráfico com 3:1 ou mais.

- `#16A36A` tem 3,2:1 sobre branco: só em ícone ativo, série de gráfico e progresso, nunca em
  texto. Botões e textos verdes usam `#0E7C50` (5,2:1 com branco).
- `#FFB547` só como fundo ou contorno, com texto escuro por cima (7,3:1). O texto de alerta é
  `#8A5300`.
- Variação de gasto sempre com seta e sinal (`+25,0%`), nunca só pela cor.
- Fonte Inter em quatro pesos (400, 500, 600, 700), carregada com `useFonts`. No Android cada
  peso é um arquivo: use `Familia.*` ou os presets `Tipo.*`, nunca `fontWeight`.
- Escala: título de tela 26 · seção 18 · cartão 16 · corpo 16 · rótulo 14 · auxiliar 13 ·
  valor 20 · valor principal 32 (números tabulares).
- Espaço em múltiplos de 4: 16 dentro dos cartões, 24 entre seções, 8 entre itens ligados;
  área de toque de 48.

## Comandos

| Comando | O que faz |
|---------|-----------|
| `npm test` | Testes |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | Lint |
| `npm run gen:api` | Regenera `src/api/schema.ts` (API em `127.0.0.1:8000`) |
