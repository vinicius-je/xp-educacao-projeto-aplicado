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

export const itemSchema = z.object({
  produto: z.string().trim().min(1, 'Informe o produto'),
  quantidade: campoNumero({ obrigatorio: true, positivo: true }),
  unidade: z.string().trim().max(5, 'Máx. 5 caracteres'),
  preco_unitario: campoNumero({ obrigatorio: true }),
  valor_total: campoNumero(),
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
};

/** Dados da API -> valores do formulário. */
export function paraFormulario(nota: NotaResponse): NotaFormulario {
  return {
    empresa: nota.empresa ?? '',
    data: nota.data ?? '',
    itens: (nota.itens ?? []).map((item) => ({
      produto: item.produto ?? '',
      quantidade: formatarNumeroBR(item.quantidade, 0, 3),
      unidade: item.unidade ?? '',
      preco_unitario: formatarNumeroBR(item.preco_unitario, 2, 3),
      valor_total: formatarNumeroBR(item.valor_total, 2, 2),
    })),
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
  const total = itens.reduce((soma, item) => {
    const valor =
      parseNumeroBR(item.valor_total) ??
      (parseNumeroBR(item.quantidade) ?? 0) * (parseNumeroBR(item.preco_unitario) ?? 0);
    return soma + valor;
  }, 0);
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
