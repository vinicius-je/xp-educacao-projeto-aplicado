import { formatarNumeroBR } from '@/utils/numero';

/** Gasto maior é ruim (alta); menor é bom (queda). A cor e o ícone ficam com quem desenha. */
export type SentidoVariacao = 'alta' | 'queda' | 'neutro';

export type Variacao = {
  /** Texto curto do selo: "+25,0%", "−12,5%", "Igual". */
  texto: string;
  /** Frase para o leitor de tela: "25,0% a mais". */
  leitura: string;
  sentido: SentidoVariacao;
};

/** Variação percentual contra o período anterior; positivo = gastou mais. */
export function descreverVariacao(pct: number | null): Variacao {
  if (pct === null) {
    return { texto: 'Sem comparação', leitura: 'Sem gasto para comparar', sentido: 'neutro' };
  }
  const valor = `${formatarNumeroBR(Math.abs(pct), 1, 1)}%`;
  if (pct > 0) return { texto: `+${valor}`, leitura: `${valor} a mais`, sentido: 'alta' };
  if (pct < 0) return { texto: `−${valor}`, leitura: `${valor} a menos`, sentido: 'queda' };
  return { texto: 'Igual', leitura: 'Igual', sentido: 'neutro' };
}
