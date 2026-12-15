---
titulo: Normalização de nomes de produto
descricao: Algoritmo determinístico que unifica grafias diferentes do mesmo produto (acentos, pontuação, abreviações), com exemplos, dicionário de abreviações, regras de manutenção e migração.
tags: [normalizacao, produto, abreviacoes, deduplicacao, texto, migracao]
atualizado: 2026-12-14
fontes:
  - src/utils/texto.py
  - src/utils/abreviacoes.py
  - src/services/nota_confirmacao_service.py
  - src/repositories/produto_repository.py
  - scripts/migrar_normalizacao_produtos.py
  - tests/test_texto.py
---

# Normalização de nomes de produto

Cupons de lojas diferentes escrevem o mesmo produto de formas diferentes: "AÇÚCAR REFINADO", "ACUCAR REFINADO", "BISC. CHOC", "BISCOITO CHOCOLATE". Sem tratamento, cada grafia viraria um produto separado, e o histórico de preços e o ranking de gastos ficariam fragmentados. A função `normalizar_nome_produto` (`src/utils/texto.py`) gera uma forma canônica do nome para comparar produtos.

## Onde a normalização é usada

- **Na confirmação da nota** (`NotaConfirmacaoService`): cada item tem o nome normalizado. O repositório de produtos faz um `INSERT ... ON CONFLICT DO NOTHING` em `produtos.nome_normalizado` (coluna única) e, se o produto já existia, busca o existente. Assim, grafias que normalizam igual apontam para o mesmo `produto_id`.
- **Na migração de bancos antigos** (`scripts/migrar_normalizacao_produtos.py`), para preencher a coluna `nome_normalizado`.

O nome original de cada item continua guardado em `itens_produtos.produto_nome_original`. O nome de exibição do produto (`produtos.nome`) é o primeiro nome original visto.

## Algoritmo passo a passo

A ordem é fixa:

1. **Minúsculas.**
2. **Sem acentos:** decomposição Unicode NFKD e descarte das marcas de acento ("á" → "a").
3. **Separador decimal:** vírgula ou ponto entre dígitos vira ponto ("1,5" → "1.5").
4. **Pontuação vira espaço:** tudo que não é letra, dígito, espaço, ponto ou `%` vira espaço; o sublinhado também. Em seguida, pontos que não estão entre dígitos viram espaço. O `%` é preservado ("0%").
5. **Espaços:** sequências de espaços viram um só, e as pontas são removidas.
6. **Abreviações:** troca palavras inteiras (ou sequências de palavras) do dicionário pela forma por extenso, com a mais longa primeiro, numa única passada da esquerda para a direita.
7. **Espaços de novo.**

Na confirmação, o resultado ainda é cortado em 255 caracteres (tamanho da coluna). Se o nome normalizado ficar vazio (nome só com pontuação), o item é rejeitado com 422.

## Exemplos de normalização

| Na nota | Normalizado |
|---|---|
| `AÇÚCAR REFINADO` | `acucar refinado` |
| `LEITE-INTEGRAL` | `leite integral` |
| `BISC. CHOC` | `biscoito chocolate` |
| `SUCO S/AÇÚCAR 1,5L` | `suco sem acucar 1.5l` |
| `IOG. 0% GORD` | `iogurte 0% gord` |
| `REFRIG. GUARANÁ 2L` | `refrigerante guarana 2l` |
| `COCA-COLA 2L` | `coca cola 2l` |

No exemplo `SUCO S/AÇÚCAR 1,5L`: minúsculas e sem acento dão `suco s/acucar 1,5l`; a vírgula entre dígitos vira ponto (`1.5l`); a barra vira espaço (`s acucar`); a expressão `s acucar` está no dicionário e vira `sem acucar`.

## O que a normalização preserva

- **Números, tamanhos e unidades:** `2l`, `350ml`, `5kg`, `1.5l`. Um refrigerante de 2 L e um de 350 mL continuam produtos diferentes.
- **Palavras que diferenciam produtos:** `zero`, `light`, `diet`, `integral`. "Leite integral" e "leite desnatado" continuam diferentes.
- **Partes de palavras:** a troca é só por palavra inteira. `choc` vira `chocolate`, mas `chocolate` não é afetado e `chocolatudo` também não.
- **Letras soltas:** `c` e `s` sozinhos não são expandidos, porque são ambíguos. Só expressões conhecidas como `s acucar` e `c gas`.

## Dicionário de abreviações

O dicionário fica em `src/utils/abreviacoes.py` (`ABREVIACOES`). Chaves e valores já estão normalizados.

| Grupo | Abreviação → por extenso |
|---|---|
| Alimentos | achoc → achocolatado; acuc → acucar; baun → baunilha; bisc → biscoito; cerv → cerveja; choc → chocolate; frang → frango; iog → iogurte; marg → margarina; morang → morango; refri → refrigerante; refrig → refrigerante; requeij → requeijao |
| Características | desnat → desnatado; integ → integral; orig → original; semidesnat → semidesnatado; trad → tradicional |
| Com e sem | c acucar → com acucar; c gas → com gas; s acucar → sem acucar; s gas → sem gas; s lactose → sem lactose |
| Limpeza e higiene | amac → amaciante; cr dent → creme dental; deterg → detergente; papel hig → papel higienico |

## Como incluir uma abreviação

1. Adicione a chave já normalizada em `ABREVIACOES`: minúsculas, sem acento, sem pontuação, um espaço entre palavras. "S/AÇÚCAR" no cupom vira `s acucar` antes da troca, então a chave é `s acucar`.
2. Inclua só abreviações sem ambiguidade. `mac` (macarrão ou maçã) e `sab` (sabão ou sabonete) ficam de fora.
3. Não inclua unidades nem embalagens (`kg`, `ml`, `un`, `lt`, `pct`, `cx`): elas diferenciam produtos.
4. O valor não pode conter outra chave como palavra, para a troca não depender da ordem.
5. Rode `pytest tests/test_texto.py`. Os testes conferem se o dicionário está consistente.

## Garantias verificadas por testes

`tests/test_texto.py` verifica que:

- normalizar de novo não muda o resultado (idempotência);
- a saída não depende da ordem das chaves do dicionário;
- a expressão mais longa tem prioridade (`s acucar` antes de qualquer chave de uma palavra);
- partes de palavras e letras soltas não são trocadas;
- números, unidades e palavras como `zero`/`light` são preservados;
- entrada vazia ou só com pontuação vira texto vazio;
- o dicionário está normalizado e nenhuma expansão contém outra abreviação.

`tests/test_nota_confirmacao_service.py` verifica que nomes que normalizam igual viram o mesmo produto e que palavras que diferenciam produtos geram produtos diferentes.

## Limitações da normalização

- Não há IA nem comparação aproximada (fuzzy). "Biscoito recheado chocolate" e "Biscoito chocolate recheado" continuam produtos diferentes, porque a ordem das palavras muda.
- Erros de OCR não corrigidos na revisão ("MONSTFR") criam produtos novos.
- Marcas e descrições muito diferentes entre lojas para o mesmo item não são unificadas.
- A função não cadastra, mescla nem exclui produtos. Mesclar produtos é decisão manual.

## Migração de bancos antigos

Bancos criados antes da normalização não têm `produtos.nome_normalizado`, `itens_produtos.produto_nome_original` nem os índices do painel. O script `scripts/migrar_normalizacao_produtos.py` atualiza o banco no lugar:

- adiciona e preenche `produtos.nome_normalizado` (único); `produtos.nome` deixa de ser único e vira nome de exibição;
- adiciona `itens_produtos.produto_nome_original`, preenchido com o nome que o produto tinha (o texto original de cada item não era guardado);
- cria os índices do painel;
- torna `nota_fiscal.desconto` NOT NULL (nulo vira 0).

O script roda numa transação (se algo falhar, nada muda) e pode ser executado mais de uma vez. Se dois produtos existentes ficarem com o mesmo nome normalizado, ele para sem alterar nada. Uso: `python scripts/migrar_normalizacao_produtos.py`, com o Postgres no ar e o `.env` configurado. Faça backup antes com `pg_dump`.
