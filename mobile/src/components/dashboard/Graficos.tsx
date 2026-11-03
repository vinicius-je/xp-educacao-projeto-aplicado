/**
 * Gráficos do dashboard sobre os componentes da Reacticx (bar-chart e line-chart),
 * já com as cores e os formatos do app. Uma série por gráfico.
 */
import { StyleSheet, Text, View } from 'react-native';

import { BarChart } from '@/components/ui/bar-chart';
import { LineChart } from '@/components/ui/line-chart';
import { Cores, CoresGrafico, Espaco, Fonte, Raio } from '@/constants/theme';
import { formatarMoeda, formatarNumeroBR } from '@/utils/numero';

const ALTURA = 200;

/** Eixo em reais sem centavos: "R$ 80", "R$ 1,2 mil". */
export function formatarEixoMoeda(valor: number): string {
  if (Math.abs(valor) >= 1000) return `R$ ${formatarNumeroBR(valor / 1000, 0, 1)} mil`;
  return `R$ ${formatarNumeroBR(valor, 0, 0)}`;
}

type Barra = { rotulo: string; valor: number };

export function GraficoBarras({ dados, nomeSerie }: { dados: Barra[]; nomeSerie: string }) {
  const maximo = Math.max(...dados.map((d) => d.valor), 0);
  return (
    <BarChart.Root
      data={dados.map((d) => ({ label: d.rotulo, value: d.valor }))}
      // Sem gasto nenhum o eixo ainda precisa de uma escala
      maxY={maximo > 0 ? undefined : 10}
      leftInset={56}
      style={styles.grafico}>
      <BarChart.Grid color={CoresGrafico.grade} />
      <BarChart.Highlight color={Cores.fundoPrimaria} />
      <BarChart.Bars color={CoresGrafico.serie} activeColor={CoresGrafico.serieAtiva} radius={4} />
      <BarChart.YAxis format={formatarEixoMoeda} style={styles.eixo} />
      <BarChart.XAxis style={styles.eixo} activeStyle={styles.eixoAtivo} />
      <BarChart.Tooltip
        name={nomeSerie}
        format={(ponto) => formatarMoeda(ponto.value)}
        swatchColor={CoresGrafico.serie}
        style={styles.dica}
        labelStyle={styles.textoDica}
        nameStyle={styles.textoDica}
        valueStyle={styles.valorDica}
      />
    </BarChart.Root>
  );
}

type Ponto = { x: number; y: number };

/** Linha do gasto acumulado. Sem eixos na lib: o maior valor e os dias ficam em texto. */
export function GraficoLinha({ dados, rotuloX }: { dados: Ponto[]; rotuloX: (x: number) => string }) {
  if (dados.length < 2) {
    return <Text style={styles.semDados}>O gráfico aparece a partir do segundo dia do mês.</Text>;
  }
  const maximo = Math.max(...dados.map((p) => p.y));
  return (
    <View style={styles.linhaComEixos}>
      <Text style={styles.eixo}>{formatarMoeda(maximo)}</Text>
      <LineChart.Root data={dados} curve="linear" minY={0} maxY={maximo > 0 ? undefined : 10} style={styles.grafico}>
        <LineChart.Grid count={4} color={CoresGrafico.grade} />
        <LineChart.Area colors={[CoresGrafico.areaInicio, CoresGrafico.areaFim]} />
        <LineChart.Line color={CoresGrafico.serie} thickness={2} />
        <LineChart.Indicator color={CoresGrafico.serie} borderColor={Cores.superficie} pulsating={false} />
        <LineChart.Cursor
          color={CoresGrafico.serie}
          borderColor={Cores.superficie}
          showCrosshair
          crosshairColor={CoresGrafico.comparacao}
        />
        <LineChart.Tooltip
          format={(ponto) => `${rotuloX(ponto.x)}: ${formatarMoeda(ponto.y)}`}
          style={styles.dica}
          textStyle={styles.valorDica}
        />
      </LineChart.Root>
      <View style={styles.eixoX}>
        <Text style={styles.eixo}>{rotuloX(dados[0].x)}</Text>
        <Text style={styles.eixo}>{rotuloX(dados[dados.length - 1].x)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grafico: { height: ALTURA },
  linhaComEixos: { gap: Espaco.xs },
  eixo: { fontSize: 12, color: CoresGrafico.eixo, fontVariant: ['tabular-nums'] },
  eixoAtivo: { color: Cores.texto, fontWeight: '700' },
  eixoX: { flexDirection: 'row', justifyContent: 'space-between' },
  dica: {
    backgroundColor: Cores.texto,
    borderRadius: Raio.sm,
    paddingHorizontal: Espaco.sm + 2,
    paddingVertical: Espaco.xs + 2,
  },
  textoDica: { fontSize: 12, color: Cores.divisor },
  valorDica: { fontSize: Fonte.pequena, fontWeight: '700', color: Cores.superficie, fontVariant: ['tabular-nums'] },
  semDados: { fontSize: Fonte.pequena, color: Cores.textoSecundario, paddingVertical: Espaco.lg },
});
