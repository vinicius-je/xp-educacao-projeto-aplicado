/**
 * Sistema de design do app: toda cor, espaçamento, tipografia, raio e sombra sai daqui.
 * Paleta "Fresh & Modern". Texto com contraste de 4,5:1 ou mais e elementos que não são
 * texto (ícones, contornos de campo, séries de gráfico) com 3:1 ou mais (WCAG 2.2 AA).
 */
import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Paleta base: #16A36A (principal) · #DDF5E7 (secundária) · #F7FAF7 (fundo) ·
 * #26352D (texto) · #FFB547 (acento) · #E8EFEB (bordas). Vermelho só para erro.
 * O verde principal tem 3,2:1 sobre branco: serve para ícone, gráfico e progresso, nunca
 * para texto. Botões e textos verdes usam o tom escuro `primaria` (5,2:1 com branco).
 */
export const Cores = {
  fundo: '#F7FAF7',
  superficie: '#FFFFFF',
  texto: '#26352D',
  textoSecundario: '#5B6B62',
  /** Contornos de cartões e divisores de lista (decorativos). */
  borda: '#E8EFEB',
  /** Contorno de campos editáveis: precisa de 3:1 contra o fundo do campo. */
  bordaCampo: '#7D8C84',
  /** Linhas de grade, esqueleto de carregamento e trilho das abas. */
  divisor: '#EEF3F0',

  /** Botões, links e textos verdes. */
  primaria: '#0E7C50',
  /** Botão primário pressionado e texto verde sobre `fundoPrimaria`. */
  primariaEscura: '#0A6140',
  /** @deprecated Temporário: use `primariaEscura`. */
  primariaPressionada: '#0A6140',
  textoPrimaria: '#FFFFFF',
  /** Verde claro (secundária): cartão de destaque, selos e realces. */
  fundoPrimaria: '#DDF5E7',
  /** Verde principal: só para o que não é texto (ícone ativo, série do gráfico, progresso). */
  destaque: '#16A36A',
  /** Âmbar: só como fundo ou contorno, com `texto` por cima. */
  acento: '#FFB547',
  /** @deprecated Temporário: use `fundoPrimaria`. */
  destaquePositivo: '#DDF5E7',

  perigo: '#B72818',
  fundoPerigo: '#FBE7E4',
  alerta: '#8A5300',
  /** Contorno do campo que a foto não trouxe: 3:1 sobre `fundoAlerta`. */
  bordaAlerta: '#B97A12',
  fundoAlerta: '#FFF4DE',
  sucesso: '#0A6140',
  fundoSucesso: '#DDF5E7',

  /** Visualizador de foto: fundo escuro destaca as bordas do cupom. */
  fundoFoto: '#0D1410',
  textoSobreFoto: '#FFFFFF',
  botaoSobreFoto: 'rgba(255,255,255,0.12)',
  botaoSobreFotoPressionado: 'rgba(255,255,255,0.24)',
  /** Véu claro sobre a foto durante a leitura, para a faixa aparecer. */
  veuFoto: 'rgba(255,255,255,0.25)',
  /** Faixa da animação de leitura (verde principal com transparência). */
  faixaLeitura: 'rgba(22,163,106,0.4)',
  faixaLeituraTransparente: 'rgba(22,163,106,0)',
} as const;

/**
 * Gráficos: uma série principal; o período anterior em tom neutro, sempre com legenda.
 * Sobre os cartões brancos: série 3,2:1 e comparação 3,5:1.
 */
export const CoresGrafico = {
  serie: Cores.destaque,
  serieAtiva: Cores.primaria,
  comparacao: Cores.bordaCampo,
  grade: Cores.divisor,
  eixo: Cores.textoSecundario,
  alta: Cores.perigo,
  queda: Cores.destaque,
  /** Preenchimento sob a linha: a série com transparência, sumindo até a base. */
  areaInicio: 'rgba(22,163,106,0.18)',
  areaFim: 'rgba(22,163,106,0)',
  /** Esqueleto de carregamento. */
  esqueleto: Cores.divisor,
  brilhoEsqueleto: 'rgba(255,255,255,0.7)',
} as const;

/** Escala em múltiplos de 4. */
export const Espaco = {
  xs: 4,
  sm: 8,
  /** Entre elementos de um mesmo grupo (botões empilhados, rótulo e campo). */
  md: 16,
  /** Entre seções. */
  lg: 24,
  xl: 32,
  /** Margem lateral das telas. */
  tela: 20,
} as const;

export const Raio = {
  sm: 10,
  md: 12,
  lg: 16,
  pilula: 999,
} as const;

/**
 * Inter, carregada em `src/app/_layout.tsx`. No Android cada peso é um arquivo:
 * escolha o peso pela família, nunca por `fontWeight`.
 */
export const Familia = {
  regular: 'Inter_400Regular',
  media: 'Inter_500Medium',
  seminegrito: 'Inter_600SemiBold',
  negrito: 'Inter_700Bold',
} as const;

/** @deprecated Temporário: use os presets de `Tipo`. */
export const Fonte = {
  pequena: 14,
  normal: 16,
  media: 18,
  titulo: 24,
  tituloTela: 26,
} as const;

/** Números alinhados em colunas (valores, totais, porcentagens). */
const NUMEROS: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Escala tipográfica. Para outro peso no mesmo tamanho, espalhe o preset e troque só a
 * família: `{ ...Tipo.corpo, fontFamily: Familia.seminegrito }`.
 */
export const Tipo = {
  /** Título principal da tela. */
  tituloTela: { fontFamily: Familia.negrito, fontSize: 26, lineHeight: 32 },
  /** Título de seção e títulos de destaque. */
  tituloSecao: { fontFamily: Familia.seminegrito, fontSize: 18, lineHeight: 24 },
  /** Título de cartão. */
  tituloCartao: { fontFamily: Familia.seminegrito, fontSize: 16, lineHeight: 22 },
  /** Texto corrido e valor dos campos. */
  corpo: { fontFamily: Familia.regular, fontSize: 16, lineHeight: 24 },
  /** Rótulos de campo, descrições e mensagens. */
  rotulo: { fontFamily: Familia.regular, fontSize: 14, lineHeight: 20 },
  /** Textos auxiliares: referências, datas, selos. */
  auxiliar: { fontFamily: Familia.regular, fontSize: 13, lineHeight: 18 },
  /** Eixos de gráfico e rótulos da barra de abas. */
  legenda: { fontFamily: Familia.media, fontSize: 12, lineHeight: 16, ...NUMEROS },
  botao: { fontFamily: Familia.seminegrito, fontSize: 16, lineHeight: 20 },
  /** Valor financeiro dos indicadores. */
  valor: { fontFamily: Familia.negrito, fontSize: 20, lineHeight: 26, ...NUMEROS },
  /** O valor principal da tela (total gasto). */
  valorDestaque: { fontFamily: Familia.negrito, fontSize: 32, lineHeight: 38, ...NUMEROS },
  numeros: NUMEROS,
} satisfies Record<string, TextStyle>;

export const Sombra = {
  /** Discreta: separa o cartão branco do fundo claro sem chamar atenção. */
  cartao: { boxShadow: '0px 1px 3px rgba(38, 53, 45, 0.08)' },
  /** O que flutua sobre o conteúdo (toast). */
  flutuante: { boxShadow: '0px 4px 12px rgba(38, 53, 45, 0.08)' },
} satisfies Record<string, ViewStyle>;

/** Durações curtas: animação só para explicar mudança de estado. */
export const Duracao = {
  rapida: 150,
  normal: 200,
} as const;

/** Área mínima de toque recomendada (Material/Android). */
export const ALTURA_TOQUE = 48;
