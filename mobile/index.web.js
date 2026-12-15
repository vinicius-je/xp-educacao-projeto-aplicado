// Entrada do app no web. Mesma ideia de expo-router/entry-classic, com o CanvasKit antes.
// `@expo/metro-runtime` precisa ser o primeiro import para o Fast Refresh funcionar no web.
import '@expo/metro-runtime';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web/LoadSkiaWeb';
import { renderRootComponent } from 'expo-router/build/renderRootComponent';

// No web, o Skia (gráficos do dashboard) lê `global.CanvasKit` no momento em que é importado,
// e as rotas importam o Skia. Por isso o CanvasKit carrega antes e as rotas entram depois, via
// require. O canvaskit.wasm é copiado para public/ pelo postinstall (setup-skia-web).
LoadSkiaWeb({ locateFile: (arquivo) => `/${arquivo}` })
  .catch((erro) => console.error('Falha ao carregar o CanvasKit: os gráficos não vão aparecer.', erro))
  .then(() => {
    const { App } = require('expo-router/build/qualified-entry');
    renderRootComponent(App);
  });
