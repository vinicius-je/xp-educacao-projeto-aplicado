import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Cores, Espaco, Fonte, Raio } from '@/constants/theme';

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
      {cartao ? <View style={styles.cartao}>{children}</View> : children}
    </View>
  );
}

const styles = StyleSheet.create({
  secao: { gap: Espaco.sm + Espaco.xs },
  cabecalho: { gap: 2 },
  titulo: { fontSize: Fonte.media, fontWeight: '600', color: Cores.texto },
  descricao: { fontSize: Fonte.pequena, color: Cores.textoSecundario },
  cartao: {
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
    padding: Espaco.md,
    gap: Espaco.md,
  },
});
