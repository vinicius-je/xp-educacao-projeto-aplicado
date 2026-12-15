import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { ALTURA_TOQUE, Cores, Espaco, Raio, Tipo } from '@/constants/theme';

/** Primária: a ação principal da tela (uma só). Secundária: alternativas. Perigo: ações destrutivas. */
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
        pressed && ESTILO_PRESSIONADO[variante],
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
  primariaPressionada: { backgroundColor: Cores.primariaEscura },
  secundaria: { borderWidth: 1, borderColor: Cores.bordaCampo, backgroundColor: Cores.superficie },
  secundariaPressionada: { backgroundColor: Cores.fundoPrimaria },
  perigo: { borderWidth: 1, borderColor: Cores.perigo, backgroundColor: Cores.superficie },
  perigoPressionado: { backgroundColor: Cores.fundoPerigo },
  semFundo: { paddingHorizontal: Espaco.sm },
  semFundoPressionado: { backgroundColor: Cores.fundoPrimaria },
  inativo: { opacity: 0.5 },
  conteudo: { flexDirection: 'row', alignItems: 'center', gap: Espaco.sm },
  rotulo: Tipo.botao,
});

/** Nova variante: uma entrada em cada mapa, sem tocar no componente. */
const ESTILO_VARIANTE: Record<Variante, ViewStyle> = {
  primaria: styles.primaria,
  secundaria: styles.secundaria,
  perigo: styles.perigo,
  texto: styles.semFundo,
};

const ESTILO_PRESSIONADO: Record<Variante, ViewStyle> = {
  primaria: styles.primariaPressionada,
  secundaria: styles.secundariaPressionada,
  perigo: styles.perigoPressionado,
  texto: styles.semFundoPressionado,
};
