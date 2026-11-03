import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';

export type TipoEtiqueta = 'info' | 'alerta' | 'erro' | 'sucesso';

const ESTILO: Record<TipoEtiqueta, { cor: string; fundo: string }> = {
  info: { cor: Cores.primaria, fundo: Cores.fundoPrimaria },
  alerta: { cor: Cores.alerta, fundo: Cores.fundoAlerta },
  erro: { cor: Cores.perigo, fundo: Cores.fundoPerigo },
  sucesso: { cor: Cores.sucesso, fundo: Cores.fundoSucesso },
};

type Props = {
  texto: string;
  tipo?: TipoEtiqueta;
  icone?: ComponentProps<typeof Feather>['name'];
};

/** Selo curto de estado (ícone + texto), usado em campos e itens. */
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
  texto: { fontSize: Fonte.pequena - 1, fontWeight: '600' },
});
