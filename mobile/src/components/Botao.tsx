import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { ALTURA_TOQUE, Cores, Espaco, Fonte, Raio } from '@/constants/theme';

type Variante = 'primaria' | 'secundaria' | 'perigo' | 'texto';

type Props = {
  titulo: string;
  onPress: () => void;
  variante?: Variante;
  icone?: ComponentProps<typeof Feather>['name'];
  /** Rótulo para leitor de tela quando o título sozinho não basta ("Remover item 2"). */
  rotuloAcessivel?: string;
  carregando?: boolean;
  desabilitado?: boolean;
  estilo?: ViewStyle;
};

const COR_TEXTO: Record<Variante, string> = {
  primaria: Cores.textoPrimaria,
  secundaria: Cores.primaria,
  perigo: Cores.perigo,
  texto: Cores.primaria,
};

export function Botao({
  titulo,
  onPress,
  variante = 'primaria',
  icone,
  rotuloAcessivel,
  carregando = false,
  desabilitado = false,
  estilo,
}: Props) {
  const inativo = desabilitado || carregando;
  const cor = COR_TEXTO[variante];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel ?? titulo}
      accessibilityState={{ disabled: inativo, busy: carregando }}
      disabled={inativo}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        ESTILO_VARIANTE[variante],
        pressed && (variante === 'primaria' ? styles.primariaPressionada : styles.contornoPressionado),
        inativo && styles.inativo,
        estilo,
      ]}>
      {carregando ? (
        <ActivityIndicator color={cor} />
      ) : (
        <View style={styles.conteudo}>
          {icone ? <Feather name={icone} size={18} color={cor} /> : null}
          <Text style={[styles.rotulo, { color: cor }]}>{titulo}</Text>
        </View>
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
  secundaria: { borderWidth: 1, borderColor: Cores.bordaCampo, backgroundColor: Cores.superficie },
  perigo: { borderWidth: 1, borderColor: Cores.fundoPerigo, backgroundColor: Cores.superficie },
  semFundo: { paddingHorizontal: Espaco.sm },
  contornoPressionado: { backgroundColor: Cores.fundo },
  inativo: { opacity: 0.5 },
  conteudo: { flexDirection: 'row', alignItems: 'center', gap: Espaco.sm },
  rotulo: { fontSize: Fonte.normal, fontWeight: '600' },
});

const ESTILO_VARIANTE: Record<Variante, ViewStyle> = {
  primaria: styles.primaria,
  secundaria: styles.secundaria,
  perigo: styles.perigo,
  texto: styles.semFundo,
};
