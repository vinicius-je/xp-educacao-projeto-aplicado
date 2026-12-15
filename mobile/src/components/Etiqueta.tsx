import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Cores, Espaco, Familia, Raio, Tipo } from '@/constants/theme';

export type TipoEtiqueta = 'info' | 'alerta' | 'erro' | 'sucesso' | 'neutro';

/** Um tipo novo é só uma entrada a mais aqui. Todos os pares têm 4,5:1 ou mais. */
const ESTILO: Record<TipoEtiqueta, { cor: string; fundo: string }> = {
  info: { cor: Cores.primariaEscura, fundo: Cores.fundoPrimaria },
  alerta: { cor: Cores.alerta, fundo: Cores.fundoAlerta },
  erro: { cor: Cores.perigo, fundo: Cores.fundoPerigo },
  sucesso: { cor: Cores.sucesso, fundo: Cores.fundoSucesso },
  neutro: { cor: Cores.textoSecundario, fundo: Cores.divisor },
};

type Props = {
  texto: string;
  tipo?: TipoEtiqueta;
  /** Ícone junto do texto: a cor nunca é o único sinal do estado. */
  icone?: ComponentProps<typeof Feather>['name'];
};

/** Selo curto de estado (ícone + texto). O único selo do app: campos, itens e variações. */
export function Etiqueta({ texto, tipo = 'info', icone }: Props) {
  const { cor, fundo } = ESTILO[tipo];
  return (
    <View style={[styles.container, { backgroundColor: fundo }]}>
      {icone ? <Feather name={icone} size={12} color={cor} /> : null}
      <Text style={[styles.texto, { color: cor }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: Espaco.xs,
    paddingHorizontal: Espaco.sm,
    paddingVertical: 2,
    borderRadius: Raio.pilula,
  },
  texto: { ...Tipo.auxiliar, ...Tipo.numeros, fontFamily: Familia.seminegrito },
});
