import { descreverVariacao } from '@/components/dashboard/CartaoIndicador';
import { formatarEixoMoeda } from '@/components/dashboard/Graficos';
import { dataCurta, dataISO, mesCurto, mesPorExtenso, periodoDoFiltro } from '@/dashboard/periodo';

jest.mock('@/components/ui/bar-chart', () => ({ BarChart: {} }));
jest.mock('@/components/ui/line-chart', () => ({ LineChart: {} }));

describe('periodoDoFiltro', () => {
  const hoje = new Date(2026, 10, 3); // 3 de novembro

  it.each([
    ['mes', '2026-11-01'],
    ['3m', '2026-09-01'],
    ['12m', '2025-12-01'],
  ] as const)('%s começa no dia 1 do mês certo e termina hoje', (filtro, inicio) => {
    expect(periodoDoFiltro(filtro, hoje)).toEqual({ inicio, fim: '2026-11-03' });
  });

  it('atravessa a virada do ano', () => {
    expect(periodoDoFiltro('3m', new Date(2026, 0, 15))).toEqual({
      inicio: '2025-11-01',
      fim: '2026-01-15',
    });
  });

  it('usa a data local do aparelho', () => {
    expect(dataISO(new Date(2026, 2, 9, 23, 59))).toBe('2026-03-09');
  });
});

it('formata datas e meses em português', () => {
  expect(dataCurta('2026-10-03')).toBe('03/10');
  expect(mesCurto('2026-11')).toBe('nov');
  expect(mesPorExtenso('2026-03')).toBe('março de 2026');
});

it('eixo em reais sem centavos', () => {
  expect(formatarEixoMoeda(80)).toBe('R$ 80');
  expect(formatarEixoMoeda(1250)).toBe('R$ 1,3 mil');
});

describe('descreverVariacao', () => {
  it('gasto maior: vermelho, seta para cima e sinal de mais', () => {
    expect(descreverVariacao(25)).toMatchObject({ texto: '+25,0%', leitura: '25,0% a mais', icone: 'arrow-up-right' });
  });

  it('gasto menor: seta para baixo e sinal de menos', () => {
    expect(descreverVariacao(-12.5)).toMatchObject({ texto: '−12,5%', leitura: '12,5% a menos', icone: 'arrow-down-right' });
  });

  it('sem período anterior para comparar', () => {
    expect(descreverVariacao(null).texto).toBe('Sem comparação');
    expect(descreverVariacao(0).texto).toBe('Igual');
  });
});
