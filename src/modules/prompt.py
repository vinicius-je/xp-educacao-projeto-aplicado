def generate_prompt(text: str) -> str:
    prompt = f"""
    Você é um extrator de dados de recibos. Analise o texto abaixo e retorne APENAS um JSON válido, 
    sem explicações, sem markdown, sem texto adicional.

    O JSON deve seguir exatamente esta estrutura:
    {{
    "empresa": "",
    "data": "",
    "itens": [
        {{
        "produto": "",
        "quantidade": 0.0,
        "preco_unitario": 0.0,
        "valor_total": 0.0,
        "desconto": 0.0
        }}
    ]
    }}

    Texto do recibo: {text}
    """

    return prompt

    # "resumo": {{
    #     "total_bruto": 0.0,
    #     "total_desconto": 0.0,
    #     "total_liquido": 0.0
    # }}