import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Cores, Espaco, Raio, Sombra, Tipo } from '@/constants/theme';

type Props = {
  titulo?: string;
  descricao?: string;
  /** Ação curta à direita do título (ex.: alternar gráfico/tabela). */
  acao?: ReactNode;
  /** Cartão principal da tela: fundo verde claro para puxar o olhar primeiro. */
  destaque?: boolean;
  /** Lê o cartão inteiro como um bloco só, com este rótulo. */
  rotuloAcessivel?: string;
  estilo?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Superfície padrão dos blocos de conteúdo: cabeçalho opcional e o conteúdo abaixo. */
export function Cartao({ titulo, descricao, acao, destaque, rotuloAcessivel, estilo, children }: Props) {
  const temCabecalho = Boolean(titulo || acao);
  return (
    <View
      accessible={rotuloAcessivel ? true : undefined}
      accessibilityLabel={rotuloAcessivel}
      style={[styles.cartao, destaque && styles.destaque, estilo]}>
      {temCabecalho ? (
        <View style={styles.cabecalho}>
          <View style={styles.titulos}>
            {titulo ? (
              <Text style={styles.titulo} accessibilityRole="header">
                {titulo}
              </Text>
            ) : null}
            {descricao ? <Text style={styles.descricao}>{descricao}</Text> : null}
          </View>
          {acao}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    gap: Espaco.sm,
    padding: Espaco.md,
    backgroundColor: Cores.superficie,
    borderRadius: Raio.md,
    borderWidth: 1,
    borderColor: Cores.borda,
    ...Sombra.cartao,
  },
  destaque: { backgroundColor: Cores.fundoPrimaria, borderColor: Cores.fundoPrimaria },
  cabecalho: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Espaco.sm },
  titulos: { flex: 1, gap: 2 },
  titulo: { ...Tipo.tituloCartao, color: Cores.texto },
  descricao: { ...Tipo.rotulo, color: Cores.textoSecundario },
});
