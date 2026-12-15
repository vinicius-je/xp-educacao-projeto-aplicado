/**
 * Gráficos da tela de gastos: montam título, resumo acessível e tabela a partir dos
 * dados do dashboard. O desenho fica com `Graficos`; o cartão, com `PainelGrafico`.
 */
import { GraficoBarras, GraficoLinha } from '@/components/dashboard/Graficos';
import { PainelGrafico } from '@/components/dashboard/PainelGrafico';
import { mesCurto, mesPorExtenso } from '@/dashboard/periodo';
import type { DadosDashboard } from '@/dashboard/useDashboard';
import { formatarMoeda } from '@/utils/numero';

export function GraficoMensal({ mensal }: { mensal: DadosDashboard['mensal'] }) {
  if (mensal.length === 0) return null;
  const maior = mensal.reduce((a, b) => (b.total > a.total ? b : a));
  const atual = mensal[mensal.length - 1];
  const resumo =
    `Gasto por mês, de ${mesPorExtenso(mensal[0].mes)} a ${mesPorExtenso(atual.mes)}. ` +
    (maior.total > 0
      ? `Maior gasto em ${mesPorExtenso(maior.mes)}: ${formatarMoeda(maior.total)}. `
      : 'Sem gastos no período. ') +
    `${mesPorExtenso(atual.mes)}: ${formatarMoeda(atual.total)}.`;

  return (
    <PainelGrafico
      titulo="Gasto por mês"
      descricao={`Últimos ${mensal.length} meses · toque nas barras`}
      resumo={resumo}
      tabela={mensal.map((m) => ({ rotulo: mesPorExtenso(m.mes), valor: formatarMoeda(m.total) }))}>
      <GraficoBarras
        nomeSerie="Gasto"
        dados={mensal.map((m) => ({ rotulo: mesCurto(m.mes), valor: m.total }))}
      />
    </PainelGrafico>
  );
}

export function GraficoAcumulado({ diaria }: { diaria: DadosDashboard['diaria'] }) {
  const { atual, anterior } = diaria;
  const ultimoDia = atual.dias[atual.dias.length - 1];
  if (!ultimoDia) return null;
  // Mesmo dia no mês anterior (ou o último dia dele, se for mais curto)
  const referencia = anterior.dias[Math.min(ultimoDia.dia, anterior.dias.length) - 1];
  const comparacao = referencia
    ? `${mesPorExtenso(anterior.mes)} até o dia ${referencia.dia}: ${formatarMoeda(referencia.acumulado)}`
    : undefined;

  return (
    <PainelGrafico
      titulo={`Acumulado em ${mesPorExtenso(atual.mes)}`}
      descricao={comparacao}
      resumo={
        `Gasto acumulado em ${mesPorExtenso(atual.mes)} até o dia ${ultimoDia.dia}: ` +
        `${formatarMoeda(ultimoDia.acumulado)}.` +
        (comparacao ? ` ${comparacao}.` : '')
      }
      tabela={atual.dias.map((d) => ({ rotulo: `Dia ${d.dia}`, valor: formatarMoeda(d.acumulado) }))}>
      <GraficoLinha
        dados={atual.dias.map((d) => ({ x: d.dia, y: d.acumulado }))}
        rotuloX={(dia) => `dia ${dia}`}
      />
    </PainelGrafico>
  );
}
