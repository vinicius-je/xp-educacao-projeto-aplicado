import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ApiError } from '@/api/client';
import { confirmarNota, type NotaResponse } from '@/api/notas';
import RevisaoScreen from '@/app/revisao';
import { notificar, notificarSucesso } from '@/components/notificar';
import { useNotaStore } from '@/nota/store';

jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn(), back: jest.fn() },
  usePreventRemove: jest.fn(() => jest.fn()),
  Redirect: () => null,
  Stack: { Screen: () => null },
}));
jest.mock('@/api/notas', () => ({ confirmarNota: jest.fn() }));
jest.mock('@/components/notificar', () => ({ notificar: jest.fn(), notificarSucesso: jest.fn() }));
jest.mock('react-native-safe-area-context', () =>
  jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

const confirmarNotaMock = jest.mocked(confirmarNota);
const IMAGEM_ID = 'b'.repeat(32) + '.jpg';

const NOTA: NotaResponse = {
  empresa: 'EMPRESA TESTE',
  data: '28/03/2018',
  itens: [
    { produto: 'MONSTER', quantidade: 1, unidade: 'UN', preco_unitario: 8, valor_total: 8 },
    { produto: 'SUNDAE', quantidade: 1, unidade: 'UN', preco_unitario: 6.5, valor_total: 6.5 },
  ],
  valor_total: 14.5,
  desconto: 0,
  imagem_id: IMAGEM_ID,
};

function renderizar(nota: NotaResponse = NOTA) {
  useNotaStore.setState({ nota, imagem: { uri: 'file://nota.jpg', largura: 1, altura: 1 } });
  return render(<RevisaoScreen />);
}

/** Abre o item no accordion tocando na linha de resumo. */
async function abrirItem(numero: number) {
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^Item ${numero}:`) }));
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

it('mostra os dados extraídos com os itens resumidos', async () => {
  await renderizar();

  expect(screen.getByText('Revise os dados')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('EMPRESA TESTE')).toBeOnTheScreen();
  expect(screen.getByText('Itens (2)')).toBeOnTheScreen();
  expect(screen.getByText('MONSTER')).toBeOnTheScreen();
  expect(screen.getByText('1 UN × R$ 6,50')).toBeOnTheScreen();
  expect(screen.getByText('R$ 14,50')).toBeOnTheScreen();
  // Itens sem pendência começam fechados
  expect(screen.queryByLabelText('Preço unitário do item 2')).toBeNull();

  await abrirItem(2);

  expect(screen.getByLabelText('Preço unitário do item 2')).toHaveDisplayValue('6,50');
  expect(screen.getByLabelText('Quantidade do item 2')).toHaveDisplayValue('1');
});

it('edita, remove e adiciona itens e salva o payload esperado', async () => {
  confirmarNotaMock.mockResolvedValue({ id: 1, data: '2018-03-28', valor_total: 13, desconto: 1, itens: [] });
  await renderizar();

  await abrirItem(1);
  await fireEvent.changeText(screen.getByLabelText('Produto do item 1'), 'MONSTER ENERGY');
  await abrirItem(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Remover item 2' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Adicionar item' }));
  // O item novo já abre para edição
  await fireEvent.changeText(screen.getByLabelText('Produto do item 2'), 'banana');
  await fireEvent.changeText(screen.getByLabelText('Quantidade do item 2'), '0,5');
  await fireEvent.changeText(screen.getByLabelText('Unidade do item 2'), 'kg');
  await fireEvent.changeText(screen.getByLabelText('Preço unitário do item 2'), '12');
  await fireEvent.changeText(screen.getByLabelText('Valor total do item 2'), '6,00');
  await fireEvent.changeText(screen.getByLabelText('Desconto (R$)'), '1,00');
  await fireEvent.changeText(screen.getByLabelText('Valor pago (R$)'), '13,00');

  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar e salvar' }));

  await waitFor(() => expect(router.dismissTo).toHaveBeenCalledWith('/'));
  expect(confirmarNotaMock).toHaveBeenCalledWith({
    empresa: 'EMPRESA TESTE',
    data: '28/03/2018',
    imagem_id: IMAGEM_ID,
    itens: [
      { produto: 'MONSTER ENERGY', quantidade: 1, unidade: 'UN', preco_unitario: 8, valor_total: 8 },
      { produto: 'banana', quantidade: 0.5, unidade: 'KG', preco_unitario: 12, valor_total: 6 },
    ],
    valor_total: 13,
    desconto: 1,
  });
  expect(notificarSucesso).toHaveBeenCalledWith('Nota salva', 'Compra de R$ 13,00 registrada.');
  expect(useNotaStore.getState().imagem).toBeNull();
});

it('marca o campo alterado como editado', async () => {
  await renderizar();

  expect(screen.queryByText('Editado')).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Estabelecimento'), 'OUTRA EMPRESA');

  expect(screen.getByText('Editado')).toBeOnTheScreen();
});

it('desfaz a remoção de um item', async () => {
  await renderizar();

  await abrirItem(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Remover item 1' }));
  expect(screen.getByText('Itens (1)')).toBeOnTheScreen();

  const opcoes = jest.mocked(notificar).mock.calls[0][1];
  expect(opcoes?.acao?.rotulo).toBe('Desfazer');
  await act(async () => opcoes?.acao?.aoTocar());

  expect(await screen.findByText('Itens (2)')).toBeOnTheScreen();
  expect(screen.getByRole('button', { name: /^Item 1: MONSTER/ })).toBeOnTheScreen();
});

it('destaca o que a foto não trouxe e abre o item para conferir', async () => {
  await renderizar({
    ...NOTA,
    empresa: null,
    itens: [{ produto: 'MONSTER', quantidade: 1, unidade: 'UN', preco_unitario: null, valor_total: 8 }],
    valor_total: 8,
  });

  expect(screen.getByText('2 campos para conferir')).toBeOnTheScreen();
  expect(screen.getAllByText('Não encontrado na foto. Preencha se souber.')).toHaveLength(2);
  // O item com pendência já vem aberto
  await fireEvent.changeText(screen.getByLabelText('Preço unitário do item 1'), '8,00');

  expect(screen.getByText('1 campo para conferir')).toBeOnTheScreen();
});

it('avisa quando quantidade × preço não bate com o total do item', async () => {
  await renderizar({
    ...NOTA,
    itens: [{ produto: 'MONSTER', quantidade: 2, unidade: 'UN', preco_unitario: 8, valor_total: 8 }],
    valor_total: 8,
  });

  expect(screen.getByText('Conferir valores')).toBeOnTheScreen();
  expect(screen.getByText(/Quantidade × preço unitário dá R\$ 16,00, mas o valor total está R\$ 8,00/)).toBeOnTheScreen();
});

it('não envia com data inválida e mostra o erro no campo', async () => {
  await renderizar();

  await fireEvent.changeText(screen.getByLabelText('Data da compra'), '31022018');
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar e salvar' }));

  expect(await screen.findByText('Data inválida (DD/MM/AAAA)')).toBeOnTheScreen();
  expect(screen.getByText('Corrija o campo marcado com erro.')).toBeOnTheScreen();
  expect(confirmarNotaMock).not.toHaveBeenCalled();
});

it('abre o item fechado que tem erro ao tentar salvar', async () => {
  await renderizar({
    ...NOTA,
    itens: [{ produto: 'MONSTER', quantidade: 0, unidade: 'UN', preco_unitario: 8, valor_total: null }],
    valor_total: null,
  });
  expect(screen.queryByLabelText('Quantidade do item 1')).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar e salvar' }));

  expect(await screen.findByText('Deve ser maior que zero')).toBeOnTheScreen();
  expect(screen.getByText('Corrigir')).toBeOnTheScreen();
  expect(confirmarNotaMock).not.toHaveBeenCalled();
});

it('avisa quando o valor pago não bate com os itens', async () => {
  await renderizar();

  await fireEvent.changeText(screen.getByLabelText('Valor pago (R$)'), '20,00');

  expect(screen.getByText(/difere da soma dos itens menos o desconto em R\$ 5,50/)).toBeOnTheScreen();
});

it('mostra o erro da API e continua na tela', async () => {
  confirmarNotaMock.mockRejectedValue(new ApiError(422, 'Desconto maior que a soma dos itens.'));
  await renderizar();

  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar e salvar' }));

  expect(await screen.findByText('Desconto maior que a soma dos itens.')).toBeOnTheScreen();
  expect(router.dismissTo).not.toHaveBeenCalled();
});
