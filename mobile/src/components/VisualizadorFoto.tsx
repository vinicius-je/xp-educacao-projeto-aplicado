import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ALTURA_TOQUE, Cores, Duracao, Espaco, Fonte, Raio } from '@/constants/theme';

const ESCALA_MAXIMA = 5;
const ESCALA_DUPLO_TOQUE = 2.5;

type Props = {
  uri: string;
  visivel: boolean;
  onFechar: () => void;
};

/**
 * Foto original em tela cheia, por cima da revisão: fechar volta ao mesmo ponto do
 * formulário, com tudo o que foi digitado. Pinça e duplo toque ampliam; arrastar move.
 */
export function VisualizadorFoto({ uri, visivel, onFechar }: Props) {
  return (
    <Modal visible={visivel} animationType="fade" onRequestClose={onFechar} statusBarTranslucent>
      {/* No Android, gestos dentro de Modal precisam de uma raiz própria */}
      <GestureHandlerRootView style={styles.fundo}>
        <SafeAreaView style={styles.fundo}>
          <View style={styles.topo}>
            <Text style={styles.titulo} accessibilityRole="header">
              Foto original
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Fechar foto e voltar à revisão"
              onPress={onFechar}
              hitSlop={8}
              style={({ pressed }) => [styles.fechar, pressed && styles.fecharPressionado]}>
              <Feather name="x" size={20} color={Cores.textoSobreFoto} />
              <Text style={styles.textoFechar}>Fechar</Text>
            </Pressable>
          </View>
          <FotoComZoom uri={uri} />
          <Text style={styles.dica}>Use dois dedos ou toque duas vezes para ampliar.</Text>
        </SafeAreaView>
      </GestureHandlerRootView>
    </Modal>
  );
}

function limitar(valor: number, minimo: number, maximo: number) {
  'worklet';
  return Math.min(Math.max(valor, minimo), maximo);
}

function FotoComZoom({ uri }: { uri: string }) {
  const largura = useSharedValue(0);
  const altura = useSharedValue(0);
  const escala = useSharedValue(1);
  const escalaInicial = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const xInicial = useSharedValue(0);
  const yInicial = useSharedValue(0);

  // Ampliada, a foto pode andar até a borda encostar na borda da área visível
  function deslocamentoMaximo(dimensao: number, escalaAtual: number) {
    'worklet';
    return (dimensao * (escalaAtual - 1)) / 2;
  }

  function reposicionar(animar: boolean) {
    'worklet';
    const s = escala.get();
    const limiteX = deslocamentoMaximo(largura.get(), s);
    const limiteY = deslocamentoMaximo(altura.get(), s);
    const novoX = limitar(x.get(), -limiteX, limiteX);
    const novoY = limitar(y.get(), -limiteY, limiteY);
    x.set(animar ? withTiming(novoX, { duration: Duracao.normal }) : novoX);
    y.set(animar ? withTiming(novoY, { duration: Duracao.normal }) : novoY);
  }

  const pinca = usePinchGesture({
    onActivate: () => {
      'worklet';
      escalaInicial.set(escala.get());
    },
    onUpdate: (evento) => {
      'worklet';
      escala.set(limitar(escalaInicial.get() * evento.scale, 1, ESCALA_MAXIMA));
      reposicionar(false);
    },
  });

  const arrasto = usePanGesture({
    averageTouches: true,
    onActivate: () => {
      'worklet';
      xInicial.set(x.get());
      yInicial.set(y.get());
    },
    onUpdate: (evento) => {
      'worklet';
      if (escala.get() <= 1) return;
      x.set(xInicial.get() + evento.translationX);
      y.set(yInicial.get() + evento.translationY);
      reposicionar(false);
    },
    onDeactivate: () => {
      'worklet';
      reposicionar(true);
    },
  });

  const duploToque = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      const ampliada = escala.get() > 1;
      escala.set(withTiming(ampliada ? 1 : ESCALA_DUPLO_TOQUE, { duration: Duracao.normal }));
      if (ampliada) {
        x.set(withTiming(0, { duration: Duracao.normal }));
        y.set(withTiming(0, { duration: Duracao.normal }));
      }
    },
  });

  const gestos = useSimultaneousGestures(pinca, arrasto, duploToque);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: escala.get() }],
  }));

  return (
    <GestureDetector gesture={gestos}>
      <View
        style={styles.area}
        onLayout={(evento) => {
          largura.set(evento.nativeEvent.layout.width);
          altura.set(evento.nativeEvent.layout.height);
        }}>
        <Animated.View style={[StyleSheet.absoluteFill, estilo]}>
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            accessibilityLabel="Foto da nota fiscal enviada"
          />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: Cores.fundoFoto },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Espaco.tela,
    paddingVertical: Espaco.sm,
  },
  titulo: { fontSize: Fonte.media, fontWeight: '600', color: Cores.textoSobreFoto },
  fechar: {
    minHeight: ALTURA_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espaco.xs,
    paddingHorizontal: Espaco.md,
    borderRadius: Raio.pilula,
    backgroundColor: Cores.botaoSobreFoto,
  },
  fecharPressionado: { backgroundColor: Cores.botaoSobreFotoPressionado },
  textoFechar: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.textoSobreFoto },
  area: { flex: 1, overflow: 'hidden' },
  dica: {
    fontSize: Fonte.pequena,
    color: Cores.textoSobreFoto,
    opacity: 0.8,
    textAlign: 'center',
    padding: Espaco.md,
  },
});
