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

```
Nova nota (index)  →  Processando  →  Revise os dados  →  Confirmar e salvar  →  volta para Nova nota
 foto + recorte        POST /notas      foto + edição      POST /notas/confirmar
```

## Estrutura

```
src/
  app/                 # rotas (Expo Router): cada arquivo é uma tela
    _layout.tsx        # Stack e cabeçalhos
    index.tsx          # Nova nota: câmera/galeria e prévia
    processando.tsx    # animação + chamada a POST /notas (cancelável)
    revisao.tsx        # foto original, campos agrupados, itens em accordion + Confirmar e salvar
  api/
    config.ts          # EXPO_PUBLIC_API_URL e timeouts
    client.ts          # fetch com timeout/cancelamento e mensagens de erro em português
    notas.ts           # extrairNota(), confirmarNota()
    schema.ts          # tipos gerados do OpenAPI (npm run gen:api) — não editar à mão
  nota/
    formulario.ts      # validação (zod) e conversão API <-> formulário
    store.ts           # estado entre telas (zustand): foto e nota extraída
  components/          # componentes do app (Botao, CampoNota, ItemNota, VisualizadorFoto...)
    ui/                # componentes da Reacticx copiados pela CLI e adaptados (ver abaixo)
  utils/               # números no formato brasileiro, preparo da imagem
  constants/theme.ts   # sistema de design: cores, espaçamentos, fontes, raios, durações
__tests__/             # Jest + Testing Library
```

## Decisões

- **Expo Go**: só bibliotecas incluídas no Expo Go, sem build nativo. Scanner de documento e
  leitura do QR Code da NFC-e exigiriam uma *development build*.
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
| Mensagens de erro, alerta, sucesso | Reacticx `alert` (via `Aviso`) | Usado. Paleta clara trocada pelos tokens do tema; sem sombra |
| Itens da nota expansíveis | Reacticx `accordion` (via `ItemNota`) | Usado e reescrito: o original mede a altura uma única vez (corta erros que aparecem depois), duplica os campos ao medir e aplica blur. Agora é controlado, desmonta o conteúdo fechado e tem papel/estado acessíveis |
| Confirmação "Nota salva" e "Desfazer" ao remover item | Reacticx `Toast` (via `notificar`) | Usado. Cores do tema, sombra discreta, leitura por leitor de tela, botões com 44 pt; tipo do gesto ajustado ao gesture-handler 3 |
| Foto ampliada | — | Nativo: `Modal` + gestos do gesture-handler. `dialog` e `tray` da Reacticx entram com mola/blur e não têm zoom |
| Botões e campos | — | Nativo (`Botao`, `CampoTexto`): já cobrem estados de pressionado, desabilitado e carregando |
| Fora | `floating-sheet` | Depende de `@lodev09/react-native-true-sheet`, que não roda no Expo Go |

Dependências das peças usadas, todas incluídas no Expo Go: `@expo/vector-icons`,
`expo-haptics`, `react-native-svg`, `react-native-reanimated`, `react-native-gesture-handler`.

## Comandos

| Comando | O que faz |
|---------|-----------|
| `npm test` | Testes |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | Lint |
| `npm run gen:api` | Regenera `src/api/schema.ts` (API em `127.0.0.1:8000`) |
