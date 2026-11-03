/**
 * Sistema de design do app: toda cor, espaçamento, fonte e raio sai daqui.
 * Pares de texto/fundo com contraste de 4,5:1 ou mais (WCAG AA).
 */
/**
 * Paleta base: #AEC262 · #B72818 · #9E917A · #563F2D · #F2F2F2 · #0D0D0D.
 * Os demais tons complementam a base para texto legível, bordas e estados (sucesso, alerta).
 */
export const Cores = {
  fundo: '#F2F2F2',
  superficie: '#FFFFFF',
  texto: '#0D0D0D',
  textoSecundario: '#5E554A',
  /** Divisores e contornos de cartões (decorativos). */
  borda: '#D6D0C7',
  /** Contorno de campos editáveis: precisa de 3:1 contra o fundo do campo. */
  bordaCampo: '#8C8273',
  divisor: '#E8E3DC',

  primaria: '#563F2D',
  primariaPressionada: '#3E2C1F',
  textoPrimaria: '#FFFFFF',
  fundoPrimaria: '#EFE8E1',

  perigo: '#B72818',
  fundoPerigo: '#F8E4E1',
  alerta: '#8A5A00',
  bordaAlerta: '#D9A21B',
  fundoAlerta: '#FFF6DB',
  sucesso: '#4A5A16',
  fundoSucesso: '#EEF3DC',
  /** Verde da paleta: só como fundo, com texto `texto` por cima (nunca como texto). */
  destaquePositivo: '#AEC262',

  /** Visualizador de foto: fundo escuro destaca as bordas do cupom. */
  fundoFoto: '#0D0D0D',
  textoSobreFoto: '#FFFFFF',
  botaoSobreFoto: 'rgba(255,255,255,0.12)',
  botaoSobreFotoPressionado: 'rgba(255,255,255,0.24)',
  /** Faixa da animação de leitura (primária com transparência). */
  faixaLeitura: 'rgba(86,63,45,0.4)',
  faixaLeituraTransparente: 'rgba(86,63,45,0)',
} as const;

/**
 * Gráficos: uma série principal; o período anterior em tom neutro, sempre com legenda.
 * Sobre os cartões brancos: série 9,8:1 e comparação 3,1:1.
 */
export const CoresGrafico = {
  serie: Cores.primaria,
  serieAtiva: Cores.primariaPressionada,
  comparacao: '#9E917A',
  grade: Cores.divisor,
  eixo: Cores.textoSecundario,
  alta: Cores.perigo,
  queda: Cores.destaquePositivo,
  /** Preenchimento sob a linha: a série com transparência, sumindo até a base. */
  areaInicio: 'rgba(86,63,45,0.18)',
  areaFim: 'rgba(86,63,45,0)',
  /** Esqueleto de carregamento. */
  esqueleto: Cores.divisor,
  brilhoEsqueleto: 'rgba(255,255,255,0.7)',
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
