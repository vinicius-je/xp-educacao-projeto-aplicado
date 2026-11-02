import { File } from 'expo-file-system';

import { confirmarNota, extrairNota } from '@/api/notas';
import { request } from '@/api/client';
import { TIMEOUT_EXTRACAO_MS } from '@/api/config';

jest.mock('@/api/client', () => ({ request: jest.fn() }));
jest.mock('expo-file-system', () => ({
  File: class {
    uri: string;
    name = 'foto.jpg';
    type = 'image/jpeg';
    constructor(caminho: string) {
      this.uri = caminho;
    }
  },
}));

const requestMock = jest.mocked(request);

beforeEach(() => requestMock.mockReset());

it('envia a foto como File do expo-file-system (o expo/fetch não aceita { uri })', async () => {
  // No Jest o FormData é o do Node; o contrato que importa é o que passamos ao append
  const append = jest.spyOn(FormData.prototype, 'append');
  const controller = new AbortController();
  await extrairNota('file:///cache/foto.jpg', controller.signal);

  const [caminho, opcoes] = requestMock.mock.calls[0];
  expect(caminho).toBe('/notas');
  expect(opcoes).toMatchObject({ method: 'POST', signal: controller.signal, timeoutMs: TIMEOUT_EXTRACAO_MS });
  expect(opcoes!.body).toBeInstanceOf(FormData);

  expect(append).toHaveBeenCalledTimes(1);
  const [campo, arquivo] = append.mock.calls[0];
  expect(campo).toBe('file');
  expect(arquivo).toBeInstanceOf(File);
  expect(arquivo).toMatchObject({ uri: 'file:///cache/foto.jpg', type: 'image/jpeg' });
  append.mockRestore();
});

it('confirma a nota com JSON', async () => {
  await confirmarNota({ data: '28/03/2018', itens: [] });

  expect(requestMock).toHaveBeenCalledWith('/notas/confirmar', {
    method: 'POST',
    body: JSON.stringify({ data: '28/03/2018', itens: [] }),
    headers: { 'Content-Type': 'application/json' },
  });
});
