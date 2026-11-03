import { AccessibilityInfo } from 'react-native';

import { toast } from '@/components/ui/Toast';

type Acao = { rotulo: string; aoTocar: () => void };

function anunciar(titulo: string, descricao?: string) {
  AccessibilityInfo.announceForAccessibility(descricao ? `${titulo}. ${descricao}` : titulo);
}

/** Confirmação que não bloqueia a tela (Toast da Reacticx) + anúncio ao leitor de tela. */
export function notificarSucesso(titulo: string, descricao?: string) {
  toast.success(titulo, { description: descricao });
  anunciar(titulo, descricao);
}

/** Aviso neutro com ação opcional, como "Desfazer". Fica mais tempo quando há ação. */
export function notificar(titulo: string, opcoes: { descricao?: string; acao?: Acao } = {}) {
  const { descricao, acao } = opcoes;
  toast(titulo, {
    description: descricao,
    duration: acao ? 6000 : undefined,
    action: acao ? { label: acao.rotulo, onPress: acao.aoTocar } : undefined,
  });
  anunciar(titulo, descricao);
}
