import { StyleSheet, Text, View } from 'react-native';

import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';

type Props = {
  mensagem: string;
  tipo?: 'erro' | 'alerta';
};

export function Aviso({ mensagem, tipo = 'erro' }: Props) {
  const erro = tipo === 'erro';
  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, { backgroundColor: erro ? Cores.fundoPerigo : Cores.fundoAlerta }]}>
      <Text style={[styles.texto, { color: erro ? Cores.perigo : Cores.alerta }]}>{mensagem}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: Raio.sm, padding: Espaco.md },
  texto: { fontSize: Fonte.pequena, lineHeight: 20 },
});
