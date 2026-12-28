# 🔨 NestForge

> NestForge is an AI-powered code generation tool that transforms plain-English specifications into production-oriented NestJS modules. It features an AST-based validation retry loop, real-time code streaming, and advisory security reviews to help generated code stay robust, typed, and secure.

[![NestJS](https://img.shields.io/badge/NestJS-v10-red?logo=nestjs)](https://nestjs.com)
[![React](https://img.shields.io/badge/React-v18-blue?logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-v5-blue?logo=typescript)](https://typescriptlang.org)
[![Claude](https://img.shields.io/badge/AI-Claude%20API-orange?logo=anthropic)](https://anthropic.com)

---

## What It Does

NestForge eliminates NestJS boilerplate. A single natural-language prompt produces:

```
src/auth/
├── dto/
│   ├── create-auth.dto.ts        # class-validator decorators
│   └── update-auth.dto.ts
├── guards/
│   ├── jwt.guard.ts              # role-based, configurable
│   └── roles.decorator.ts
├── auth.controller.ts            # Swagger + route decorators
├── auth.service.ts               # business logic, typed
├── auth.repository.ts            # data access abstraction
├── auth.module.ts                # wired imports/exports
├── auth.service.spec.ts          # Jest unit tests
└── index.ts                      # barrel export
```

---

## Architecture

### System diagram

```mermaid
graph TD
    User[Developer] --> Web[React web UI]
    User --> CLI[NestForge CLI]
    Web -->|HTTP and SSE| API[NestJS backend API]
    CLI -->|HTTP or local command| API

    API --> Generate[POST /generate]
    Generate --> Pipeline[Generation pipeline]
    Pipeline --> Prompt[Prompt builder]
    Prompt --> Model[AI model provider]
    Model --> Validate[AST validation]
    Validate -->|Errors| Retry[Bounded retry loop]
    Retry --> Prompt
    Validate --> Review[Security review]
    Review --> Emit[Emitter]
    Emit -->|Files or ZIP| Web
    Emit -->|Files| CLI
```

### Architecture diagram

```mermaid
flowchart LR
    subgraph Clients[Client layer]
        Web[React and Monaco]
        CLI[NestForge CLI]
    end

    subgraph Backend[NestJS backend]
        API[Generation API]
        Engine[AiEngine]
        Validator[ts-morph validator]
        Reviewer[Security reviewer]
        Emitter[File and ZIP emitter]

        subgraph AIPlatform[AI platform foundation]
            Contracts[Provider contracts]
            Capabilities[Capability model]
            Config[Provider configuration]
            Policy[URL and SSRF policy]
            Transport[Pinned secure HTTP transport]
            Adapters[OpenAI, Anthropic, Ollama adapters]
        end
    end

    subgraph Providers[External model providers]
        OpenAI[OpenAI]
        Anthropic[Anthropic]
        Ollama[Ollama]
    end

    Web --> API
    CLI --> API
    API --> Engine
    Engine --> Validator
    Validator --> Reviewer
    Reviewer --> Emitter

    Engine --> Contracts
    Contracts --> Capabilities
    Config --> Adapters
    Adapters --> Policy
    Adapters --> Transport
    Transport --> OpenAI
    Transport --> Anthropic
    Adapters --> Ollama
```

The AI platform foundation defines provider agnostic contracts, capability metadata, URL validation, and secure transport. Provider SDK integration and model routing remain planned work.

---

## Quick Start

### Prerequisites
- Node.js 24 LTS
- Anthropic API key

### Setup

```bash
# 1. Clone and install
git clone https://github.com/smshiblyrahman/NestForge
cd nestforge
npm ci

# 2. Configure environment
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY

# 3. Start backend
npm run dev:backend      # http://localhost:3001
# In another terminal:
npm run dev:frontend     # http://localhost:5173
```

### Web UI
Open `http://localhost:5173`, type your spec, watch files appear.

### Deployment note
`docker-compose.yml` references `apps/backend/Dockerfile`, but that Dockerfile is not present in this repository. Container runtime configuration remains unresolved and requires separate deployment work.

### REST API

```bash
curl -X POST http://localhost:3001/generate \
  -H "Content-Type: application/json" \
  -d '{"spec": "create a user authentication module with JWT and refresh tokens"}'
```

### CLI

```bash
# From the packages/cli directory:
npx ts-node src/index.ts generate "create a product catalogue module with CRUD and Stripe" \
  --output ./my-app/src \
  --dry-run
```

---

## The Retry Loop

The retry loop is the most important reliability mechanism:

```
1. Generate → TypeScript parse (ts-morph)
2. If errors:
   "Previous attempt failed:
    auth.service.ts — TS2345: Argument of type 'string' is not assignable to 'number'
    Generate again, fixing this specific error."
3. Retry with error context (max 3 attempts)
4. ~95% of cases converge in 1-2 retries
```

---

## Security Review

Every generated module gets an AI security review:
- Missing `@UseGuards()` on sensitive routes
- Missing `ValidationPipe` 
- Hardcoded secrets
- Unguarded admin endpoints
- Input validation gaps

Score: 0–100. Inline annotations per file.

---

## Project status

The core generation, streaming API, CLI, static validation, and advisory AI review are implemented. Production deployment still requires an operator to configure secrets, HTTPS, database migrations, observability, and a review process for generated code. SonarQube integration is currently a stub and is not presented as active.

---

## Quality checks

Run lint, builds, and tests before submitting changes:

```bash
npm ci
npm run lint
npm run build
npm test -- --runInBand
```

`npm run lint:fix` applies ESLint fixes automatically. Review its diff before commit.

## Environment variables

`AI_TIMEOUT_MS`, `AI_API_RETRIES`, and `AI_MAX_TOKENS` tune the existing generation pipeline. The AI platform foundation uses `AI_MAX_RETRIES` for provider adapter configuration. Generated code is never executed or installed as a dependency by NestForge.

| Variable | Required | Description |
|----------|----------|-------------|
| `ANTHROPIC_API_KEY` | ✅ Yes | Claude API key |
| `NESTFORGE_API_KEY` | No | Protects /generate in production |
| `PORT` | No | Backend port (default: 3001) |
| `DATABASE_URL` | No | SQLite path or Postgres URL |
| `SONAR_TOKEN` | No | SonarQube for enhanced security scan |

---

## Project Structure

```
nestforge/
├── apps/
│   ├── backend/          # NestJS API (core pipeline)
│   └── frontend/         # React + Vite + Monaco
└── packages/
    └── cli/              # Commander.js CLI
```
