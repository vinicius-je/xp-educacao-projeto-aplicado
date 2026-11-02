/**
 * Converte texto digitado no formato brasileiro em número.
 * "1.234,56" -> 1234.56 | "5,98" -> 5.98 | "R$ 6,00" -> 6 | "5.98" -> 5.98
 * Sem vírgula, o ponto é tratado como separador decimal ("1.5" -> 1.5).
 * Retorna null para texto vazio ou inválido.
 */
export function parseNumeroBR(valor: string): number | null {
  const limpo = valor.trim().replace(/^R\$/i, '').replace(/\s/g, '');
  if (!limpo) return null;

  const normalizado = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : limpo;

  if (!/^-?\d+(\.\d+)?$/.test(normalizado)) return null;
  return Number(normalizado);
}

/**
 * Formata número com vírgula decimal, mantendo entre `minCasas` e `maxCasas` casas.
 * formatarNumeroBR(6, 2, 2) -> "6,00" | formatarNumeroBR(0.176, 0, 3) -> "0,176"
 */
export function formatarNumeroBR(
  valor: number | null | undefined,
  minCasas = 0,
  maxCasas = 3,
): string {
  if (valor == null || !Number.isFinite(valor)) return '';

  const [inteiro, decimais = ''] = valor.toFixed(maxCasas).split('.');
  let casas = decimais.replace(/0+$/, '');
  if (casas.length < minCasas) casas = casas.padEnd(minCasas, '0');

  return casas ? `${inteiro},${casas}` : inteiro;
}

export function formatarMoeda(valor: number): string {
  return `R$ ${formatarNumeroBR(valor, 2, 2)}`;
}

export function arredondarCentavos(valor: number): number {
  return Math.round(valor * 100) / 100;
}
