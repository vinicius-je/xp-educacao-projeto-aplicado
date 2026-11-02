import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';

import { ALTURA_TOQUE, Cores, Espaco, Fonte, Raio } from '@/constants/theme';

type Variante = 'primaria' | 'secundaria' | 'perigo';

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  carregando?: boolean;
  desabilitado?: boolean;
  estilo?: ViewStyle;
};

export function Botao({
  titulo,
  onPress,
  variante = 'primaria',
  carregando = false,
  desabilitado = false,
  estilo,
}: Props) {
  const inativo = desabilitado || carregando;
  const corTexto = variante === 'primaria' ? Cores.textoPrimaria : variante === 'perigo' ? Cores.perigo : Cores.primaria;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      disabled={inativo}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variante === 'primaria' ? styles.primaria : styles.contorno,
        variante === 'perigo' && styles.perigo,
        pressed && variante === 'primaria' && styles.primariaPressionada,
        pressed && variante !== 'primaria' && styles.contornoPressionado,
        inativo && styles.inativo,
        estilo,
      ]}>
      {carregando ? (
        <ActivityIndicator color={corTexto} />
      ) : (
        <Text style={[styles.texto, { color: corTexto }]}>{titulo}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: ALTURA_TOQUE,
    borderRadius: Raio.md,
    paddingHorizontal: Espaco.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaria: { backgroundColor: Cores.primaria },
  primariaPressionada: { backgroundColor: Cores.primariaPressionada },
  contorno: { borderWidth: 1, borderColor: Cores.borda, backgroundColor: Cores.superficie },
  contornoPressionado: { backgroundColor: Cores.fundo },
  perigo: { borderColor: Cores.fundoPerigo },
  inativo: { opacity: 0.5 },
  texto: { fontSize: Fonte.normal, fontWeight: '600' },
});
