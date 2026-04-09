# Desafio Full-stack - Crash Game 🎮

## Bem-vindo à Jungle Gaming 🦧

A **Jungle Gaming** é uma software house especializada em iGaming — desenvolvemos plataformas de cassino online com tecnologia de ponta: NestJS, Bun, TanStack, DDD e arquitetura orientada a eventos. Somos apaixonados por engenharia de software e acreditamos que grandes produtos nascem de grandes times.

Este desafio é a porta de entrada para fazer parte desse time. Ele foi desenhado para refletir problemas reais do nosso dia a dia: sistemas distribuídos, tempo real, precisão monetária, experiência de usuário e arquitetura bem pensada.

Não esperamos perfeição — esperamos raciocínio claro, código limpo e decisões justificadas. Mostre como você pensa e como você constrói.

---

## Visão Geral 📖

Um **Crash Game** é um jogo de cassino multiplayer em tempo real: um multiplicador sobe a partir de `1.00x` e pode "crashar" a qualquer momento. Jogadores apostam antes da rodada e precisam sacar (cash out) antes do crash para garantir os ganhos — caso contrário, perdem a aposta.

Você deve construir o **backend** (engine do jogo, carteira, comunicação em tempo real) e o **frontend** (UI com animações, interface de apostas, histórico).

**Autenticação não faz parte do escopo.** O projeto já vem com Keycloak configurado — fique à vontade para substituí-lo por Auth0 ou Okta se preferir.

---

## Regras do Jogo 🎲

1. **Fase de Apostas** — Janela configurável (ex: 10s) para apostar. Cada jogador pode fazer apenas **uma aposta por rodada**.
2. **Início da Rodada** — O multiplicador começa em `1.00x` e sobe continuamente.
3. **Cash Out** — O jogador pode sacar a qualquer momento durante a rodada. Pagamento = `aposta × multiplicador atual`. Após sacar, não pode reentrar.
4. **Crash** — O multiplicador para em um ponto pré-determinado. Quem não sacou perde a aposta.
5. **Fim da Rodada** — Resultados revelados, saldos atualizados, nova fase de apostas começa.

**Restrições:**

- Aposta mínima: `1.00` / Máxima: `1.000,00`
- Saldo insuficiente → aposta rejeitada
- Sem aposta na rodada → não pode sacar
- Rodada ativa → não pode apostar (apenas na fase de apostas)

---

## Arquitetura 🏗️

```
                        ┌──────────────────────────┐
                        │        Frontend           │
                        │   (React + Tailwind CSS)  │
                        └─────┬────────────┬────────┘
                           HTTP/REST    WebSocket
                              │            │
                        ┌─────▼────────────▼────────┐
                        │         Kong               │
                        │      (API Gateway)         │
                        └─────┬────────────┬────────┘
                              │            │
                    ┌─────────▼──┐   ┌─────▼────────┐
                    │   Game     │   │   Wallet     │
                    │  Service   │   │   Service    │
                    │  (NestJS)  │   │   (NestJS)   │
                    └──┬─────┬──┘   └──────┬───────┘
                       │     └──────┬──────┘
                  ┌────▼────┐  ┌────▼──────────┐
                  │PostgreSQL│  │ RabbitMQ/SQS  │
                  └─────────┘  └───────────────┘

              ┌─────────────────┐
              │    Keycloak     │
              │  (IdP — OIDC)   │
              └─────────────────┘
```

---

## Tech Stack Aceita 🛠️

| Camada          | Tecnologia                                                        |
| --------------- | ----------------------------------------------------------------- |
| **Runtime**     | Bun (latest)                                                      |
| **Backend**     | NestJS + TypeScript (strict mode)                                 |
| **Banco**       | PostgreSQL 18+ com ORM (MikroORM, Prisma ou TypeORM)              |
| **Mensageria**  | RabbitMQ, Kafka Ou AWS SQS (Via LocalStack)                       |
| **API Gateway** | Kong ou AWS API Gateway                                           |
| **IdP**         | Keycloak (preferido), Auth0 ou Okta                               |
| **WebSocket**   | `@nestjs/websockets` + `socket.io` ou `ws`                        |
| **Frontend**    | Next.js, Vite ou Tanstack Start                                   |
| **Estilo**      | Tailwind CSS v4 + shadcn/ui                                       |
| **Estado**      | TanStack Query (server state) + Zustand ou Context (client state) |
| **Testes**      | Bun test runner ou Vitest                                         |
| **Docs**        | Swagger / OpenAPI (`@nestjs/swagger`)                             |
| **Infra**       | Docker Compose                                                    |

---

## Modelo de Domínio 🧩

O sistema é dividido em dois bounded contexts:

### Game Service

Responsável pelo ciclo de vida da rodada, apostas, lógica de crash, provably fair e WebSocket.

- **Round** — Agregado principal. Gerencia o ciclo de vida completo de uma rodada.
- **Bet** — Aposta de um jogador em uma rodada.
- **Crash Point** — Multiplicador pré-determinado onde a rodada termina (gerado via algoritmo provably fair).

Cabe a você modelar os estados, transições, invariantes e regras de negócio de cada entidade.

### Wallet Service

Responsável pela carteira do jogador: saldo, operações de crédito e débito.

- **Wallet** — Uma por jogador. **Nunca use ponto flutuante para dinheiro** — use centavos inteiros (`BIGINT`), `NUMERIC` ou biblioteca Decimal.

### Comunicação entre serviços

Game e Wallet se comunicam **assincronamente via RabbitMQ/SQS**. Você deve projetar os eventos, fluxos e estratégias de compensação necessários para garantir consistência entre os serviços.

O design dessa comunicação é **parte central da avaliação**.

---

## Algoritmo Provably Fair 🔐

O crash point de cada rodada deve ser **verificável pelo jogador** — garantindo que o resultado foi pré-determinado e não manipulado após as apostas.

Pesquise como algoritmos provably fair funcionam em crash games. Conceitos relevantes: hash chains, HMAC, seeds, house edge. O jogador deve ser capaz de verificar independentemente o crash point de qualquer rodada passada.

A implementação desse algoritmo (geração, cálculo e verificação) faz parte da avaliação.

---

## Referência da API 📡

Todos os endpoints são acessados via **Kong** (`http://localhost:8000`).

### REST

#### Wallet Service — `/wallets`

| Método | Endpoint      | Auth | Descrição                                |
| ------ | ------------- | ---- | ---------------------------------------- |
| `POST` | `/wallets`    | Sim  | Cria carteira para o jogador autenticado |
| `GET`  | `/wallets/me` | Sim  | Retorna carteira e saldo do jogador      |

> Crédito e débito **não** são expostos via REST — acontecem via message broker.

#### Game Service — `/games`

| Método | Endpoint                        | Auth | Descrição                                  |
| ------ | ------------------------------- | ---- | ------------------------------------------ |
| `GET`  | `/games/rounds/current`         | Não  | Estado da rodada atual com apostas         |
| `GET`  | `/games/rounds/history`         | Não  | Histórico paginado de rodadas              |
| `GET`  | `/games/rounds/:roundId/verify` | Não  | Dados de verificação provably fair         |
| `GET`  | `/games/bets/me`                | Sim  | Histórico de apostas do jogador (paginado) |
| `POST` | `/games/bet`                    | Sim  | Fazer aposta na rodada atual               |
| `POST` | `/games/bet/cashout`            | Sim  | Sacar no multiplicador atual               |

### WebSocket

A conexão WebSocket é usada exclusivamente para **comunicação do servidor para o cliente** (push de eventos em tempo real). Todas as ações do jogador (apostar, sacar) são feitas via REST.

Você deve projetar os eventos que o servidor emite para manter todos os clientes sincronizados em tempo real. Considere quais informações o frontend precisa receber para:

- Saber quando uma nova rodada começa e quando a fase de apostas termina
- Acompanhar o multiplicador durante a rodada
- Saber quando a rodada crashou (e os dados de verificação)
- Ver as apostas e cash outs dos outros jogadores em tempo real

O design dos eventos WebSocket, seus payloads e a estratégia de sincronização do multiplicador fazem parte da avaliação.

---

## Requisitos do Frontend 🖥️

### Página de Login

Redirect para Keycloak (OIDC authorization code flow). Tratar callback e armazenar tokens.

### Página do Jogo (Principal)

**Gráfico do Crash** — Multiplicador animado subindo de `1.00x`, curva visual, indicação clara do crash, exibição do hash da seed antes da rodada.

**Controles de Aposta** — Input de valor com validação, botão "Apostar" (habilitado só na fase de apostas), botão "Cash Out" (habilitado só durante rodada ativa com aposta pendente, exibindo pagamento potencial), timer de contagem regressiva.

**Apostas da Rodada Atual** — Lista em tempo real de todas as apostas, mostrando username, valor e status. Destacar cash outs.

**Histórico de Rodadas** — Últimos ~20 crash points, com código de cores (vermelho = crash baixo, verde = crash alto).

**Info do Jogador** — Saldo atual em destaque, username (do JWT).

### UI/UX

- **Dark mode** — Estética de cassino (fundo escuro, acentos vibrantes/neon)
- **Responsivo** — Desktop e mobile
- **Animações** — Curva suave, feedback de cashout, animação de crash
- **Loading states** — Skeletons ou spinners
- **Erros** — Toast notifications (saldo insuficiente, erro de rede, etc.)

---

## Infraestrutura e Setup 🐳

### Pré-requisitos

- Bun >= 1.x
- Docker & Docker Compose

### Stack pré-configurada

O repositório já inclui `docker-compose.yml` e arquivos de suporte prontos para uso:

| Serviço        | Imagem                             | Portas                                  |
| -------------- | ---------------------------------- | --------------------------------------- |
| PostgreSQL     | `postgres:18.3-alpine`             | `5432` (databases: `games` e `wallets`) |
| RabbitMQ       | `rabbitmq:4.2.4-management-alpine` | `5672` (AMQP), `15672` (UI)             |
| Keycloak       | `quay.io/keycloak/keycloak:26.5.5` | `8080`                                  |
| Kong           | `kong:3.9.1`                       | `8000` (proxy), `8001` (admin)          |
| Frontend       | —                                  | `http://localhost:3000`                 |
| Game Service   | —                                  | `http://localhost:4001`                 |
| Wallet Service | —                                  | `http://localhost:4002`                 |

**Você pode modificar qualquer parte da infra.** Prefere SQS ao invés de RabbitMQ? Outro API Gateway? Outro IdP? Fique à vontade. O único requisito é que **`bun run docker:up` suba tudo sem nenhum passo manual** — incluindo realm do Keycloak, config do Kong e migrations de banco.

### Keycloak

O realm `crash-game` é importado automaticamente no `docker:up`. Nenhuma configuração manual necessária.

| Item           | Valor                                                                      |
| -------------- | -------------------------------------------------------------------------- |
| Admin UI       | `http://localhost:8080` (`admin` / `admin`)                                |
| Realm          | `crash-game`                                                               |
| Client ID      | `crash-game-client` (public, PKCE S256)                                    |
| Usuário teste  | `player` / `player123`                                                     |
| OIDC discovery | `http://localhost:8080/realms/crash-game/.well-known/openid-configuration` |

### Scaffold dos serviços de aplicação

**Backend — pronto.** Ambos os serviços já possuem scaffold NestJS funcional com estrutura DDD e rota `GET /health`. Estão integrados ao `docker-compose.yml` e roteados pelo Kong.

| Serviço        | Porta direta | Via Kong                          |
| -------------- | ------------ | --------------------------------- |
| Game Service   | `4001`       | `http://localhost:8000/games/*`   |
| Wallet Service | `4002`       | `http://localhost:8000/wallets/*` |

Cada serviço tem:

- Estrutura de camadas DDD: `domain/`, `application/`, `infrastructure/`, `presentation/`
- `tests/unit/` e `tests/e2e/` prontos para receber os testes
- `packages/` na raiz do monorepo para pacotes compartilhados entre serviços (ex: `@crash/eslint`)

**Frontend — a implementar.** A pasta `frontend/` existe mas o scaffold é responsabilidade do candidato. Use o framework de sua preferência:

- **Vite + React** — opção mais leve, ideal se quiser controle total
- **Next.js** — SSR out-of-the-box, boa escolha para SEO e rotas
- **TanStack Start** — preferido na stack da Jungle Gaming

O placeholder no `docker-compose.yml` está comentado — descomente e adapte com seu `Dockerfile` e porta após criar o scaffold.

### Variáveis de ambiente

As credenciais de infraestrutura (PostgreSQL, RabbitMQ, Keycloak) estão hardcoded no `docker-compose.yml` — são valores de desenvolvimento local, sem necessidade de `.env` no root.

Cada serviço possui `.env.example` com as variáveis necessárias. Copie para `.env` antes de rodar fora do Docker:

```bash
cp services/games/.env.example services/games/.env
cp services/wallets/.env.example services/wallets/.env
```

**Você pode modificar qualquer parte da infra.** Prefere SQS ao invés de RabbitMQ? Outro API Gateway? Outro IdP? Fique à vontade. O único requisito é que **`bun run docker:up` suba tudo**.

### Comandos

```bash
git clone https://github.com/junglegaming/fullstack-challenge
cd fullstack-challenge
bun install
bun run docker:up      # Sobe tudo (infra + serviços + frontend)
bun run docker:down    # Para os containers
bun run docker:prune   # Remove tudo (containers, volumes, imagens)
```

---

## Estrutura do Projeto 📁

> Estrutura sugerida — pode adaptar, desde que mantenha a separação de camadas DDD (domain → application → infrastructure → presentation).

```
fullstack-challenge/
├── services/
│   ├── games/
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── domain/
│   │   │   ├── application/
│   │   │   ├── infrastructure/
│   │   │   └── presentation/
│   │   ├── tests/ (unit/ + e2e/)
│   │   ├── Dockerfile
│   │   ├── .env
│   │   └── package.json
│   └── wallets/
│       ├── src/
│       │   ├── main.ts
│       │   ├── app.module.ts
│       │   ├── domain/
│       │   ├── application/
│       │   ├── infrastructure/
│       │   └── presentation/
│       ├── tests/ (unit/ + e2e/)
│       ├── Dockerfile
│       ├── .env
│       └── package.json
├── packages/                          # Pacotes compartilhados entre serviços
│   │                                  # Ex: @crash/eslint
│   └── (pacotes serão adicionados aqui)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── stores/
│   ├── Dockerfile
│   ├── .env
│   └── package.json
├── docker/
│   ├── kong/kong.yml
│   ├── keycloak/realm-export.json
│   └── postgres/init-databases.sh
├── docker-compose.yml
├── package.json
└── README.md
```

---

## Testes 🧪

### Obrigatórios

**Unitários (camada de domínio):**

- Ciclo de vida do Round (transições de estado, violação de invariantes)
- Lógica de Bet (cálculo de cashout, transições de status, validação de valor)
- Wallet (crédito, débito, saldo insuficiente, precisão monetária)
- Provably fair (cálculo determinístico do crash point, verificação da hash chain)

**E2E (camada de API):**

- Apostar → multiplicador sobe → cashout → saldo atualizado
- Apostar → crash → aposta perdida
- Erros de validação (saldo insuficiente, aposta dupla, aposta durante rodada ativa)

### Comandos

```bash
cd services/games && bun test tests/unit
cd services/wallets && bun test tests/unit
cd services/games && bun test tests/e2e     # requer docker:up
cd frontend && bun test
```

---

---

## Critérios de Avaliação 📊

### Eliminatórios (todos devem passar)

- `bun run docker:up` sobe tudo sem passos manuais
- Gameplay funciona (apostar → multiplicador → cashout/crash → liquidação)
- Dois serviços separados comunicando via RabbitMQ/SQS
- Sincronização em tempo real (múltiplas abas mostram o mesmo estado)
- Precisão monetária (sem ponto flutuante para dinheiro, saldo nunca negativo)
- Autenticação via IdP (Keycloak/Auth0/Okta) — backend valida JWTs
- Testes existem (unitários + E2E)

### Pontuação

| Critério                | Peso | O que é avaliado                                                                  |
| ----------------------- | ---- | --------------------------------------------------------------------------------- |
| **DDD e Arquitetura**   | 25%  | Bounded contexts, agregados, value objects, separação de camadas, design de sagas |
| **Qualidade de Código** | 20%  | TypeScript strict, estilo consistente, nomes significativos, sem código morto     |
| **Testes**              | 20%  | Cobertura de happy path + cenários de erro                                        |
| **Frontend/UX**         | 15%  | Animações, responsividade, estética de cassino, loading states                    |
| **Provably Fair**       | 10%  | Hash chain, endpoint de verificação, cálculo correto                              |
| **Histórico Git**       | 10%  | Commits atômicos, mensagens claras, progressão lógica                             |

### Desclassificação Imediata

- Aritmética de ponto flutuante para valores monetários
- `bun run docker:up` não funciona
- Sem testes
- Código plagiado/gerado por IA sem entendimento (haverá arguição)

---

## Entrega 📦

| Item                 | Requisito                                                |
| -------------------- | -------------------------------------------------------- |
| **Repositório**      | GitHub público                                           |
| **README**           | Instruções de setup, decisões de arquitetura, trade-offs |
| **Docker Compose**   | `bun run docker:up` sobe tudo                            |
| **Usuário de teste** | Pré-configurado no Keycloak com saldo na carteira        |
| **Prazo**            | **5 dias corridos** a partir do recebimento              |

---

## Bônus ⭐

Não obrigatórios, mas diferenciam candidatos excepcionais:

- **Outbox/Inbox transacional** — Garantia de at-least-once delivery e exactly-once processing
- **Auto cashout** — Jogador define multiplicador alvo para saque automático
- **Auto bet** — Configuração de apostas automáticas com estratégia (ex: Martingale, valor fixo) e stop-loss configurável
- **Observabilidade** — OpenTelemetry + Prometheus + Grafana para métricas de jogo (RTP, volume de apostas, latência de eventos WebSocket)
- **Seed determinística para testes E2E** — Script que popula banco e broker com estado consistente e reproduzível, permitindo simular cenários específicos (ex: crash em 1.5x, sequência de rodadas)
- **Efeitos sonoros** — Feedback de áudio para aposta, cashout, crash
- **Leaderboard** — Top jogadores por lucro (24h/semana)
- **CI pipeline** — GitHub Actions rodando testes no push
- **Playwright** — Testes E2E de ponta a ponta simulando fluxos reais do jogador no browser
- **Rate limiting** — Via Kong ou na aplicação
- **Storybook** — Biblioteca de componentes
- **Fórmula da curva na UI** — Exibir a fórmula para transparência

---

## Dúvidas? ❓

Entre em contato com o recrutador.

Boa sorte — e que o multiplicador esteja ao seu favor! 🎲

---

# Implementação — Decisões de Arquitetura e Trade-offs

## Setup Rápido

```bash
git clone <repo-url>
cd fullstack-challenge
bun install
bun run docker:up   # Sobe tudo: Postgres, RabbitMQ, Keycloak, Kong, Games, Wallets, Frontend, Prometheus, Grafana
```

Nenhum passo manual necessário. O Keycloak importa o realm automaticamente, o Kong carrega rotas via declarative config, e os bancos são criados no init do Postgres.

### URLs

| Serviço | URL | Credenciais |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | — |
| **Keycloak Admin** | http://localhost:8080 | admin / admin |
| **Kong Gateway** | http://localhost:8000 | — |
| **Kong Admin API** | http://localhost:8001 | — |
| **RabbitMQ Management** | http://localhost:15672 | admin / admin |
| **Grafana** | http://localhost:3001 | admin / admin |
| **Prometheus** | http://localhost:9090 | — |
| **Game Service Swagger** | http://localhost:4001/docs | — |
| **Wallet Service Swagger** | http://localhost:4002/docs | — |
| **Game Metrics** | http://localhost:4001/metrics | — |
| **Wallet Metrics** | http://localhost:4002/metrics | — |

### Usuários de teste

| Usuário | Senha | Descrição |
|---------|-------|-----------|
| `player` | `player123` | Jogador pré-configurado no Keycloak |

O sistema também permite registro de novos usuários via Keycloak. A wallet é criada automaticamente no primeiro login com saldo inicial de R$ 100,00.

### Comandos úteis

```bash
bun run docker:up      # Sobe tudo
bun run docker:down    # Para os containers
bun run docker:prune   # Remove tudo (containers, volumes, imagens)

# Testes
cd services/games && bun test tests/unit      # Unitários do Game Service
cd services/wallets && bun test tests/unit    # Unitários do Wallet Service
cd services/games && bun test tests/e2e       # E2E (requer docker:up)
```

---

## Decisões de Arquitetura

### DDD e Bounded Contexts

O sistema é dividido em dois bounded contexts com responsabilidades claras:

**Game Service** (`services/games/`) — Ciclo de vida das rodadas, apostas e lógica de crash.
- `Round` — Agregado principal. Gerencia estados: `WAITING → BETTING → RUNNING → CRASHED`
- `Bet` — Entidade dentro do agregado Round: `PENDING → PLACED → CASHED_OUT / LOST`
- `ProvablyFairService` — Domain service puro (sem dependências de infra) para geração e verificação de crash points

**Wallet Service** (`services/wallets/`) — Carteira do jogador: saldo, crédito e débito.
- `Wallet` — Agregado principal. Uma wallet por jogador, saldo em `BigInt` centavos
- `Transaction` — Registro de auditoria com `referenceId` único para idempotência

Cada serviço segue a estrutura de camadas DDD:
```
src/
├── domain/         # Entidades, value objects, erros, interfaces de repositório
├── application/    # Serviços de aplicação, DTOs, event handlers
├── infrastructure/ # Repositórios (Prisma), messaging (RabbitMQ), auth (JWT), metrics
└── presentation/   # Controllers, gateways (WebSocket), DTOs de request/response
```

### Comunicação entre Serviços (RabbitMQ)

Fluxo de uma aposta (saga simplificada):

```
1. Player POST /games/bet
2. Game Service → cria Bet (PENDING) → publica "bet.placed" no RabbitMQ
3. Wallet Service → consome "bet.placed" → debita wallet atomicamente
   ├─ Sucesso → publica "wallet.debited"
   └─ Falha → publica "wallet.debit-failed"
4. Game Service → consome evento
   ├─ "wallet.debited" → confirma Bet (PENDING → PLACED)
   └─ "wallet.debit-failed" → mantém Bet em PENDING (rejeitada)
```

Fluxo de cashout:
```
1. Player POST /games/bet/cashout
2. Game Service → calcula payout (aposta × multiplicador) → persiste Bet (CASHED_OUT)
3. Game Service → publica "bet.won" no RabbitMQ
4. Wallet Service → consome "bet.won" → credita wallet com o payout
```

Fluxo de crash (perdeu):
```
1. Round crasha → todas as bets ativas marcadas como LOST
2. Game Service → publica "bet.lost" para cada bet perdida (nenhuma ação de wallet necessária)
```

**Trade-off**: Eventual consistency com saga simplificada. A consistência é garantida pela idempotência do `referenceId` nas transações de wallet — se uma mensagem for processada mais de uma vez, a segunda é ignorada.

### Precisão Monetária

- **Armazenamento**: `BigInt` em centavos (`BIGINT` no PostgreSQL)
- **Nunca** usamos `float` ou `number` para valores monetários
- **Validação**: O saldo nunca fica negativo (verificado atomicamente na transação do banco)
- **Conversão**: Centavos → reais apenas no frontend para display (`10000n` → `R$ 100,00`)

### Provably Fair

Implementação baseada em hash chain + HMAC, padrão da indústria:

1. **Hash Chain**: Uma chain de 1000 hashes SHA-256 é gerada no startup
2. **Crash Point**: Calculado via `HMAC-SHA256(seed, hash)` — determinístico e verificável
3. **Ordem reversa**: Hashes usados do último para o primeiro (impossível prever o próximo)
4. **House edge**: 4% embutido na fórmula de cálculo
5. **Verificação**: Endpoint `GET /games/rounds/:id/verify` retorna `seed`, `hash`, `previousHash` e `crashPoint` para verificação independente

**Trade-off**: O salt é fixo ("crash-game-salt"). Em produção, seria um salt público anunciado antes de cada série de rodadas.

### WebSocket (Socket.IO)

Conexão via namespace `/game`. Server-push only — todas as ações do jogador são via REST.

| Evento | Payload | Descrição |
|--------|---------|-----------|
| `round:start` | `{ id, hash }` | Nova rodada iniciou (fase de apostas) |
| `round:betting-countdown` | `{ timeLeft }` | Countdown da fase de apostas (ms) |
| `round:betting-closed` | — | Fase de apostas encerrou |
| `round:tick` | `{ multiplier }` | Atualização do multiplicador (~100ms) |
| `round:crash` | `{ roundId, crashPoint, hash }` | Rodada crashou |
| `round:result` | `{ roundId, bets[] }` | Resultado final com todas as apostas |
| `bet:placed` | `{ id, playerId, playerName, amountCents, status }` | Nova aposta na rodada |
| `bet:cashout` | `{ id, playerId, cashoutMultiplier, payoutCents }` | Jogador fez cashout |
| `round:current` | `RoundInfo` | Estado completo (enviado ao conectar) |

**Trade-off**: O multiplicador é calculado no servidor (single source of truth). Isso garante consistência entre múltiplas abas/jogadores, mas adiciona ~100ms de latência visual.

### Frontend

| Tecnologia | Uso |
|------------|-----|
| **Vite + React** | Framework — build rápido, HMR instantâneo |
| **TypeScript strict** | Type safety em todo o frontend |
| **Tailwind CSS v4** | Design system via CSS custom properties |
| **Canvas API** | Gráfico do crash — 60fps, gradientes, glow |
| **Zustand** | Client state — jogo (multiplier, rodada, bets) |
| **TanStack Query** | Server state — wallet, histórico, leaderboard |
| **Framer Motion** | Animações — crash shake, slide-in, pulse |
| **Socket.IO Client** | WebSocket — eventos em tempo real |
| **react-oidc-context** | Auth — OIDC flow com Keycloak |
| **sonner** | Toast notifications — erros, cashout, aposta |

Tema dark inspirado em plataformas de iGaming (Stake, BC.Game) com:
- Glassmorphism e gradientes ambient no background
- Neon green (#00e676) como cor primária com glow effects
- Font mono (JetBrains Mono) para valores numéricos
- Responsivo — mobile-first com sidebar colapsável

### Autenticação

OIDC Authorization Code Flow com PKCE via Keycloak:
- Frontend usa `react-oidc-context` para redirect e gerenciamento de tokens
- Backend valida JWTs via JWKS (chave pública do Keycloak via `jwks-rsa`)
- Token contém `sub` (player ID), `preferred_username` e `email`
- Registro de novos usuários habilitado no Keycloak
- Tema customizado (dark) no login/registro do Keycloak

### Observabilidade (Prometheus + Grafana)

**Métricas do Game Service** (`prom-client`):
- `crash_rounds_total` — Total de rodadas jogadas
- `crash_bets_total` — Total de apostas
- `crash_bet_amount_cents_total` — Volume total apostado (centavos)
- `crash_cashouts_total` — Total de cashouts
- `crash_cashout_amount_cents_total` — Volume total sacado
- `crash_current_multiplier` — Multiplicador atual da rodada
- `crash_active_players` — Jogadores com aposta ativa
- `crash_round_duration_seconds` — Duração de cada rodada
- `crash_ws_event_latency_ms` — Latência de eventos WebSocket

**Métricas do Wallet Service**:
- `wallet_transactions_total` — Total de transações (crédito/débito)
- `wallet_transaction_amount_cents_total` — Volume transacionado
- `wallet_balance_operation_duration_ms` — Latência de operações
- `wallet_active_count` — Wallets acessadas
- `wallet_failed_transactions_total` — Transações falhadas

**Grafana**: Dashboard "Crash Game - Overview" provisionado automaticamente com 12 painéis: stats, gauges, time series para volume, duração, latência e memória.

**Prometheus**: Scrape a cada 15s nos endpoints `/metrics` de ambos os serviços.

### Rate Limiting

Configurado no Kong via plugin `rate-limiting`:
- **Game Service**: 120 requests/minuto por IP
- **Wallet Service**: 60 requests/minuto por IP

---

## Trade-offs Relevantes

| Decisão | Alternativa Considerada | Motivo da Escolha |
|---------|------------------------|-------------------|
| Prisma ORM | MikroORM / TypeORM | Melhor DX, type safety nativo, migrations simples |
| amqplib direto | @nestjs/microservices | Mais controle sobre queues, exchanges e handlers |
| Canvas para gráfico | SVG / D3.js | Performance superior para animação contínua a 60fps |
| BigInt para dinheiro | Decimal.js | Nativo do JS/PostgreSQL, sem dependência extra |
| Zustand | Context API / Redux | Mais performático para updates frequentes (~10/s de ticks) |
| Saga simplificada | Outbox pattern completo | Complexidade adequada para o escopo, idempotência via referenceId |
| Vite + React | Next.js / TanStack Start | Mais leve, sem SSR necessário para SPA de jogo |
| Socket.IO | ws nativo | Reconnection automática, fallback polling, namespaces |
| Bun runtime | Node.js | Requisito do desafio, faster startup e imports |

---

## Funcionalidades Implementadas

### Core (Requisitos obrigatórios)
- [x] Game loop completo (WAITING → BETTING → RUNNING → CRASHED)
- [x] Fase de apostas com countdown configurável (10s padrão)
- [x] Uma aposta por jogador por rodada
- [x] Cash out durante rodada ativa (payout = aposta × multiplicador)
- [x] Wallet com precisão monetária (BigInt centavos, saldo nunca negativo)
- [x] Comunicação Game ↔ Wallet via RabbitMQ (saga assíncrona)
- [x] WebSocket para sincronização em tempo real (multiplier, bets, crash)
- [x] Autenticação via Keycloak (OIDC PKCE, JWT validation via JWKS)
- [x] Provably Fair (hash chain SHA-256 + HMAC, endpoint de verificação)
- [x] Swagger/OpenAPI em ambos os serviços
- [x] Docker Compose — `bun run docker:up` sobe tudo sem passos manuais

### Bônus implementados
- [x] **Auto cashout** — Jogador define multiplicador alvo para saque automático
- [x] **Auto bet** — UI para Fixed/Martingale com stop-loss/win configurável
- [x] **Observabilidade** — Prometheus + Grafana com dashboard provisionado automaticamente (12 painéis: rounds, bets, cashouts, latência, memória)
- [x] **Efeitos sonoros** — Web Audio API para tick, bet, cashout e crash (sem arquivos mp3)
- [x] **Leaderboard** — Top jogadores por lucro (24h / semana / all-time)
- [x] **Rate limiting** — Via Kong (120 req/min games, 60 req/min wallets)
- [x] **Fórmula da curva na UI** — `e^(0.00006t) · house 4%` exibida no gráfico
- [x] **Dark mode** — Estética premium de cassino (glassmorphism, neon accents, gradientes)
- [x] **Animações** — Canvas graph com gradiente, dot pulsante, crash shake, Framer Motion
- [x] **Tema customizado no Keycloak** — Login/registro dark com branding Jungle Crash
- [x] **Registro de usuários** — Habilitado no Keycloak com auto-criação de wallet

### Testes
- [x] **Unitários — Game Service**: Round lifecycle (transições de estado, invariantes), Bet (cashout, status, validação), Provably Fair (determinismo, hash chain, verificação), Game Engine
- [x] **Unitários — Wallet Service**: Wallet (credit, debit, saldo insuficiente, precisão BigInt)
- [x] **E2E — Game Service**: Health check, fluxo de aposta, verificação provably fair
- [x] **E2E — Frontend**: Login flow, game interaction (Playwright)

```bash
# Rodar testes
cd services/games && bun test tests/unit       # 4 suítes, ~30 testes
cd services/wallets && bun test tests/unit     # 1 suíte, ~10 testes
cd services/games && bun test tests/e2e        # requer docker:up
```
