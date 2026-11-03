import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ApiError, RequisicaoCanceladaError } from '@/api/client';
import {
  buscarEvolucaoDiaria,
  buscarEvolucaoMensal,
  buscarRankingProdutos,
  buscarResumo,
  buscarVariacaoPrecos,
  type EvolucaoDiaria,
  type MesGasto,
  type Periodo,
  type ProdutoRanking,
  type Resumo,
  type VariacaoPreco,
} from '@/api/dashboard';
import { FILTROS, type FiltroPeriodo, periodoDoFiltro } from '@/dashboard/periodo';

const LIMITE_LISTAS = 5;
/** O gráfico mensal mostra ao menos 6 meses, mesmo com o filtro "Este mês". */
const MESES_MINIMOS_GRAFICO = 6;

export type DadosDashboard = {
  periodo: Periodo;
  resumo: Resumo;
  mensal: MesGasto[];
  diaria: EvolucaoDiaria;
  produtos: ProdutoRanking[];
  variacoes: VariacaoPreco[];
};

export type EstadoDashboard =
  /** `dados` guarda o resultado anterior enquanto atualiza (troca de filtro, puxar para baixo). */
  | { status: 'carregando'; dados: DadosDashboard | null }
  | { status: 'pronto'; dados: DadosDashboard }
  | { status: 'erro'; erro: string; dados: DadosDashboard | null };

async function carregar(filtro: FiltroPeriodo, signal: AbortSignal): Promise<DadosDashboard> {
  const periodo = periodoDoFiltro(filtro);
  const meses = Math.max(FILTROS.find((f) => f.valor === filtro)?.meses ?? 1, MESES_MINIMOS_GRAFICO);
  const [resumo, mensal, diaria, produtos, variacoes] = await Promise.all([
    buscarResumo(periodo, { signal }),
    buscarEvolucaoMensal(meses, { signal }),
    buscarEvolucaoDiaria({ signal }),
    buscarRankingProdutos(periodo, LIMITE_LISTAS, { signal }),
    buscarVariacaoPrecos(periodo, LIMITE_LISTAS, { signal }),
  ]);
  return { periodo, resumo, mensal, diaria, produtos, variacoes };
}

/**
 * Busca os dados do dashboard ao abrir a aba, ao trocar o filtro e em `atualizar()`.
 * Voltar para a aba recarrega: uma nota salva na outra aba já aparece.
 */
export function useDashboard(filtro: FiltroPeriodo) {
  const [estado, setEstado] = useState<EstadoDashboard>({ status: 'carregando', dados: null });
  const [versao, setVersao] = useState(0);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      setEstado((atual) => ({ status: 'carregando', dados: atual.dados }));

      carregar(filtro, controller.signal)
        .then((dados) => setEstado({ status: 'pronto', dados }))
        .catch((e: unknown) => {
          if (e instanceof RequisicaoCanceladaError) return;
          const erro = e instanceof ApiError ? e.message : 'Erro inesperado ao carregar os gastos.';
          setEstado((atual) => ({ status: 'erro', erro, dados: atual.dados }));
        });

      return () => controller.abort();
      // `versao` não é lida aqui: mudar o valor (em atualizar) é o que dispara a nova busca
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filtro, versao]),
  );

  const atualizar = useCallback(() => setVersao((v) => v + 1), []);
  return { estado, atualizar };
}
