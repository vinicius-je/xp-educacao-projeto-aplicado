import { StyleSheet, Text, View } from 'react-native';

import { Cores, Espaco, Tipo } from '@/constants/theme';

type Props = {
  titulo: string;
  subtitulo?: string;
};

/** Título grande da tela e uma linha dizendo o que fazer nela. */
export function CabecalhoTela({ titulo, subtitulo }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.titulo} accessibilityRole="header">
        {titulo}
      </Text>
      {subtitulo ? <Text style={styles.subtitulo}>{subtitulo}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Espaco.xs },
  titulo: { ...Tipo.tituloTela, color: Cores.texto },
  subtitulo: { ...Tipo.corpo, color: Cores.textoSecundario },
});
