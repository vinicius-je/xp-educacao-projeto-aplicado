import { StyleSheet, Text, TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';

import { ALTURA_TOQUE, Cores, Espaco, Fonte, Raio } from '@/constants/theme';

type Props = Omit<TextInputProps, 'style'> & {
  rotulo: string;
  erro?: string;
  estilo?: ViewStyle;
};

export function CampoTexto({ rotulo, erro, estilo, ...input }: Props) {
  return (
    <View style={[styles.container, estilo]}>
      <Text style={styles.rotulo}>{rotulo}</Text>
      <TextInput
        accessibilityLabel={rotulo}
        placeholderTextColor={Cores.textoSecundario}
        style={[styles.input, erro && styles.inputErro]}
        {...input}
      />
      {erro ? (
        <Text style={styles.erro} accessibilityLiveRegion="polite">
          {erro}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Espaco.xs },
  rotulo: { fontSize: Fonte.pequena, color: Cores.textoSecundario, fontWeight: '500' },
  input: {
    minHeight: ALTURA_TOQUE,
    borderWidth: 1,
    borderColor: Cores.borda,
    borderRadius: Raio.sm,
    paddingHorizontal: Espaco.md,
    fontSize: Fonte.normal,
    color: Cores.texto,
    backgroundColor: Cores.superficie,
  },
  inputErro: { borderColor: Cores.perigo },
  erro: { fontSize: Fonte.pequena, color: Cores.perigo },
});
