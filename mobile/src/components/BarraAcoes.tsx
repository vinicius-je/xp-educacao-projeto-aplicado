import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Cores, Espaco } from '@/constants/theme';

/**
 * Barra fixa no rodapé com as ações da tela, ao alcance do polegar.
 * A ação principal vem primeiro; a safe area fica com a tela.
 */
export function BarraAcoes({ children }: { children: ReactNode }) {
  return <View style={styles.barra}>{children}</View>;
}

const styles = StyleSheet.create({
  barra: {
    paddingHorizontal: Espaco.tela,
    paddingVertical: Espaco.md,
    gap: Espaco.sm,
    backgroundColor: Cores.superficie,
    borderTopWidth: 1,
    borderTopColor: Cores.borda,
  },
});
