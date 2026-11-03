import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';

type Props = {
  uri: string;
  onAmpliar: () => void;
};

/** Miniatura da foto enviada, no topo da revisão. Tocar abre o visualizador. */
export function FotoOriginal({ uri, onAmpliar }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ver foto original da nota"
      accessibilityHint="Abre a foto em tela cheia para conferir os dados"
      onPress={onAmpliar}
      style={({ pressed }) => [styles.card, pressed && styles.pressionado]}>
      <Image source={{ uri }} style={styles.miniatura} contentFit="cover" contentPosition="top" />
      <View style={styles.texto}>
        <Text style={styles.titulo}>Foto original</Text>
        <Text style={styles.dica}>Toque para ampliar e comparar</Text>
      </View>
      <Feather name="maximize-2" size={20} color={Cores.primaria} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Espaco.md,
    padding: Espaco.sm + Espaco.xs,
    paddingRight: Espaco.md,
    backgroundColor: Cores.superficie,
    borderWidth: 1,
    borderColor: Cores.borda,
    borderRadius: Raio.md,
  },
  pressionado: { backgroundColor: Cores.fundo },
  miniatura: { width: 56, height: 72, borderRadius: Raio.sm, backgroundColor: Cores.borda },
  texto: { flex: 1, gap: 2 },
  titulo: { fontSize: Fonte.normal, fontWeight: '600', color: Cores.texto },
  dica: { fontSize: Fonte.pequena, color: Cores.textoSecundario },
});
