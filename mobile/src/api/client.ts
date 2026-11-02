import { API_URL, TIMEOUT_PADRAO_MS } from './config';

/** Erro com mensagem pronta para exibir ao usuário. `status` é null em falhas de rede. */
export class ApiError extends Error {
  constructor(
    public readonly status: number | null,
    message: string,
    public readonly detalhe?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Requisição abortada pelo próprio app (ex.: usuário tocou em Cancelar). */
export class RequisicaoCanceladaError extends Error {
  constructor() {
    super('Requisição cancelada.');
    this.name = 'RequisicaoCanceladaError';
  }
}

type Opcoes = {
  method?: 'GET' | 'POST';
  body?: BodyInit;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export async function request<T>(caminho: string, opcoes: Opcoes = {}): Promise<T> {
  const { method = 'GET', body, headers, signal, timeoutMs = TIMEOUT_PADRAO_MS } = opcoes;

  // Um único controller atende timeout e cancelamento externo
  const controller = new AbortController();
  let expirou = false;
  const timer = setTimeout(() => {
    expirou = true;
    controller.abort();
  }, timeoutMs);
  const cancelar = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', cancelar);

  try {
    const resposta = await fetch(`${API_URL}${caminho}`, {
      method,
      body,
      headers,
      signal: controller.signal,
    });
    const dados = await lerJson(resposta);
    if (!resposta.ok) {
      throw new ApiError(resposta.status, mensagemDeErro(resposta.status, dados), dados);
    }
    return dados as T;
  } catch (erro) {
    if (erro instanceof ApiError) throw erro;
    if (expirou) {
      throw new ApiError(null, 'O servidor demorou demais para responder. Tente novamente.');
    }
    if (signal?.aborted) throw new RequisicaoCanceladaError();
    if (ehErroDeRede(erro)) {
      throw new ApiError(null, `Sem conexão com o servidor (${API_URL}). Verifique a rede.`);
    }
    // Falha antes de a requisição sair (ex.: corpo inválido): não confundir com falta de rede
    if (__DEV__) console.warn('Falha ao enviar requisição', erro);
    throw new ApiError(null, `Não foi possível enviar a requisição: ${mensagemOriginal(erro)}`);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancelar);
  }
}

/**
 * Falha de conexão: o expo/fetch lança FetchError("fetch failed: ..."); o fetch do React Native,
 * TypeError("Network request failed"). Erros ao montar o corpo saem com outras mensagens.
 */
function ehErroDeRede(erro: unknown): boolean {
  return erro instanceof Error && /fetch failed|network request failed/i.test(erro.message);
}

function mensagemOriginal(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

async function lerJson(resposta: Response): Promise<unknown> {
  const texto = await resposta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
}

/** Traduz os códigos de erro da API (src/api.py) em mensagens para o usuário. */
export function mensagemDeErro(status: number, dados: unknown): string {
  switch (status) {
    case 413:
      return 'A foto é muito grande. Tente uma foto menor.';
    case 415:
      return 'Formato não suportado. Envie uma foto JPEG ou PNG.';
    case 422:
      return detalheDaApi(dados) ?? 'Dados inválidos. Revise e tente novamente.';
    case 502:
      return 'Não foi possível interpretar a nota. Tente uma foto mais nítida.';
    case 503:
      return 'O serviço de leitura está indisponível. Tente novamente em instantes.';
    default:
      return status >= 500
        ? `Erro no servidor (${status}). Tente novamente.`
        : `Erro inesperado (${status}).`;
  }
}

/** FastAPI devolve `detail` como texto, objeto ou lista de erros de validação. */
function detalheDaApi(dados: unknown): string | null {
  if (!dados || typeof dados !== 'object' || !('detail' in dados)) return null;
  const { detail } = dados as { detail: unknown };

  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && typeof detail[0]?.msg === 'string') return detail[0].msg;
  if (detail && typeof detail === 'object' && 'erro' in detail) {
    return String((detail as { erro: unknown }).erro);
  }
  return null;
}
