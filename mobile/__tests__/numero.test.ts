import { arredondarCentavos, formatarMoeda, formatarNumeroBR, parseNumeroBR } from '@/utils/numero';

describe('parseNumeroBR', () => {
  it.each([
    ['5,98', 5.98],
    ['1.234,56', 1234.56],
    ['R$ 6,00', 6],
    ['0,176', 0.176],
    ['5.98', 5.98],
    ['  10 ', 10],
    ['-1,10', -1.1],
  ])('%s -> %s', (texto, esperado) => {
    expect(parseNumeroBR(texto)).toBe(esperado);
  });

  it.each(['', '   ', 'abc', '1,2,3', '5,', ',5x'])('"%s" é inválido', (texto) => {
    expect(parseNumeroBR(texto)).toBeNull();
  });
});

describe('formatarNumeroBR', () => {
  it('formata dinheiro com 2 casas fixas', () => {
    expect(formatarNumeroBR(6, 2, 2)).toBe('6,00');
    expect(formatarNumeroBR(29.94, 2, 2)).toBe('29,94');
  });

  it('formata quantidade sem zeros sobrando', () => {
    expect(formatarNumeroBR(0.176, 0, 3)).toBe('0,176');
    expect(formatarNumeroBR(1, 0, 3)).toBe('1');
    expect(formatarNumeroBR(1.5, 0, 3)).toBe('1,5');
  });

  it('valor ausente vira texto vazio', () => {
    expect(formatarNumeroBR(null)).toBe('');
    expect(formatarNumeroBR(undefined)).toBe('');
    expect(formatarNumeroBR(Number.NaN)).toBe('');
  });

  it('ida e volta preserva o valor', () => {
    for (const valor of [0.176, 4.99, 1234.5, 10]) {
      expect(parseNumeroBR(formatarNumeroBR(valor, 0, 3))).toBe(valor);
    }
  });
});

it('formatarMoeda e arredondarCentavos', () => {
  expect(formatarMoeda(43)).toBe('R$ 43,00');
  expect(arredondarCentavos(0.1 + 0.2)).toBe(0.3);
});
