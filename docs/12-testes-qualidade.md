---
titulo: Testes e qualidade
descricao: Como o backend e o app de notas fiscais são testados - suítes, o que cada uma cobre, o que é simulado, testes de integração com Postgres e comandos.
tags: [testes, qualidade, pytest, jest, integracao, cobertura]
atualizado: 2026-12-14
fontes:
  - tests/
  - tests/conftest.py
  - tests/integracao/conftest.py
  - pytest.ini
  - mobile/__tests__/
  - mobile/package.json
---

# Testes e qualidade

O projeto tem testes automatizados no backend (pytest) e no app (Jest com Testing Library). Os testes unitários não precisam de Docker: o LLM e o banco são simulados.

## Como rodar os testes

Backend, na raiz (com o ambiente virtual ativo):

```bash
pytest                       # todos
pytest -m "not integracao"   # só os unitários
pytest tests/integracao      # só os de integração (Postgres no ar)
```

App, em `mobile/`:

```bash
npm test
npm run typecheck
npm run lint
```

## Estratégia de testes do backend

- **Repositórios falsos:** `tests/conftest.py` define `FakeProdutoRepository`, `FakeNotaFiscalRepository` e `FakeDashboardRepository`, que implementam as mesmas portas (`Protocol`) dos repositórios reais em memória. Os serviços são testados sem banco.
- **Data injetável:** `DashboardService` recebe a função `hoje`, então os testes de período e projeção usam uma data fixa.
- **LLM simulado:** o cliente do Ollama é substituído; os testes conferem os parâmetros enviados (schema, temperatura 0, contexto) e o tratamento das respostas.
- **OCR real:** o teste do OCR roda o RapidOCR no cupom de exemplo e baixa os modelos (~31 MB) na primeira execução.
- **API pelo cliente HTTP:** os testes de rota usam o `TestClient` do FastAPI com as dependências substituídas.

## Suítes do backend

São 90 funções de teste unitário e 11 de integração, distribuídas assim:

| Arquivo | Foco |
|---|---|
| `test_api.py` | Upload (tipo, vazio, limite, imagem inválida), erros do LLM (502, 503), extração com gravação da foto, confirmação, rollback em item inválido, `imagem_id` inválido, CORS |
| `test_api_dashboard.py` | Rotas do painel, parâmetros inválidos, mensagem de período inválido, produto inexistente (404) |
| `test_dashboard_service.py` | Período padrão, período anterior, resumo com variação e projeção, projeção fora do mês, evolução mensal e diária, dia da semana, ranking, variação de preço, economia |
| `test_nota_confirmacao_service.py` | Quantidade em KG com 3 casas, valor pago calculado ou informado, desconto, validação antes de criar produtos, data com hora, nota sem itens, data inválida, unificação de produtos pelo nome normalizado |
| `test_pipeline_service.py` | Data do LLM normalizada, data buscada no texto do OCR, desconto sempre positivo, texto vazio |
| `test_process_imagem.py` | Bytes inválidos, limite de pixels, redução sem ampliar, recorte com fundo escuro e sem recorte com fundo branco |
| `test_process_ocr.py` | Agrupamento das caixas em linhas, troca de `×` por `x`, OCR do cupom de exemplo |
| `test_process_llm.py` | Parâmetros da chamada, empresa vazia ou com cabeçalho inteiro, resposta inválida, Ollama indisponível |
| `test_texto.py` | Normalização de nomes e consistência do dicionário de abreviações |
| `test_datas.py` | Conversão e extração de datas no formato brasileiro |

## Testes de integração com Postgres

Os testes em `tests/integracao` rodam as consultas reais do painel num banco separado, `<POSTGRES_DB>_test`:

- o banco é criado se não existir, e o esquema é recriado a partir do `init.sql` a cada execução;
- cada teste roda numa transação desfeita no fim;
- o banco principal não é tocado;
- sem Postgres acessível (ou sem `POSTGRES_PASSWORD`), os testes são pulados.

Cobrem totais, meses e dias sem compra, datas exatas do período, dia da semana, ranking por gasto e por frequência, variação de preço separando unidades, detalhe do produto e unificação de produtos com grafias diferentes.

## Suítes do app

| Arquivo | Foco |
|---|---|
| `formulario.test.ts` | Conversão API ↔ formulário, validação, máscara e validade da data, soma dos itens, divergências, origem do campo, ordem da situação do item, contagem de erros |
| `revisao.test.tsx` | Tela de revisão: itens resumidos, editar/remover/adicionar e payload enviado, campo editado, desfazer remoção, destaque do que a foto não trouxe, avisos de divergência, data inválida, item com erro aberto ao salvar, erro da API |
| `gastos.test.tsx` | Tela de gastos: indicadores e gráficos, "Ver detalhes", tabela do gráfico, troca de período, período sem notas, erro e nova tentativa |
| `client.test.ts` | Sucesso, erro antes do envio, timeout, cancelamento |
| `notas.test.ts` | Envio da foto como `File` e confirmação em JSON |
| `numero.test.ts` | Formatação e leitura de números brasileiros, moeda e arredondamento |
| `periodo.test.ts` | Períodos dos filtros (inclusive virada do ano), data local, nomes de meses, texto da variação |

## Outras práticas de qualidade

- **Tipagem do contrato:** os tipos do app são gerados do OpenAPI da API (`npm run gen:api`), então mudanças nos schemas aparecem no `typecheck`.
- **Lint e typecheck** antes de concluir mudanças no app.
- **Dicionário de abreviações protegido por testes:** incluir uma abreviação inconsistente quebra `test_texto.py`.
- **Benchmark de OCR documentado** com CER por configuração; ver [05-pipeline-extracao.md](05-pipeline-extracao.md).
