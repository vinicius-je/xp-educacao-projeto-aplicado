import json

import modules.process_imagem as pi
import modules.process_orc as po
import modules.process_llm as pl


def main():
    img = pi.process_image('src/images/NF02.jpeg')

    pi.save_image(img, 'src/images/NF_processed.png')
    text = po.process_ocr_to_string(img)
    print(text)

    response = pl.process_llm_request(text)

    try:
        dados = json.loads(response)
    except json.JSONDecodeError:
        print('LLM não retornou JSON válido:')
        print(response)
        return

    print(f"Empresa: {dados.get('empresa')}")
    print(f"Data: {dados.get('data')}")
    for item in dados.get('itens', []):
        print(
            f"{item.get('produto')} | "
            f"qtd={item.get('quantidade')} | "
            f"unit={item.get('preco_unitario')} | "
            f"total={item.get('valor_total')} | "
            f"desc={item.get('desconto')}"
        )


if __name__ == '__main__':
    main()
