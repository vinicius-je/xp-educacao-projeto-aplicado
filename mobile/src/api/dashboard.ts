import { request } from './client';
import type { components } from './schema';

type Schemas = components['schemas'];
export type Resumo = Schemas['ResumoResponse'];
export type MesGasto = Schemas['MesGastoResponse'];
export type EvolucaoDiaria = Schemas['EvolucaoDiariaResponse'];
export type ProdutoRanking = Schemas['ProdutoRankingResponse'];
export type VariacaoPreco = Schemas['VariacaoPrecoResponse'];

/** Datas no formato AAAA-MM-DD, inclusivas. */
export type Periodo = { inicio: string; fim: string };

type Opcoes = { signal?: AbortSignal };

function comParametros(caminho: string, parametros: Record<string, string | number>): string {
  const consulta = Object.entries(parametros)
    .map(([chave, valor]) => `${encodeURIComponent(chave)}=${encodeURIComponent(String(valor))}`)
    .join('&');
  return consulta ? `${caminho}?${consulta}` : caminho;
}

/** GET /dashboard/resumo: totais, comparação com o período anterior e projeção do mês. */
export function buscarResumo(periodo: Periodo, { signal }: Opcoes = {}) {
  return request<Resumo>(comParametros('/dashboard/resumo', periodo), { signal });
}

/** GET /dashboard/evolucao/mensal: gasto por mês até o mês corrente. */
export function buscarEvolucaoMensal(meses: number, { signal }: Opcoes = {}) {
  return request<MesGasto[]>(comParametros('/dashboard/evolucao/mensal', { meses }), { signal });
}

/** GET /dashboard/evolucao/diaria: acumulado dia a dia no mês corrente e no anterior. */
export function buscarEvolucaoDiaria({ signal }: Opcoes = {}) {
  return request<EvolucaoDiaria>('/dashboard/evolucao/diaria', { signal });
}

/** GET /dashboard/produtos: produtos com maior gasto no período. */
export function buscarRankingProdutos(periodo: Periodo, limite: number, { signal }: Opcoes = {}) {
  return request<ProdutoRanking[]>(
    comParametros('/dashboard/produtos', { ...periodo, ordem: 'gasto', limite }),
    { signal },
  );
}

/** GET /dashboard/produtos/variacao-preco: primeiro x último preço no período. */
export function buscarVariacaoPrecos(periodo: Periodo, limite: number, { signal }: Opcoes = {}) {
  return request<VariacaoPreco[]>(
    comParametros('/dashboard/produtos/variacao-preco', { ...periodo, limite }),
    { signal },
  );
}
