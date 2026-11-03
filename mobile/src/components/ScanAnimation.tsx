import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Cores, Raio } from '@/constants/theme';

const ALTURA_FAIXA = 64;
const DURACAO_MS = 1800;

/** Foto da nota com uma faixa de "leitura" descendo e subindo em loop. */
export function ScanAnimation({ uri }: { uri: string }) {
  const altura = useSharedValue(0);
  const progresso = useSharedValue(0);
  const reduzirMovimento = useReducedMotion();

  useEffect(() => {
    if (reduzirMovimento) return;
    progresso.set(
      withRepeat(withTiming(1, { duration: DURACAO_MS, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
    return () => cancelAnimation(progresso);
  }, [reduzirMovimento, progresso]);

  const estiloFaixa = useAnimatedStyle(() => ({
    transform: [{ translateY: progresso.get() * Math.max(altura.get() - ALTURA_FAIXA, 0) }],
  }));

  return (
    <View
      style={styles.moldura}
      onLayout={(evento) => altura.set(evento.nativeEvent.layout.height)}
      accessibilityLabel="Lendo a foto da nota"
      accessible>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      <View style={styles.veu} />
      {!reduzirMovimento && (
        <Animated.View style={[styles.faixa, estiloFaixa]}>
          <LinearGradient
            colors={[Cores.faixaLeituraTransparente, Cores.faixaLeitura, Cores.faixaLeituraTransparente]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.linha} />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  moldura: {
    width: '100%',
    aspectRatio: 3 / 4,
    maxHeight: 420,
    borderRadius: Raio.lg,
    overflow: 'hidden',
    backgroundColor: Cores.borda,
  },
  veu: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(255,255,255,0.25)' },
  faixa: { position: 'absolute', left: 0, right: 0, top: 0, height: ALTURA_FAIXA, justifyContent: 'center' },
  linha: { height: 2, backgroundColor: Cores.primaria },
});
