import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import { ApiError } from '@/api/client';
import { confirmarNota, type NotaResponse } from '@/api/notas';
import RevisaoScreen from '@/app/revisao';
import { useNotaStore } from '@/nota/store';

jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn() },
  usePreventRemove: jest.fn(() => jest.fn()),
  Redirect: () => null,
}));
jest.mock('@/api/notas', () => ({ confirmarNota: jest.fn() }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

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

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  useNotaStore.setState({ nota: NOTA, imagem: { uri: 'file://nota.jpg', largura: 1, altura: 1 } });
});

it('mostra os dados extraídos', async () => {
  await render(<RevisaoScreen />);

  expect(screen.getByDisplayValue('EMPRESA TESTE')).toBeOnTheScreen();
  expect(screen.getByDisplayValue('MONSTER')).toBeOnTheScreen();
  expect(screen.getByLabelText('Preço unitário do item 2')).toHaveDisplayValue('6,50');
  expect(screen.getByLabelText('Quantidade do item 2')).toHaveDisplayValue('1');
  expect(screen.getByText('Itens (2)')).toBeOnTheScreen();
  expect(screen.getByText('R$ 14,50')).toBeOnTheScreen();
});

it('edita, remove e adiciona itens e salva o payload esperado', async () => {
  confirmarNotaMock.mockResolvedValue({ id: 1, data: '2018-03-28', valor_total: 13, desconto: 1, itens: [] });
  await render(<RevisaoScreen />);

  await fireEvent.changeText(screen.getByLabelText('Produto do item 1'), 'MONSTER ENERGY');
  await fireEvent.press(screen.getByLabelText('Remover item 2'));
  await fireEvent.press(screen.getByRole('button', { name: 'Adicionar item' }));
  await fireEvent.changeText(screen.getByLabelText('Produto do item 2'), 'banana');
  await fireEvent.changeText(screen.getByLabelText('Quantidade do item 2'), '0,5');
  await fireEvent.changeText(screen.getByLabelText('Unidade do item 2'), 'kg');
  await fireEvent.changeText(screen.getByLabelText('Preço unitário do item 2'), '12');
  await fireEvent.changeText(screen.getByLabelText('Valor total do item 2'), '6,00');
  await fireEvent.changeText(screen.getByLabelText('Desconto (R$)'), '1,00');
  await fireEvent.changeText(screen.getByLabelText('Valor pago (R$)'), '13,00');

  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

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
  expect(Alert.alert).toHaveBeenCalledWith('Nota salva', 'Compra de R$ 13,00 registrada.');
  expect(useNotaStore.getState().imagem).toBeNull();
});

it('não envia com data inválida e mostra o erro no campo', async () => {
  await render(<RevisaoScreen />);

  await fireEvent.changeText(screen.getByLabelText('Data da compra'), '31022018');
  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

  expect(await screen.findByText('Data inválida (DD/MM/AAAA)')).toBeOnTheScreen();
  expect(confirmarNotaMock).not.toHaveBeenCalled();
});

it('avisa quando o valor pago não bate com os itens', async () => {
  await render(<RevisaoScreen />);

  await fireEvent.changeText(screen.getByLabelText('Valor pago (R$)'), '20,00');

  expect(screen.getByText(/difere da soma dos itens menos o desconto em R\$ 5,50/)).toBeOnTheScreen();
});

it('mostra o erro da API e continua na tela', async () => {
  confirmarNotaMock.mockRejectedValue(new ApiError(422, 'Desconto maior que a soma dos itens.'));
  await render(<RevisaoScreen />);

  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

  expect(await screen.findByText('Desconto maior que a soma dos itens.')).toBeOnTheScreen();
  expect(router.dismissTo).not.toHaveBeenCalled();
});
