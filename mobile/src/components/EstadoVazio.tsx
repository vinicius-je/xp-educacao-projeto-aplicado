import { Feather } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Cartao } from '@/components/Cartao';
import { Cores, Espaco, Tipo } from '@/constants/theme';

type Props = {
  icone: ComponentProps<typeof Feather>['name'];
  titulo: string;
  mensagem: string;
  /** O próximo passo, quando houver (ex.: botão "Enviar nota"). */
  acao?: ReactNode;
  estilo?: StyleProp<ViewStyle>;
};

/** Tela ou bloco sem conteúdo: diz o que falta e como resolver. */
export function EstadoVazio({ icone, titulo, mensagem, acao, estilo }: Props) {
  return (
    <Cartao estilo={[styles.cartao, estilo]}>
      <Feather name={icone} size={32} color={Cores.destaque} />
      <View style={styles.textos}>
        <Text style={styles.titulo}>{titulo}</Text>
        <Text style={styles.mensagem}>{mensagem}</Text>
      </View>
      {acao ? <View style={styles.acao}>{acao}</View> : null}
    </Cartao>
  );
}

const styles = StyleSheet.create({
  cartao: { alignItems: 'center', justifyContent: 'center', gap: Espaco.md, paddingVertical: Espaco.lg },
  textos: { gap: Espaco.xs, alignItems: 'center' },
  titulo: { ...Tipo.tituloSecao, color: Cores.texto, textAlign: 'center' },
  mensagem: { ...Tipo.corpo, color: Cores.textoSecundario, textAlign: 'center' },
  acao: { alignSelf: 'stretch' },
});
