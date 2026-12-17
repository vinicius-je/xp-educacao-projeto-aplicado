# Projeto Aplicado: entrega

> Voltar ao [índice do repositório](../README.md).

Material entregue ao Projeto Aplicado (XP Educação): o relatório final e os diagramas de arquitetura do sistema de gestão de compras a partir de notas fiscais de supermercado.

## Arquivos

| Arquivo | Conteúdo |
|---|---|
| [Relatório do Projeto Aplicado.pdf](<Relatório do Projeto Aplicado.pdf>) | Relatório final do projeto (PDF) |
| [diagramas-arquitetura.md](diagramas-arquitetura.md) | Diagramas em Mermaid: C4, arquitetura na AWS, infraestrutura, redes, recuperação de desastres e backup |

## Índice dos diagramas

| Seção | Do que trata |
|---|---|
| [Visão geral](diagramas-arquitetura.md#visão-geral) | Fluxo do sistema, processamento assíncrono, disponibilidade alvo e picos de uso |
| [Principais decisões](diagramas-arquitetura.md#principais-decisões) | LLM open source, ECS Fargate, EC2 com GPU, filas SQS, RDS e Firebase |
| [1. C4 Nível 1: Contexto](diagramas-arquitetura.md#1-c4-nível-1-contexto) | Usuário, sistema e Firebase Cloud Messaging |
| [2. C4 Nível 2: Contêineres](diagramas-arquitetura.md#2-c4-nível-2-contêineres) | App mobile, APIs, worker, LLM, filas, banco e armazenamento |
| [3. C4 Nível 3: API e Worker](diagramas-arquitetura.md#3-c4-nível-3-componentes-da-api-uploadnotafiscal-e-do-worker-de-imagemocr) | Componentes da API UploadNotaFiscal e do Worker de Imagem/OCR |
| [4. C4 Nível 3: LLM](diagramas-arquitetura.md#4-c4-nível-3-componentes-da-llm) | Componentes do serviço de LLM |
| [5. Arquitetura na AWS](diagramas-arquitetura.md#5-arquitetura-na-aws-fluxo-de-mensagens) | Fluxo de mensagens entre os serviços na AWS |
| [6. Alta disponibilidade](diagramas-arquitetura.md#6-infraestrutura-alta-disponibilidade-multi-az) | Infraestrutura multi-AZ |
| [7. Diagrama de redes](diagramas-arquitetura.md#7-diagrama-de-redes) | VPC, sub-redes públicas e privadas, NAT Gateway e VPC endpoints |
| [Security Groups](diagramas-arquitetura.md#security-groups-menor-privilégio) | Regras de menor privilégio entre os componentes |
| [8. Recuperação de desastres](diagramas-arquitetura.md#8-recuperação-de-desastres) | RTO e RPO por componente |
| [9. Política de backup](diagramas-arquitetura.md#9-política-de-backup-rds) | Frequência, retenção e testes de restauração do RDS |

## Observação

Os diagramas descrevem a arquitetura alvo na AWS. A arquitetura que roda hoje (Docker local: API, Ollama e Postgres) está em [docs/04-arquitetura.md](../docs/04-arquitetura.md).
