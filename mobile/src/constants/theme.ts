/**
 * Sistema de design do app: toda cor, espaçamento, fonte e raio sai daqui.
 * Contraste dos pares texto/fundo abaixo fica acima de 4,5:1 (WCAG AA).
 */
export const Cores = {
  fundo: '#F5F6F8',
  superficie: '#FFFFFF',
  texto: '#16181D',
  textoSecundario: '#5E6572',
  borda: '#DDE1E7',
  divisor: '#EDEFF2',

  primaria: '#1663D6',
  primariaPressionada: '#0F4FB0',
  textoPrimaria: '#FFFFFF',
  fundoPrimaria: '#EAF1FD',

  perigo: '#C62828',
  fundoPerigo: '#FDECEC',
  alerta: '#8A5A00',
  bordaAlerta: '#E0A100',
  fundoAlerta: '#FFF6DB',
  sucesso: '#1B7F3B',
  fundoSucesso: '#E8F5EC',

  /** Visualizador de foto: fundo escuro destaca as bordas do cupom. */
  fundoFoto: '#0E1014',
  textoSobreFoto: '#FFFFFF',
  botaoSobreFoto: 'rgba(255,255,255,0.12)',
  botaoSobreFotoPressionado: 'rgba(255,255,255,0.24)',
} as const;

/** Escala em múltiplos de 4. */
export const Espaco = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  /** Margem lateral das telas. */
  tela: 20,
} as const;

export const Raio = {
  sm: 8,
  md: 12,
  lg: 16,
  pilula: 999,
} as const;

export const Fonte = {
  /** Rótulos, mensagens de campo e textos auxiliares. */
  pequena: 14,
  /** Valor dos campos e texto corrido. */
  normal: 16,
  /** Título de seção. */
  media: 18,
  titulo: 24,
  /** Título principal da tela. */
  tituloTela: 26,
} as const;

/** Durações curtas: animação só para explicar mudança de estado. */
export const Duracao = {
  rapida: 150,
  normal: 200,
} as const;

/** Área mínima de toque recomendada (Material/Android). */
export const ALTURA_TOQUE = 48;
