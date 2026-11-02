import { create } from 'zustand';

import type { NotaResponse } from '@/api/notas';
import type { ImagemPreparada } from '@/utils/imagem';

type EstadoNota = {
  imagem: ImagemPreparada | null;
  nota: NotaResponse | null;
  /** Nova foto descarta a nota extraída anteriormente. */
  definirImagem: (imagem: ImagemPreparada) => void;
  definirNota: (nota: NotaResponse) => void;
  /** Após salvar: o Upload volta ao início sem afetar a revisão que está saindo da tela. */
  limparImagem: () => void;
  limpar: () => void;
};

export const useNotaStore = create<EstadoNota>()((set) => ({
  imagem: null,
  nota: null,
  definirImagem: (imagem) => set({ imagem, nota: null }),
  definirNota: (nota) => set({ nota }),
  limparImagem: () => set({ imagem: null }),
  limpar: () => set({ imagem: null, nota: null }),
}));
