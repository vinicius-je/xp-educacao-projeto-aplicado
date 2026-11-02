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
Nova nota (index)  →  Processando  →  Revisar nota  →  Salvar  →  volta para Nova nota
 foto + recorte        POST /notas      edição           POST /notas/confirmar
```

## Estrutura

```
src/
  app/                 # rotas (Expo Router): cada arquivo é uma tela
    _layout.tsx        # Stack e cabeçalhos
    index.tsx          # Nova nota: câmera/galeria e prévia
    processando.tsx    # animação + chamada a POST /notas (cancelável)
    revisao.tsx        # formulário editável + Salvar
  api/
    config.ts          # EXPO_PUBLIC_API_URL e timeouts
    client.ts          # fetch com timeout/cancelamento e mensagens de erro em português
    notas.ts           # extrairNota(), confirmarNota()
    schema.ts          # tipos gerados do OpenAPI (npm run gen:api) — não editar à mão
  nota/
    formulario.ts      # validação (zod) e conversão API <-> formulário
    store.ts           # estado entre telas (zustand): foto e nota extraída
  components/          # Botao, CampoTexto, ItemCard, ScanAnimation, Aviso
  utils/               # números no formato brasileiro, preparo da imagem
  constants/theme.ts   # cores, espaçamentos e fontes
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
  não bloqueia o envio.

## Comandos

| Comando | O que faz |
|---------|-----------|
| `npm test` | Testes |
| `npm run typecheck` | Verificação de tipos |
| `npm run lint` | Lint |
| `npm run gen:api` | Regenera `src/api/schema.ts` (API em `127.0.0.1:8000`) |
