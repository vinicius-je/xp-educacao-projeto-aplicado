import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Cartao } from '@/components/Cartao';
import { Cores, Espaco, Tipo } from '@/constants/theme';

type Props = {
  titulo: string;
  descricao?: string;
  /** Conteúdo dentro de um cartão branco (campos). Sem ele, fica solto (listas). */
  cartao?: boolean;
  children: ReactNode;
};

/** Grupo lógico de campos com título de seção. */
export function Secao({ titulo, descricao, cartao = false, children }: Props) {
  return (
    <View style={styles.secao}>
      <View style={styles.cabecalho}>
        <Text style={styles.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {descricao ? <Text style={styles.descricao}>{descricao}</Text> : null}
      </View>
      {cartao ? <Cartao estilo={styles.cartao}>{children}</Cartao> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: Espaco.sm + Espaco.xs },
  cabecalho: { gap: 2 },
  titulo: { ...Tipo.tituloSecao, color: Cores.texto },
  descricao: { ...Tipo.rotulo, color: Cores.textoSecundario },
  cartao: { gap: Espaco.md },
});
