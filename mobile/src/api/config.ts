// No celular, 127.0.0.1 aponta para o próprio aparelho: defina EXPO_PUBLIC_API_URL
// no mobile/.env com o IP do computador na rede (ver seção "App mobile" do README).
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, '');

/** Extração roda OCR + LLM: na GPU leva segundos; em CPU pode levar minutos. */
export const TIMEOUT_EXTRACAO_MS = 120_000;
export const TIMEOUT_PADRAO_MS = 30_000;
