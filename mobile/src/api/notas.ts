import { File } from 'expo-file-system';

import { request } from './client';
import { TIMEOUT_EXTRACAO_MS } from './config';
import type { components } from './schema';

// Tipos gerados do OpenAPI da API (npm run gen:api)
export type NotaResponse = components['schemas']['NotaResponse'];
export type NotaConfirmarRequest = components['schemas']['NotaConfirmarRequest'];
export type NotaConfirmadaResponse = components['schemas']['NotaConfirmadaResponse'];
export type ItemNota = components['schemas']['ItemNota'];

/** Envia a foto para POST /notas (OCR + LLM) e devolve os dados extraídos. */
export function extrairNota(uri: string, signal?: AbortSignal): Promise<NotaResponse> {
  const form = new FormData();
  // O fetch global do Expo (expo/fetch) não aceita { uri, name, type } no FormData:
  // o arquivo precisa ser um File do expo-file-system (tem bytes(), name e type).
  // O type vem da extensão: a foto preparada é .jpg, então a API recebe image/jpeg.
  form.append('file', new File(uri) as unknown as Blob);

  return request<NotaResponse>('/notas', {
    method: 'POST',
    body: form,
    signal,
    timeoutMs: TIMEOUT_EXTRACAO_MS,
  });
}

/** Grava a nota revisada (POST /notas/confirmar). */
export function confirmarNota(nota: NotaConfirmarRequest): Promise<NotaConfirmadaResponse> {
  return request<NotaConfirmadaResponse>('/notas/confirmar', {
    method: 'POST',
    body: JSON.stringify(nota),
    headers: { 'Content-Type': 'application/json' },
  });
}
