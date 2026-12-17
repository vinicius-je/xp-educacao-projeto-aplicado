# Sistema de Gestão de Compras: Diagramas de Arquitetura

> Diagramas em [Mermaid](https://mermaid.js.org/). Eles aparecem renderizados no GitHub, GitLab, Notion, Obsidian e no VS Code (com a extensão *Markdown Preview Mermaid Support*).

## Visão geral

Aplicativo que lê a foto da nota fiscal de supermercado, identifica produtos e preços e monta um histórico de compras com indicadores (gasto por período, variação de preços, orçamento).

- **Fluxo:** foto → tratamento de imagem → OCR → LLM open source (qwen2.5) estrutura em JSON → usuário revisa → dados persistidos.
- **Processamento assíncrono:** a foto pode ser capturada offline e o processamento começa em até 48 h depois que houver conexão. O usuário é notificado quando a revisão estiver pronta.
- **Disponibilidade alvo:** ~99,9%, em AWS `sa-east-1` com duas AZs.
- **Picos de uso:** fins de semana, datas comemorativas e dias 1, 15 e 30 (datas de pagamento).

### Principais decisões

| Decisão | Motivo |
|---|---|
| LLM open source em vez de APIs de GPT, Claude ou Gemini | Custo previsível, dados sob domínio próprio, controle do deploy e possibilidade de refinar o modelo |
| APIs e Worker em ECS Fargate | Execução sob demanda, sem gerir servidor. Lambda não atendia o deploy de uma API completa |
| LLM em EC2 com GPU e Auto Scaling | Precisa de GPU sempre disponível e gestão própria do recurso |
| Tratamento de imagem e OCR no mesmo container | Centraliza o processamento |
| Comunicação por filas SQS | Desacoplamento e tolerância a falhas: a mensagem fica preservada se um serviço cair |
| Banco SQL único (RDS) | Simplicidade no MVP. Outros bancos podem entrar depois para relatórios |
| Firebase Cloud Messaging | Entrega push com o app inativo ou em segundo plano |

---

## 1. C4 Nível 1: Contexto

```mermaid
flowchart TB
    user["<b>Usuário (Consumidor)</b><br/>[Person]<br/><br/>Registra a foto da nota fiscal, revisa os<br/>dados extraídos e consulta análises."]

    sys["<b>Sistema de gestão de compras</b><br/>[Software System]<br/><br/>Recebe fotos de notas fiscais, trata a imagem,<br/>extrai os dados por OCR, estrutura o resultado<br/>com uma LLM local e disponibiliza os dados<br/>analíticos ao usuário."]

    fcm["<b>Firebase Cloud Messaging</b><br/>[External Software]<br/><br/>Redes de push que entregam as<br/>notificações ao dispositivo do usuário."]

    user -- "Envia foto da NF, revisa os dados<br/>da NF, consultas analíticas" --> sys
    sys -- "Envia notificação para o<br/>usuário revisar a NF" --> fcm
    fcm -. "Notifica o usuário sobre a<br/>necessidade de revisar a NF" .-> user

    classDef person fill:#08427B,stroke:#052E56,color:#fff
    classDef system fill:#1BA1E2,stroke:#0E7DB8,color:#fff
    classDef external fill:#8C8496,stroke:#6B6477,color:#fff
    class user person
    class sys system
    class fcm external
```

---

## 2. C4 Nível 2: Contêineres

```mermaid
flowchart TB
    user["<b>Usuário (Consumidor)</b><br/>[Person]<br/><br/>Registra a foto da nota fiscal, revisa os<br/>dados extraídos e consulta análises."]

    subgraph sgc["Sistema de gestão de compras [Software System]"]
        direction TB
        app["<b>Aplicativo Mobile</b><br/>[Container: Flutter]<br/><br/>Captura a foto, faz upload, exibe a revisão<br/>dos dados e os dados analíticos."]
        api["<b>API</b><br/>[Container: Python, FastAPI, ECS Fargate]<br/><br/>Endpoints de upload, persistência de NF<br/>e consultas analíticas."]
        s3["<b>Repositório para armazenar imagens</b><br/>[Container: Amazon S3]<br/><br/>Imagens originais e tratadas; disparo de evento<br/>para iniciar a pipeline quando um registro é realizado."]
        filaProc["<b>Fila de Processamento</b><br/>[Container: Amazon SQS]<br/><br/>Enfileira notas para tratamento de imagem e OCR."]
        worker["<b>Worker de Imagem/OCR</b><br/>[Container: Python, OpenCV, pytesseract, ECS Fargate]<br/><br/>Consome a Fila de Processamento, trata a imagem,<br/>grava a tratada no S3, roda o OCR e publica<br/>o texto na Fila de Estruturação."]
        filaEstr["<b>Fila de Estruturação</b><br/>[Container: Amazon SQS]<br/><br/>Enfileira textos de OCR para a LLM."]
        llm["<b>LLM</b><br/>[Container: Ollama, qwen2.5, EC2 GPU]<br/><br/>Consome a Fila de Estruturação, estrutura o texto<br/>em JSON, grava o rascunho e dispara a notificação."]
        db[("<b>Banco de dados</b><br/>[Container: Amazon RDS]<br/><br/>Persistência dos dados da NF")]
        sns["<b>Notificação</b><br/>[Container: Amazon SNS]<br/><br/>Publica o push de 'NF pronta para<br/>revisão do usuário'."]
    end

    fcm["<b>Firebase Cloud Messaging</b><br/>[External Software]<br/><br/>Envia notificação para o usuário"]

    user -- "Usa" --> app
    app -- "Envio da NF, revisão da NF,<br/>consulta analítica" --> api
    api -- "Armazenamento da NF" --> s3
    s3 -- "Disparo do evento<br/>para processamento" --> filaProc
    worker -- "Consome a fila" --> filaProc
    worker -- "Armazena a NF após<br/>tratamento da imagem" --> s3
    worker -- "Envio para fila" --> filaEstr
    llm -- "Consome a fila" --> filaEstr
    llm -- "Armazena os dados da<br/>NF como rascunho" --> db
    llm -- "Dispara notificação" --> sns
    sns -- "Dispara notificação para<br/>o aplicativo do usuário" --> fcm

    classDef person fill:#08427B,stroke:#052E56,color:#fff
    classDef container fill:#1BA1E2,stroke:#0E7DB8,color:#fff
    classDef external fill:#8C8496,stroke:#6B6477,color:#fff
    class user person
    class app,api,s3,filaProc,worker,filaEstr,llm,db,sns container
    class fcm external
    style sgc fill:none,stroke:#999,stroke-dasharray: 5 5
```

---

## 3. C4 Nível 3: Componentes da API UploadNotaFiscal e do Worker de Imagem/OCR

```mermaid
flowchart TB
    app["<b>Application Mobile</b><br/>[Container: Flutter]<br/><br/>Aplicativo mobile com o fluxo completo de captura<br/>de notas fiscais, conferência de dados e consulta analítica"]

    subgraph apiUp["API UploadNotaFiscal [Container]"]
        direction LR
        ctrl["<b>UploadNotaFiscalController</b><br/>[Componente: FastAPI router]<br/><br/>Endpoint para salvar a nota fiscal"]
        ucUp["<b>UploadNotaFiscalUseCase</b><br/>[Componente]<br/><br/>Caso de uso para armazenar<br/>a nota fiscal no S3"]
        s3a1["<b>S3Adapter</b><br/>[Adapter: Boto3]"]
        ctrl -- "Chamada do caso de uso" --> ucUp
        ucUp -- "Armazenamento da nota fiscal" --> s3a1
    end

    subgraph wk["Worker de Imagem/OCR [Container]"]
        direction TB
        ucProc["<b>ProcessarNotaFiscalUseCase</b><br/>[Componente]<br/><br/>Orquestra: tratar → salvar → OCR → publicar"]
        consumer["<b>QueueConsumer</b><br/><br/>Consome mensagem na Fila de Processamento"]
        opencv["<b>OpenCvAdapter</b><br/>[Adapter: OpenCV]<br/><br/>Interface para abstração das funções<br/>de tratamento de imagem"]
        s3a2["<b>S3Adapter</b><br/>[Adapter: Boto3]"]
        tess["<b>PytesseractAdapter</b><br/>[Adapter: pytesseract]<br/><br/>Interface para abstração das funções<br/>de processamento OCR"]
        publisher["<b>QueuePublisher</b><br/><br/>Publica mensagem na Fila de Estruturação"]

        ucProc -- "Consome a Fila de<br/>Processamento periodicamente" --> consumer
        ucProc -- "Implementa o contrato para<br/>tratamento da imagem" --> opencv
        ucProc -- "Persiste/requisita a imagem<br/>tratada para OCR" --> s3a2
        ucProc -- "Implementa o<br/>contrato para OCR" --> tess
        ucProc -- "Publica a mensagem na<br/>Fila de Estruturação" --> publisher
    end

    app -- "Envio da nota fiscal" --> ctrl
    s3a1 -- "Publica a mensagem para<br/>Fila de Processamento" --> consumer

    classDef container fill:#1BA1E2,stroke:#0E7DB8,color:#fff
    classDef component fill:#29A8E0,stroke:#0E7DB8,color:#fff
    class app container
    class ctrl,ucUp,s3a1,ucProc,consumer,opencv,s3a2,tess,publisher component
    style apiUp fill:none,stroke:#999,stroke-dasharray: 5 5
    style wk fill:none,stroke:#999,stroke-dasharray: 5 5
```

---

## 4. C4 Nível 3: Componentes da LLM

```mermaid
flowchart TB
    subgraph llmC["LLM [Container]"]
        direction TB
        uc["<b>EstruturarNotaFiscalUseCase</b><br/>[Component]<br/><br/>Orquestra o processamento de<br/>estruturação da nota fiscal"]
        consumer["<b>QueueConsumer</b><br/><br/>Consome mensagem na Fila de Estruturação"]
        ollama["<b>Ollama</b><br/>[Component: Ollama]<br/><br/>Plataforma de execução de<br/>Modelos de Linguagem Grandes (LLMs)"]
        adapter["<b>LLMAdapter</b><br/>[Adapter: qwen2.5]<br/><br/>Adaptador para o modelo qwen2.5"]
        publisher["<b>QueuePublisher</b><br/><br/>Publica mensagem na Fila de Notificação"]

        uc -- "Consome a mensagem da<br/>Fila de Estruturação" --> consumer
        uc -- "Chama o serviço para<br/>execução da LLM" --> ollama
        ollama -- "Envia os dados da nota<br/>fiscal para estruturação" --> adapter
        ollama -- "Retorno dos dados da<br/>nota fiscal em JSON" --> uc
        uc -- "Publica mensagem para notificar<br/>o usuário da revisão da nota fiscal" --> publisher
    end

    fcm["<b>Firebase Cloud Messaging</b><br/>[External Software]<br/><br/>Envia notificação para o usuário"]
    app["<b>Application Mobile</b><br/>[Container: Flutter]<br/><br/>Aplicativo mobile com o fluxo completo de captura<br/>de notas fiscais, conferência de dados e consulta analítica"]

    publisher -- "Envio da mensagem para notificar<br/>o usuário via aplicativo mobile" --> fcm
    fcm -- "Notificação via aplicativo mobile solicitando<br/>revisão da nota fiscal para o usuário" --> app

    classDef container fill:#1BA1E2,stroke:#0E7DB8,color:#fff
    classDef component fill:#29A8E0,stroke:#0E7DB8,color:#fff
    classDef external fill:#8C8496,stroke:#6B6477,color:#fff
    class app container
    class uc,consumer,ollama,adapter,publisher component
    class fcm external
    style llmC fill:none,stroke:#999,stroke-dasharray: 5 5
```

---

## 5. Arquitetura na AWS: fluxo de mensagens

```mermaid
flowchart TB
    dev1(["📱 Dispositivo Móvel"])

    subgraph aws["AWS"]
        direction TB
        api["🟧 API UploadNotaFiscal<br/>(ECS Fargate)"]
        s3["🪣 S3"]
        sqs["📨 SQS<br/>Filas: Processamento · Estruturação · Notificação"]
        worker["🟧 Worker Imagem/OCR<br/>(ECS Fargate)"]
        llm["🖥️ LLM<br/>(EC2 GPU)"]

        api -- "Armazenamento da nota fiscal" --> s3
        s3 -- "Envio da mensagem para<br/>fila de Processamento" --> sqs
        worker -- "Consome mensagem da<br/>fila de Processamento" --> sqs
        worker -- "Armazenamento da imagem<br/>tratada para OCR" --> s3
        worker -- "Envio da mensagem para<br/>fila de Estruturação" --> sqs
        llm -- "Consome mensagem da<br/>fila de Estruturação" --> sqs
        llm -- "Envio da mensagem na<br/>fila de Notificação" --> sqs
    end

    fcm(["☁️ Firebase Cloud Messaging"])
    dev2(["📱 Dispositivo Móvel"])

    dev1 -- "Envio da nota fiscal" --> api
    fcm -- "Consome a mensagem na<br/>fila de Notificação" --> sqs
    fcm -- "Envia notificação ao usuário" --> dev2

    classDef compute fill:#ED7100,stroke:#B35500,color:#fff
    classDef storage fill:#7AA116,stroke:#5A7710,color:#fff
    classDef queue fill:#E7157B,stroke:#B0105D,color:#fff
    classDef device fill:#8E44AD,stroke:#6C3483,color:#fff
    classDef ext fill:#3498DB,stroke:#21618C,color:#fff
    class api,worker,llm compute
    class s3 storage
    class sqs queue
    class dev1,dev2 device
    class fcm ext
    style aws fill:none,stroke:#333,stroke-dasharray: 5 5
```

---

## 6. Infraestrutura: alta disponibilidade multi-AZ

Load Balancer com health check como ponto de entrada, serviços replicados em duas AZs, escalabilidade horizontal automática e RDS Multi-AZ com backup.

```mermaid
flowchart TB
    dev(["📱 Dispositivo Móvel"])

    subgraph vpc["VPC"]
        direction TB
        lb["⚖️ Load Balancer"]

        subgraph az1["sa-east-1a"]
            direction TB
            api1["🟧 APIs"]
            wk1["🟧 Worker Imagem/OCR"]
            llm1["🖥️ LLM<br/>(Auto Scaling)"]
        end

        subgraph az2["sa-east-1b"]
            direction TB
            api2["🟧 APIs"]
            wk2["🟧 Worker Imagem/OCR"]
            llm2["🖥️ LLM<br/>(Auto Scaling)"]
        end

        nat["🔀 NAT Gateway"]

        subgraph multi["multi-AZ"]
            direction LR
            s3["🪣 S3"]
            sqs["📨 SQS"]
            rds[("🗄️ RDS<br/>+ RDS DB Backup")]
        end

        lb --> az1
        lb --> az2
        az1 --> nat
        az2 --> nat
        az1 --> multi
        az2 --> multi
    end

    dev --> lb

    classDef compute fill:#ED7100,stroke:#B35500,color:#fff
    classDef net fill:#8C4FFF,stroke:#6A3BC2,color:#fff
    classDef storage fill:#7AA116,stroke:#5A7710,color:#fff
    classDef queue fill:#E7157B,stroke:#B0105D,color:#fff
    classDef db fill:#C925D1,stroke:#9A1CA0,color:#fff
    classDef device fill:#8E44AD,stroke:#6C3483,color:#fff
    class api1,wk1,llm1,api2,wk2,llm2 compute
    class lb,nat net
    class s3 storage
    class sqs queue
    class rds db
    class dev device
    style vpc fill:none,stroke:#333,stroke-dasharray: 5 5
    style az1 fill:none,stroke:#666,stroke-dasharray: 3 3
    style az2 fill:none,stroke:#666,stroke-dasharray: 3 3
    style multi fill:none,stroke:#666,stroke-dasharray: 3 3
```

---

## 7. Diagrama de Redes

Só o Load Balancer e o NAT Gateway ficam na sub-rede pública. APIs e Worker (Fargate), LLM (EC2) e RDS ficam em sub-redes privadas separadas, porque têm regras de firewall e saída externa diferentes. S3 e SQS são acessados via VPC endpoint.

```mermaid
flowchart TB
    dev(["📱 Dispositivo Móvel"])

    subgraph vpc["VPC 10.0.0.0/16"]
        direction TB

        subgraph pub["Sub-rede pública 10.0.0.0/24"]
            direction LR
            lb["⚖️ Load Balancer<br/>Distribuição de carga"]
            nat["🔀 NAT Gateway"]
        end

        subgraph az1["sa-east-1a"]
            direction TB
            subgraph app1["Sub-rede privada 10.0.10.0/24"]
                direction LR
                a1up["API UploadNotaFiscal"]
                a1da["API DadosAnaliticos"]
                a1rv["API RevisaoNotaFiscal"]
                a1wk["Worker Imagem/OCR"]
            end
            subgraph llmNet1["Sub-rede privada 10.0.20.0/24"]
                llm1["🖥️ LLM"]
            end
            subgraph dbNet1["Sub-rede privada 10.0.30.0/24"]
                rds1[("🗄️ RDS")]
            end
        end

        subgraph az2["sa-east-1b"]
            direction TB
            subgraph app2["Sub-rede privada 10.0.11.0/24"]
                direction LR
                a2up["API UploadNotaFiscal"]
                a2da["API DadosAnaliticos"]
                a2rv["API RevisaoNotaFiscal"]
                a2wk["Worker Imagem/OCR"]
            end
            subgraph llmNet2["Sub-rede privada 10.0.21.0/24"]
                llm2["🖥️ LLM"]
            end
            subgraph dbNet2["Sub-rede privada 10.0.31.0/24"]
                rds2[("🗄️ RDS")]
            end
        end

        subgraph svc["Serviços da AWS (acesso via VPC endpoint)"]
            direction LR
            s3["🪣 S3"]
            sqs["📨 SQS"]
        end
    end

    internet(("🌐 Internet"))

    dev -- "Requisição ao sistema" --> lb
    lb --> app1
    lb --> app2
    app2 -- "Requisição externa" --> nat
    nat --> internet
    llmNet1 --> svc
    llmNet2 --> svc

    classDef compute fill:#ED7100,stroke:#B35500,color:#fff
    classDef net fill:#8C4FFF,stroke:#6A3BC2,color:#fff
    classDef storage fill:#7AA116,stroke:#5A7710,color:#fff
    classDef queue fill:#E7157B,stroke:#B0105D,color:#fff
    classDef db fill:#C925D1,stroke:#9A1CA0,color:#fff
    classDef device fill:#8E44AD,stroke:#6C3483,color:#fff
    class a1up,a1da,a1rv,a1wk,a2up,a2da,a2rv,a2wk,llm1,llm2 compute
    class lb,nat net
    class s3 storage
    class sqs queue
    class rds1,rds2 db
    class dev device
    style vpc fill:none,stroke:#333,stroke-dasharray: 5 5
    style pub fill:#F4F6F8,stroke:#888,stroke-dasharray: 3 3
    style az1 fill:#E3EEFA,stroke:#5B8DD6
    style az2 fill:#E6F4E6,stroke:#5BAA5B
    style svc fill:#FFF8E1,stroke:#C9A227
```

### Security Groups (menor privilégio)

| Security Group | Componentes | Regra principal |
|---|---|---|
| `sg-alb` | Load Balancer | Entrada: HTTPS da internet · Saída: só `sg-api` |
| `sg-api` | APIs UploadNotaFiscal, DadosAnaliticos, RevisaoNotaFiscal | Entrada: só `sg-alb` · Saída: `sg-rds` e `sg-vpce` |
| `sg-worker` | Worker Imagem/OCR | SG próprio, separado das APIs |
| `sg-llm` | LLM (EC2 GPU) | SG próprio |
| `sg-rds` | RDS | Acesso só pelos SGs autorizados |
| `sg-vpce` | Endpoints S3/SQS | Acesso privado aos serviços AWS |

---

## 8. Recuperação de desastres

| Componente | RTO | RPO | Mecanismo |
|---|---|---|---|
| APIs (Fargate) | 1 min | 0 | Multi-AZ + Auto Scaling recria as tasks e o ALB tira a instância com falha |
| Worker Imagem/OCR (Fargate) | 1 min | 0 | Novo deploy em AZ saudável. A mensagem fica preservada no SQS |
| LLM (EC2 GPU) | 5 min | 0 | Instância recriada via ASG e retoma pela fila |
| Banco de dados (RDS) | 2 min | 5 min | Failover automático Multi-AZ, PITR e snapshots |
| Imagens (S3) | imediato | 0 | Versionamento e replicação opcional entre regiões |
| Filas (SQS) | imediato | 0 | Serviço gerenciado multi-AZ |

Os serviços de aplicação são stateless, então o RPO deles é zero. Se o RDS perder dados, as notas podem ser reprocessadas a partir das imagens guardadas no S3.

---

## 9. Política de backup (RDS)

| Configuração | Valor |
|---|---|
| Frequência | Diária |
| Janela | 00h às 7h |
| Retenção | 30 dias |
| Snapshot manual antes de deploys | Ativado |
| Criptografia | Ativada (armazenado no S3) |
| Versionamento | Ativado |
| Controle de acesso | IAM |
| Alerta de falha | Ativado |
| Teste de restauração | Trimestral |
