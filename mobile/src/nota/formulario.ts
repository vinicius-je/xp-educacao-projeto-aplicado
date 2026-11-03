import { z } from 'zod';

import type { NotaConfirmarRequest, NotaResponse } from '@/api/notas';
import { arredondarCentavos, formatarNumeroBR, parseNumeroBR } from '@/utils/numero';

// Campos numéricos ficam como texto no formulário ("5,98") e só viram número no envio.
type RegrasNumero = { obrigatorio?: boolean; positivo?: boolean };

function campoNumero({ obrigatorio = false, positivo = false }: RegrasNumero = {}) {
  return z.string().superRefine((valor, ctx) => {
    if (!valor.trim()) {
      if (obrigatorio) ctx.addIssue({ code: 'custom', message: 'Obrigatório' });
      return;
    }
    const numero = parseNumeroBR(valor);
    if (numero === null) {
      ctx.addIssue({ code: 'custom', message: 'Número inválido' });
    } else if (positivo ? numero <= 0 : numero < 0) {
      ctx.addIssue({ code: 'custom', message: positivo ? 'Deve ser maior que zero' : 'Não pode ser negativo' });
    }
  });
}

export function dataValida(valor: string): boolean {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
  if (!partes) return false;
  const [, dia, mes, ano] = partes.map(Number);
  const data = new Date(ano, mes - 1, dia);
  return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia;
}

/** Valores do item como vieram da foto; null em item adicionado pelo usuário. */
export type ItemExtraido = {
  produto: string;
  quantidade: string;
  unidade: string;
  preco_unitario: string;
  valor_total: string;
};

export const itemSchema = z.object({
  produto: z.string().trim().min(1, 'Informe o produto'),
  quantidade: campoNumero({ obrigatorio: true, positivo: true }),
  unidade: z.string().trim().max(5, 'Máx. 5 caracteres'),
  preco_unitario: campoNumero({ obrigatorio: true }),
  valor_total: campoNumero(),
  // Só para a revisão (destacar o que mudou); não vai para a API
  extraido: z.custom<ItemExtraido>().nullable().optional(),
});

export const notaSchema = z.object({
  empresa: z.string().trim(),
  data: z.string().refine(dataValida, 'Data inválida (DD/MM/AAAA)'),
  itens: z.array(itemSchema).min(1, 'Adicione ao menos um item'),
  valor_total: campoNumero(),
  desconto: campoNumero(),
});

export type ItemFormulario = z.input<typeof itemSchema>;
export type NotaFormulario = z.input<typeof notaSchema>;

export const ITEM_VAZIO: ItemFormulario = {
  produto: '',
  quantidade: '1',
  unidade: 'UN',
  preco_unitario: '',
  valor_total: '',
  extraido: null,
};

/** Dados da API -> valores do formulário. */
export function paraFormulario(nota: NotaResponse): NotaFormulario {
  return {
    empresa: nota.empresa ?? '',
    data: nota.data ?? '',
    itens: (nota.itens ?? []).map((item) => {
      const valores: ItemExtraido = {
        produto: item.produto ?? '',
        quantidade: formatarNumeroBR(item.quantidade, 0, 3),
        unidade: item.unidade ?? '',
        preco_unitario: formatarNumeroBR(item.preco_unitario, 2, 3),
        valor_total: formatarNumeroBR(item.valor_total, 2, 2),
      };
      return { ...valores, extraido: { ...valores } };
    }),
    valor_total: formatarNumeroBR(nota.valor_total, 2, 2),
    desconto: formatarNumeroBR(nota.desconto, 2, 2),
  };
}

/** Valores do formulário (já validados) -> corpo de POST /notas/confirmar. */
export function paraPayload(form: NotaFormulario, imagemId?: string | null): NotaConfirmarRequest {
  return {
    empresa: form.empresa.trim() || null,
    data: form.data,
    imagem_id: imagemId ?? null,
    itens: form.itens.map((item) => ({
      produto: item.produto.trim(),
      quantidade: parseNumeroBR(item.quantidade),
      unidade: item.unidade.trim().toUpperCase() || null,
      preco_unitario: parseNumeroBR(item.preco_unitario),
      valor_total: parseNumeroBR(item.valor_total),
    })),
    valor_total: parseNumeroBR(form.valor_total),
    desconto: parseNumeroBR(form.desconto),
  };
}

/** Insere as barras da data enquanto o usuário digita: "28032018" -> "28/03/2018". */
export function mascaraData(texto: string): string {
  const digitos = texto.replace(/\D/g, '').slice(0, 8);
  return [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4)].filter(Boolean).join('/');
}

/** Soma dos itens; sem valor total no item, usa quantidade x preço unitário. */
export function somaItens(itens: ItemFormulario[]): number {
  const total = itens.reduce((soma, item) => soma + (valorDoItem(item) ?? 0), 0);
  return arredondarCentavos(total);
}

/**
 * Diferença entre o valor pago informado e (soma dos itens - desconto).
 * Retorna null quando não há valor pago ou a diferença está dentro de 1 centavo.
 */
export function divergenciaDoTotal(
  itens: ItemFormulario[],
  valorPago: string,
  desconto: string,
): number | null {
  const pago = parseNumeroBR(valorPago);
  if (pago === null) return null;
  const esperado = somaItens(itens) - (parseNumeroBR(desconto) ?? 0);
  const diferenca = arredondarCentavos(pago - esperado);
  return Math.abs(diferenca) > 0.01 ? diferenca : null;
}

/** Campos que, se não vierem da foto, o usuário precisa conferir. */
export const CAMPOS_ITEM_CONFERIR = ['produto', 'quantidade', 'preco_unitario'] as const;

/**
 * Como o valor atual se relaciona com o que veio da foto.
 * - `ausente`: não foi reconhecido na foto e continua vazio;
 * - `editado`: o usuário mudou o valor extraído;
 * - `extraido`: segue como veio da foto (ou não há valor de origem para comparar).
 */
export type OrigemCampo = 'extraido' | 'editado' | 'ausente';

export function origemDoCampo(
  atual: string,
  original: string | undefined,
  sinalizarAusente = false,
): OrigemCampo {
  if (original === undefined) return 'extraido';
  if (sinalizarAusente && !original.trim() && !atual.trim()) return 'ausente';
  return atual.trim() !== original.trim() ? 'editado' : 'extraido';
}

/** O item tem algum campo importante que a foto não trouxe e ainda está vazio? */
export function itemComAusentes(item: ItemFormulario): boolean {
  if (!item.extraido) return false;
  const original = item.extraido;
  return CAMPOS_ITEM_CONFERIR.some(
    (campo) => origemDoCampo(item[campo], original[campo], true) === 'ausente',
  );
}

/** O usuário alterou algum valor extraído deste item? */
export function itemEditado(item: ItemFormulario): boolean {
  if (!item.extraido) return false;
  const original = item.extraido;
  return (['produto', 'quantidade', 'unidade', 'preco_unitario', 'valor_total'] as const).some(
    (campo) => origemDoCampo(item[campo], original[campo]) === 'editado',
  );
}

/**
 * Diferença entre o valor total do item e quantidade x preço unitário.
 * Ajuda a achar dígitos lidos errado. Null sem os três valores ou dentro de 1 centavo.
 */
export function divergenciaDoItem(item: ItemFormulario): number | null {
  const quantidade = parseNumeroBR(item.quantidade);
  const preco = parseNumeroBR(item.preco_unitario);
  const total = parseNumeroBR(item.valor_total);
  if (quantidade === null || preco === null || total === null) return null;
  const diferenca = arredondarCentavos(total - quantidade * preco);
  return Math.abs(diferenca) > 0.01 ? diferenca : null;
}

/** Valor do item: o total informado ou, sem ele, quantidade x preço unitário. */
export function valorDoItem(item: ItemFormulario): number | null {
  const total = parseNumeroBR(item.valor_total);
  if (total !== null) return total;
  const quantidade = parseNumeroBR(item.quantidade);
  const preco = parseNumeroBR(item.preco_unitario);
  return quantidade !== null && preco !== null ? arredondarCentavos(quantidade * preco) : null;
}

/**
 * Situação do item na revisão, da mais para a menos urgente:
 * erro de validação > dado não reconhecido > conta que não fecha > adicionado > editado.
 */
export type SituacaoItem = 'erro' | 'ausente' | 'divergente' | 'novo' | 'editado' | 'ok';

export function situacaoDoItem(item: ItemFormulario, temErro: boolean): SituacaoItem {
  if (temErro) return 'erro';
  if (itemComAusentes(item)) return 'ausente';
  if (divergenciaDoItem(item) !== null) return 'divergente';
  if (!item.extraido) return 'novo';
  return itemEditado(item) ? 'editado' : 'ok';
}

/** Itens que a revisão já abre: algo a conferir antes de salvar. */
export function itemPrecisaConferir(item: ItemFormulario): boolean {
  const situacao = situacaoDoItem(item, false);
  return situacao === 'ausente' || situacao === 'divergente';
}

/** Total de mensagens de erro em um objeto de erros do react-hook-form. */
export function contarErros(erros: unknown): number {
  if (!erros || typeof erros !== 'object') return 0;
  if ('message' in erros && typeof erros.message === 'string') return 1;
  return Object.entries(erros).reduce(
    (total, [chave, valor]) => (chave === 'ref' ? total : total + contarErros(valor)),
    0,
  );
}
