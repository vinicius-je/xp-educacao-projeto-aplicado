export const Cores = {
  fundo: '#F5F6F8',
  superficie: '#FFFFFF',
  texto: '#16181D',
  textoSecundario: '#5E6572',
  borda: '#DDE1E7',
  primaria: '#1663D6',
  primariaPressionada: '#0F4FB0',
  textoPrimaria: '#FFFFFF',
  perigo: '#C62828',
  fundoPerigo: '#FDECEC',
  alerta: '#8A5A00',
  fundoAlerta: '#FFF6DB',
  sucesso: '#1B7F3B',
} as const;

export const Espaco = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Raio = {
  sm: 8,
  md: 12,
  lg: 16,
} as const;

export const Fonte = {
  pequena: 13,
  normal: 16,
  media: 18,
  titulo: 22,
} as const;

/** Área mínima de toque recomendada (Material/Android). */
export const ALTURA_TOQUE = 48;
