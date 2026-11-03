"""Abreviações comuns em cupons fiscais e sua forma por extenso.

Usado por `utils.texto.normalizar_nome_produto` para que "BISC CHOC" e "BISCOITO CHOCOLATE"
virem o mesmo produto. A troca é feita só em palavras (ou sequências de palavras) inteiras.

Como manter:
- Chaves e valores já normalizados: minúsculas, sem acento, sem pontuação, um espaço entre
  palavras. Ex.: "S/AÇÚCAR" no cupom vira "s acucar" antes da troca, então a chave é "s acucar".
- Só abreviações sem ambiguidade. "mac" pode ser macarrão ou maçã; "sab", sabão ou sabonete:
  ficam de fora.
- Unidades e embalagens ("kg", "ml", "un", "lt", "pct", "cx") não entram: diferenciam produtos.
- O valor não pode conter outra chave, para a troca não depender da ordem (os testes conferem).
"""

ABREVIACOES: dict[str, str] = {
    # Alimentos
    'achoc': 'achocolatado',
    'acuc': 'acucar',
    'baun': 'baunilha',
    'bisc': 'biscoito',
    'cerv': 'cerveja',
    'choc': 'chocolate',
    'frang': 'frango',
    'iog': 'iogurte',
    'marg': 'margarina',
    'morang': 'morango',
    'refri': 'refrigerante',
    'refrig': 'refrigerante',
    'requeij': 'requeijao',
    # Características
    'desnat': 'desnatado',
    'integ': 'integral',
    'orig': 'original',
    'semidesnat': 'semidesnatado',
    'trad': 'tradicional',
    # "c/" e "s/" só em expressões conhecidas: a letra solta é ambígua
    'c acucar': 'com acucar',
    'c gas': 'com gas',
    's acucar': 'sem acucar',
    's gas': 'sem gas',
    's lactose': 'sem lactose',
    # Limpeza e higiene
    'amac': 'amaciante',
    'cr dent': 'creme dental',
    'deterg': 'detergente',
    'papel hig': 'papel higienico',
}
