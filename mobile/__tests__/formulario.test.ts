import type { NotaResponse } from '@/api/notas';
import {
  dataValida,
  divergenciaDoTotal,
  ITEM_VAZIO,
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
    expect(form.itens[1]).toEqual({
      produto: 'BANANA PRATA',
      quantidade: '0,176',
      unidade: 'KG',
      preco_unitario: '5,98',
      valor_total: '1,05',
    });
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
