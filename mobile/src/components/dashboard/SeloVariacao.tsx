import type { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { Etiqueta, type TipoEtiqueta } from '@/components/Etiqueta';
import type { SentidoVariacao, Variacao } from '@/dashboard/variacao';

const APARENCIA: Record<SentidoVariacao, { tipo: TipoEtiqueta; icone: ComponentProps<typeof Feather>['name'] }> = {
  alta: { tipo: 'erro', icone: 'arrow-up-right' },
  queda: { tipo: 'sucesso', icone: 'arrow-down-right' },
  neutro: { tipo: 'neutro', icone: 'minus' },
};

/** Variação como selo: vermelho com seta para cima quando gastou mais, verde com seta para baixo quando menos. */
export function SeloVariacao({ variacao }: { variacao: Variacao }) {
  return <Etiqueta texto={variacao.texto} {...APARENCIA[variacao.sentido]} />;
}
