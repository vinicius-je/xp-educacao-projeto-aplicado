import { StyleSheet, View, type ViewStyle } from 'react-native';

import { Shimmer } from '@/components/ui/Shimmer/Shimmer';
import { CoresGrafico, Espaco, Raio } from '@/constants/theme';

function Bloco({ estilo }: { estilo: ViewStyle }) {
  return (
    <Shimmer
      isLoading
      preset="custom"
      shimmerColors={['transparent', CoresGrafico.brilhoEsqueleto, 'transparent']}
      style={{ ...styles.bloco, ...estilo }}
    />
  );
}

/** Forma da tela enquanto os dados carregam pela primeira vez. */
export function EsqueletoDashboard() {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Carregando os gastos"
      style={styles.container}>
      {/* Mesma forma do painel: total, três indicadores, gráfico mensal e "Ver detalhes" */}
      <Bloco estilo={styles.cartaoGrande} />
      <View style={styles.grade}>
        <Bloco estilo={styles.cartao} />
        <Bloco estilo={styles.cartao} />
        <Bloco estilo={styles.cartao} />
      </View>
      <Bloco estilo={styles.grafico} />
      <Bloco estilo={styles.detalhes} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Espaco.md },
  bloco: { borderRadius: Raio.md, backgroundColor: CoresGrafico.esqueleto },
  cartaoGrande: { height: 156 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: Espaco.md },
  cartao: { height: 88, flexGrow: 1, flexBasis: '45%' },
  grafico: { height: 300 },
  detalhes: { height: 64 },
});
