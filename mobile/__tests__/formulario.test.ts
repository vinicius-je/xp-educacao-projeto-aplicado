import type { NotaResponse } from '@/api/notas';
import {
  contarErros,
  dataValida,
  divergenciaDoItem,
  divergenciaDoTotal,
  ITEM_VAZIO,
  type ItemFormulario,
  itemPrecisaConferir,
  origemDoCampo,
  situacaoDoItem,
  valorDoItem,
  mascaraData,
  type NotaFormulario,
  notaSchema,
  paraFormulario,
  paraPayload,
  somaItens,
} from '@/nota/formulario';

const NOTA: NotaResponse = {
  empresa: 'EMPRESA TESTE',
  data: '28/03/2018',
  itens: [
    { produto: 'MONSTER', quantidade: 1, unidade: 'UN', preco_unitario: 8, valor_total: 8 },
    { produto: 'BANANA PRATA', quantidade: 0.176, unidade: 'KG', preco_unitario: 5.98, valor_total: 1.05 },
  ],
  valor_total: 8.55,
  desconto: 0.5,
  imagem_id: 'a'.repeat(32) + '.jpg',
};

describe('paraFormulario / paraPayload', () => {
  it('converte números para texto brasileiro', () => {
    const form = paraFormulario(NOTA);
    const esperado = {
      produto: 'BANANA PRATA',
      quantidade: '0,176',
      unidade: 'KG',
      preco_unitario: '5,98',
      valor_total: '1,05',
    };
    // Guarda também o valor lido da foto, para a revisão mostrar o que foi editado
    expect(form.itens[1]).toEqual({ ...esperado, extraido: esperado });
    expect(form.valor_total).toBe('8,55');
    expect(form.desconto).toBe('0,50');
  });

  it('ida e volta mantém os dados da API', () => {
    const payload = paraPayload(paraFormulario(NOTA), NOTA.imagem_id);
    expect(payload).toEqual({ ...NOTA });
  });

  it('campos vazios viram null e unidade fica em maiúsculas', () => {
    const form: NotaFormulario = {
      empresa: '  ',
      data: '01/02/2026',
      itens: [{ produto: ' arroz ', quantidade: '2', unidade: 'pct', preco_unitario: '10', valor_total: '' }],
      valor_total: '',
      desconto: '',
    };
    expect(paraPayload(form)).toEqual({
      empresa: null,
      data: '01/02/2026',
      imagem_id: null,
      itens: [{ produto: 'arroz', quantidade: 2, unidade: 'PCT', preco_unitario: 10, valor_total: null }],
      valor_total: null,
      desconto: null,
    });
  });

  it('nota sem campos da API gera formulário vazio', () => {
    expect(paraFormulario({ itens: [] })).toEqual({
      empresa: '',
      data: '',
      itens: [],
      valor_total: '',
      desconto: '',
    });
  });
});

describe('notaSchema', () => {
  const valido = paraFormulario(NOTA);

  it('aceita a nota extraída', () => {
    expect(notaSchema.safeParse(valido).success).toBe(true);
  });

  it.each([
    ['data inválida', { ...valido, data: '31/02/2018' }, 'data'],
    ['sem itens', { ...valido, itens: [] }, 'itens'],
    ['produto vazio', { ...valido, itens: [{ ...ITEM_VAZIO, preco_unitario: '1', produto: ' ' }] }, 'itens.0.produto'],
    ['quantidade zero', { ...valido, itens: [{ ...valido.itens[0], quantidade: '0' }] }, 'itens.0.quantidade'],
    ['preço negativo', { ...valido, itens: [{ ...valido.itens[0], preco_unitario: '-1' }] }, 'itens.0.preco_unitario'],
    ['número inválido', { ...valido, desconto: 'abc' }, 'desconto'],
  ])('rejeita %s', (_, form, caminho) => {
    const resultado = notaSchema.safeParse(form);
    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues.map((i) => i.path.join('.'))).toContain(caminho);
  });
});

describe('utilitários do formulário', () => {
  it('dataValida', () => {
    expect(dataValida('29/02/2024')).toBe(true);
    expect(dataValida('29/02/2023')).toBe(false);
    expect(dataValida('2018-03-28')).toBe(false);
  });

  it('mascaraData insere as barras', () => {
    expect(mascaraData('28')).toBe('28');
    expect(mascaraData('2803')).toBe('28/03');
    expect(mascaraData('28032018')).toBe('28/03/2018');
    expect(mascaraData('28/03/2018999')).toBe('28/03/2018');
  });

  it('somaItens usa quantidade x preço quando falta o valor total', () => {
    const itens = [
      { ...ITEM_VAZIO, quantidade: '2', preco_unitario: '4,99', valor_total: '' },
      { ...ITEM_VAZIO, valor_total: '1,05' },
    ];
    expect(somaItens(itens)).toBe(11.03);
  });

  it('divergenciaDoTotal', () => {
    const itens = paraFormulario(NOTA).itens; // soma 9,05
    expect(divergenciaDoTotal(itens, '8,55', '0,50')).toBeNull();
    expect(divergenciaDoTotal(itens, '9,00', '0,50')).toBe(0.45);
    expect(divergenciaDoTotal(itens, '', '0,50')).toBeNull();
  });
});

describe('origem dos dados na revisão', () => {
  const extraido = { produto: 'ARROZ', quantidade: '2', unidade: 'UN', preco_unitario: '', valor_total: '10,00' };
  const item = (mudancas: Partial<ItemFormulario> = {}): ItemFormulario => ({
    ...extraido,
    extraido,
    ...mudancas,
  });

  it('origemDoCampo distingue extraído, editado e ausente', () => {
    expect(origemDoCampo('ARROZ', 'ARROZ')).toBe('extraido');
    expect(origemDoCampo('ARROZ ', 'ARROZ')).toBe('extraido');
    expect(origemDoCampo('FEIJAO', 'ARROZ')).toBe('editado');
    expect(origemDoCampo('', '', true)).toBe('ausente');
    expect(origemDoCampo('', '')).toBe('extraido');
    expect(origemDoCampo('5', '', true)).toBe('editado');
    // Sem valor de origem (item novo) não há o que comparar
    expect(origemDoCampo('x', undefined, true)).toBe('extraido');
  });

  it('situacaoDoItem segue a ordem de urgência', () => {
    expect(situacaoDoItem(item(), true)).toBe('erro');
    expect(situacaoDoItem(item(), false)).toBe('ausente');
    expect(situacaoDoItem(item({ preco_unitario: '4,00' }), false)).toBe('divergente');
    expect(situacaoDoItem({ ...ITEM_VAZIO, produto: 'X', preco_unitario: '1' }, false)).toBe('novo');
    const completo = { ...extraido, preco_unitario: '5,00' };
    expect(situacaoDoItem({ ...completo, extraido: completo }, false)).toBe('ok');
    expect(situacaoDoItem({ ...completo, produto: 'ARROZ 5KG', extraido: completo }, false)).toBe('editado');
  });

  it('itemPrecisaConferir só para ausentes e divergentes', () => {
    expect(itemPrecisaConferir(item())).toBe(true);
    expect(itemPrecisaConferir(item({ preco_unitario: '4,00' }))).toBe(true);
    expect(itemPrecisaConferir(item({ preco_unitario: '5,00' }))).toBe(false);
  });
});

describe('divergenciaDoItem / valorDoItem', () => {
  const item = (quantidade: string, preco_unitario: string, valor_total: string): ItemFormulario => ({
    ...ITEM_VAZIO,
    produto: 'X',
    quantidade,
    preco_unitario,
    valor_total,
  });

  it('acusa total diferente de quantidade x preço', () => {
    expect(divergenciaDoItem(item('2', '8', '8'))).toBe(-8);
    expect(divergenciaDoItem(item('0,176', '5,98', '1,05'))).toBeNull();
    expect(divergenciaDoItem(item('2', '', '8'))).toBeNull();
  });

  it('usa o total informado ou calcula quantidade x preço', () => {
    expect(valorDoItem(item('2', '3', '5'))).toBe(5);
    expect(valorDoItem(item('0,5', '12', ''))).toBe(6);
    expect(valorDoItem(item('', '12', ''))).toBeNull();
  });
});

describe('contarErros', () => {
  it('conta mensagens aninhadas, inclusive em listas', () => {
    expect(contarErros(undefined)).toBe(0);
    expect(
      contarErros({
        data: { type: 'custom', message: 'Data inválida' },
        itens: [undefined, { produto: { message: 'Informe o produto', ref: { message: 'ignorado' } } }],
      }),
    ).toBe(2);
  });
});
