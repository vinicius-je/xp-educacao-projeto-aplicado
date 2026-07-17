def generate_prompt(text: str) -> str:
    prompt = f"""
    Você é um extrator de dados de cupom fiscal de mercado. Analise o texto abaixo e retorne APENAS um JSON
    válido, sem explicações, sem markdown, sem texto adicional.

    Regras de extração:
    - Cada item tem: produto (a descrição), quantidade, unidade, preço unitário
      e valor total.
    - QUANTIDADE E UNIDADE: a quantidade pode vir em UNIDADE ou em PESO.
        * Unidade: "6UN", "1UN", "2 UN" -> "unidade": "UN", "quantidade": 6
        * Peso:    "0,176KG", "1,310KG" -> "unidade": "KG", "quantidade": 0.176
      Sempre preencha o campo "unidade" com "UN" ou "KG".
    - NÚMEROS: o texto usa vírgula como separador decimal (formato brasileiro).
      Converta para ponto ("5,98" -> 5.98). Nunca use separador de milhar.
    - LAYOUT DE DUAS LINHAS: às vezes o nome do produto está numa linha e a
      quantidade/valores aparecem na linha seguinte (indentada). Associe esses
      números ao produto imediatamente acima.
    - DESCONTO: linhas do tipo "DESCONTO 10,19% R$ -1,10" pertencem ao item
      anterior. Preencha o campo "desconto" do item (valor positivo, ex.: 1.10)
      e NÃO crie um item separado para o desconto.
    - IGNORE linhas que não são itens de produto: CNPJ, endereço, forma de
      pagamento, totais gerais (Qtde Total, Valor a Pagar), cartão, autorização,
      protocolo, chave de acesso.

    O JSON deve seguir exatamente esta estrutura:
    {{
    "empresa": "",
    "data": "",
    "itens": [
        {{
        "produto": "",
        "quantidade": 0.0,
        "unidade": "UN",
        "preco_unitario": 0.0,
        "valor_total": 0.0,
        "desconto": 0.0
        }}
    ]
    }}

    Texto do recibo: {text}
    """

    return prompt
