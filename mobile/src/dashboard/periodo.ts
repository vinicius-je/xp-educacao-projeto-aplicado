import type { Periodo } from '@/api/dashboard';

export type FiltroPeriodo = 'mes' | '3m' | '12m';

export const FILTROS: { valor: FiltroPeriodo; rotulo: string; meses: number }[] = [
  { valor: 'mes', rotulo: 'Este mês', meses: 1 },
  { valor: '3m', rotulo: '3 meses', meses: 3 },
  { valor: '12m', rotulo: '12 meses', meses: 12 },
];

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/** Data local (do aparelho) em AAAA-MM-DD. */
export function dataISO(data: Date): string {
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${data.getFullYear()}-${mes}-${dia}`;
}

/** Do dia 1 do mês que começa o filtro até hoje. "3 meses" em novembro = 1º/set a hoje. */
export function periodoDoFiltro(filtro: FiltroPeriodo, hoje: Date = new Date()): Periodo {
  const { meses } = FILTROS.find((f) => f.valor === filtro) ?? FILTROS[0];
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth() - (meses - 1), 1);
  return { inicio: dataISO(inicio), fim: dataISO(hoje) };
}

/** "2026-10-03" -> "03/10". */
export function dataCurta(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

/** "2026-11" -> "nov". */
export function mesCurto(anoMes: string): string {
  return MESES_CURTOS[Number(anoMes.split('-')[1]) - 1] ?? anoMes;
}

/** "2026-11" -> "novembro de 2026". */
export function mesPorExtenso(anoMes: string): string {
  const [ano, mes] = anoMes.split('-');
  return `${MESES[Number(mes) - 1] ?? mes} de ${ano}`;
}
