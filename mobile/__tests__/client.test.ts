import { ApiError, request, RequisicaoCanceladaError } from '@/api/client';
import { API_URL } from '@/api/config';

const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

function resposta(status: number, corpo?: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (corpo === undefined ? '' : JSON.stringify(corpo)),
  };
}

/** fetch que só termina quando o signal é abortado (servidor travado). */
function fetchPendente(_url: string, init: { signal: AbortSignal }) {
  return new Promise((_resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(new Error('Aborted')));
  });
}

beforeEach(() => fetchMock.mockReset());

it('devolve o JSON em caso de sucesso', async () => {
  fetchMock.mockResolvedValue(resposta(200, { ok: true }));

  await expect(request('/notas')).resolves.toEqual({ ok: true });
  expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/notas`, expect.objectContaining({ method: 'GET' }));
});

it.each([
  [413, { detail: 'Arquivo maior que 10 MB.' }, 'A foto é muito grande. Tente uma foto menor.'],
  [415, { detail: 'Tipo não suportado' }, 'Formato não suportado. Envie uma foto JPEG ou PNG.'],
  [422, { detail: 'Nota sem data de compra.' }, 'Nota sem data de compra.'],
  [422, { detail: [{ loc: ['body', 'imagem_id'], msg: 'String should match pattern' }] }, 'String should match pattern'],
  [422, undefined, 'Dados inválidos. Revise e tente novamente.'],
  [502, { detail: { erro: 'LLM não retornou JSON válido', raw: '...' } }, 'Não foi possível interpretar a nota. Tente uma foto mais nítida.'],
  [503, { detail: 'LLM indisponível' }, 'O serviço de leitura está indisponível. Tente novamente em instantes.'],
  [500, undefined, 'Erro no servidor (500). Tente novamente.'],
])('status %i vira mensagem amigável', async (status, corpo, mensagem) => {
  fetchMock.mockResolvedValue(resposta(status, corpo));

  const erro = await request('/notas').catch((e: unknown) => e);
  expect(erro).toBeInstanceOf(ApiError);
  expect(erro).toMatchObject({ status, message: mensagem });
});

it.each([
  ['fetch do React Native', new TypeError('Network request failed')],
  ['expo/fetch', new Error('fetch failed: failed to connect to /192.168.18.69 (port 8000)')],
])('falha de rede (%s) informa o endereço do servidor', async (_, falha) => {
  fetchMock.mockRejectedValue(falha);

  const erro = (await request('/notas').catch((e: unknown) => e)) as ApiError;
  expect(erro).toBeInstanceOf(ApiError);
  expect(erro.status).toBeNull();
  expect(erro.message).toBe(`Sem conexão com o servidor (${API_URL}). Verifique a rede.`);
});

it('erro antes de enviar não é tratado como falta de conexão', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  // erro real do expo/fetch com { uri } no FormData
  fetchMock.mockRejectedValue(new Error('Unsupported FormDataPart implementation'));

  const erro = (await request('/notas').catch((e: unknown) => e)) as ApiError;
  expect(erro.message).toBe('Não foi possível enviar a requisição: Unsupported FormDataPart implementation');
});

it('timeout aborta a requisição', async () => {
  jest.useFakeTimers();
  fetchMock.mockImplementation(fetchPendente);

  const promessa = request('/notas', { timeoutMs: 1000 }).catch((e: unknown) => e);
  jest.advanceTimersByTime(1000);
  const erro = (await promessa) as ApiError;
  jest.useRealTimers();

  expect(erro).toBeInstanceOf(ApiError);
  expect(erro.message).toMatch(/demorou demais/);
});

it('cancelamento pelo app gera RequisicaoCanceladaError', async () => {
  fetchMock.mockImplementation(fetchPendente);
  const controller = new AbortController();

  const promessa = request('/notas', { signal: controller.signal }).catch((e) => e);
  controller.abort();

  await expect(promessa).resolves.toBeInstanceOf(RequisicaoCanceladaError);
});
