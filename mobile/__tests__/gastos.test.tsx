import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ApiError } from '@/api/client';
import {
  buscarEvolucaoDiaria,
  buscarEvolucaoMensal,
  buscarRankingProdutos,
  buscarResumo,
  buscarVariacaoPrecos,
  type Resumo,
} from '@/api/dashboard';
import GastosScreen from '@/app/(tabs)/gastos';
import { periodoDoFiltro } from '@/dashboard/periodo';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    router: { navigate: jest.fn() },
    // Na tela de teste, a aba está sempre em foco
    useFocusEffect: (efeito: () => void | (() => void)) => useEffect(efeito, [efeito]),
  };
});
jest.mock('@/api/dashboard', () => ({
  buscarResumo: jest.fn(),
  buscarEvolucaoMensal: jest.fn(),
  buscarEvolucaoDiaria: jest.fn(),
  buscarRankingProdutos: jest.fn(),
  buscarVariacaoPrecos: jest.fn(),
}));
// Os gráficos desenham com Skia, que não roda no Jest; o resumo acessível e a tabela são testados
jest.mock('@/components/dashboard/Graficos', () => ({
  GraficoBarras: () => null,
  GraficoLinha: () => null,
}));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const RESUMO: Resumo = {
  inicio: '2026-11-01',
  fim: '2026-11-03',
  qtd_notas: 2,
  total_gasto: 20.5,
  ticket_medio: 10.25,
  total_descontos: 4.5,
  periodo_anterior: { inicio: '2026-10-01', fim: '2026-10-03', qtd_notas: 1, total_gasto: 16.4 },
  variacao_total_pct: 25,
  projecao_mes: 205,
};

function respostas(resumo: Resumo = RESUMO) {
  jest.mocked(buscarResumo).mockResolvedValue(resumo);
  jest.mocked(buscarEvolucaoMensal).mockResolvedValue([
    { mes: '2026-10', total: 16.4, qtd_notas: 1 },
    { mes: '2026-11', total: 20.5, qtd_notas: 2 },
  ]);
  jest.mocked(buscarEvolucaoDiaria).mockResolvedValue({
    atual: {
      mes: '2026-11',
      total: 20.5,
      dias: [
        { dia: 1, total: 0, acumulado: 0 },
        { dia: 2, total: 8, acumulado: 8 },
        { dia: 3, total: 12.5, acumulado: 20.5 },
      ],
    },
    anterior: {
      mes: '2026-10',
      total: 16.4,
      dias: [
        { dia: 1, total: 0, acumulado: 0 },
        { dia: 2, total: 0, acumulado: 0 },
        { dia: 3, total: 16.4, acumulado: 16.4 },
      ],
    },
  });
  jest.mocked(buscarRankingProdutos).mockResolvedValue([
    { produto_id: 1, nome: 'BISC CHOC', total_gasto: 11.5, compras: 2, ultima_compra: '2026-11-03' },
  ]);
  jest.mocked(buscarVariacaoPrecos).mockResolvedValue([
    {
      produto_id: 2,
      nome: 'LEITE INTEGRAL 1L',
      unidade: 'UN',
      preco_inicial: 4,
      data_inicial: '2026-11-01',
      preco_atual: 5,
      data_atual: '2026-11-03',
      variacao_pct: 25,
    },
  ]);
}

beforeEach(() => {
  jest.clearAllMocks();
  respostas();
});

it('mostra os indicadores, os gráficos e as listas do mês', async () => {
  await render(<GastosScreen />);

  expect(await screen.findByLabelText(/^Total gasto: R\$ 20,50\. 25,0% a mais vs 01\/10 a 03\/10/)).toBeOnTheScreen();
  expect(screen.getByText('Previsão para o mês: R$ 205,00')).toBeOnTheScreen();
  expect(screen.getByText('R$ 10,25')).toBeOnTheScreen();
  expect(screen.getByText('18,0% do valor bruto')).toBeOnTheScreen(); // 4,50 / (20,50 + 4,50)
  expect(screen.getByLabelText(/^Gasto por mês, de outubro de 2026 a novembro de 2026/)).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Ver detalhes' }));

  expect(screen.getByText('outubro de 2026 até o dia 3: R$ 16,40')).toBeOnTheScreen();
  expect(screen.getByLabelText('1º, BISC CHOC: R$ 11,50 em 2 compras')).toBeOnTheScreen();
  expect(screen.getByLabelText(/^LEITE INTEGRAL 1L \(UN\): de R\$ 4,00 em 01\/11 para R\$ 5,00/)).toBeOnTheScreen();

  expect(buscarResumo).toHaveBeenCalledWith(periodoDoFiltro('mes'), expect.anything());
});

it('abre a tela enxuta: acumulado, produtos e preços ficam em "Ver detalhes"', async () => {
  await render(<GastosScreen />);
  const detalhes = await screen.findByRole('button', { name: 'Ver detalhes' });

  expect(detalhes).toBeCollapsed();
  expect(screen.queryByText('Produtos com mais gasto')).toBeNull();
  expect(screen.queryByText('Preços que mudaram')).toBeNull();

  await fireEvent.press(detalhes);
  expect(screen.getByText('Produtos com mais gasto')).toBeOnTheScreen();
  expect(screen.getByText('Preços que mudaram')).toBeOnTheScreen();

  const ocultar = screen.getByRole('button', { name: 'Ocultar detalhes' });
  expect(ocultar).toBeExpanded();
  await fireEvent.press(ocultar);
  expect(screen.queryByText('Produtos com mais gasto')).toBeNull();
});

it('mostra os dados do gráfico em tabela', async () => {
  await render(<GastosScreen />);

  await fireEvent.press(await screen.findByRole('button', { name: 'Ver Gasto por mês em tabela' }));

  expect(screen.getByLabelText('novembro de 2026: R$ 20,50')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: 'Ver Gasto por mês em gráfico' })).toBeOnTheScreen();
});

it('troca o período pelas abas', async () => {
  await render(<GastosScreen />);
  await screen.findByText('Total gasto');

  await fireEvent.press(screen.getByRole('tab', { name: '3 meses' }));

  expect(buscarResumo).toHaveBeenLastCalledWith(periodoDoFiltro('3m'), expect.anything());
  // Com 3 meses, o gráfico mensal continua com pelo menos 6
  expect(buscarEvolucaoMensal).toHaveBeenLastCalledWith(6, expect.anything());
});

it('sem notas no período, convida a enviar uma', async () => {
  respostas({ ...RESUMO, qtd_notas: 0, total_gasto: 0, ticket_medio: 0, total_descontos: 0 });
  await render(<GastosScreen />);

  expect(await screen.findByText('Nenhuma nota neste período')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Enviar nota' }));
  expect(router.navigate).toHaveBeenCalledWith('/');
});

it('mostra o erro e tenta de novo', async () => {
  jest.mocked(buscarResumo).mockRejectedValueOnce(new ApiError(null, 'Sem conexão com o servidor.'));
  await render(<GastosScreen />);

  expect(await screen.findByText('Sem conexão com o servidor.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar novamente' }));

  expect(await screen.findByText('Total gasto')).toBeOnTheScreen();
  expect(screen.queryByText('Sem conexão com o servidor.')).toBeNull();
});
