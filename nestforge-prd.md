# NestForge — Product Requirements Document

> AI-powered NestJS module generator. Input plain-English spec → Output complete, runnable NestJS module: controller, service, DTOs, repository, unit tests, Swagger decorators, barrel exports. Typed. Wired. Drop-in ready.

---

## Overview

| Field | Value |
|---|---|
| Timeline | 12 weeks (6 sprints × 2 weeks) |
| Demo target | Week 8 — live public URL |
| Platform | Web UI + CLI + REST API |
| AI backbone | Anthropic Claude API |
| Output format | NestJS TypeScript |
| Validation | TypeScript AST parse + retry loop |

---

## Problem Statement

Scaffolding a well-structured NestJS module (controller + service + DTOs + guards + tests + Swagger) is repetitive, error-prone, and inconsistent across teams. Developers either over-simplify the scaffold or manually wire boilerplate that a model trained on NestJS patterns can generate reliably.

NestForge eliminates this. A single natural-language prompt produces a complete, immediately usable module — not a stub.

---

## System Architecture

### Input Layer
- **Web UI** — React + Monaco editor, live streaming preview
- **CLI** — `nestforge generate "..."` with `--output` flag
- **REST API** — `POST /generate` with JSON body, streaming response

### Core Layer
- **Prompt Builder** — Parsed spec → structured prompt with NestJS conventions + few-shot examples + output JSON schema
- **AI Engine** — Claude API, streaming, retry on parse failure (max 3 attempts)
- **Validator** — TypeScript AST parse (ts-morph), lint pass, schema check

### Output Layer
- **File Emitter** — Writes module files to disk (CLI) or zip download (Web)
- **Security Reviewer** — SonarQube static analysis + AI second-pass on generated code

---

## Data Flow

```
1. Spec ingestion
   └── Plain-English string parsed for: module name, features (auth/CRUD/relations),
       required guards, response types, edge cases.

2. Prompt construction
   └── Structured prompt assembled: parsed spec + NestJS conventions
       + few-shot examples + required file list + output JSON schema.

3. AI generation (streaming)
   └── Claude streams back JSON object keyed by filename.
       Files begin appearing in UI before generation completes.

4. TypeScript parse validation ↻ retry loop  ← CRITICAL
   └── Each file run through TS compiler AST.
       On failure: error message injected into next prompt as context
       ("previous attempt failed because X") — max 3 retries.
       This is what makes output reliable, not just impressive in demos.

5. Security review pass
   └── SonarQube static analysis + AI-assisted review flags:
       injection risks, unguarded endpoints, missing validation pipes.

6. Emit
   └── Files written to disk (CLI) or served as zip + live preview (Web).
       Barrel exports auto-generated.
```

---

## Output File Structure (per module)

Example output for spec: `"create a user authentication module with JWT, refresh tokens, and role-based guards"`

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

## Tech Stack

| Layer | Technology |
|---|---|
| Backend framework | NestJS + TypeScript |
| AI | Anthropic Claude API (streaming) |
| Frontend | React + Monaco Editor |
| TS validation | ts-morph (AST parser) |
| Security | SonarQube + AI review pass |
| Testing | Jest (generated tests + own suite) |
| CLI | Commander.js / oclif |
| Deployment | Railway / Render |

---

## Sprint Breakdown

### Sprint 1 — Core AI Pipeline (Weeks 1–2)

**Goal:** "auth module" prompt → valid TS files on disk. Retry recovers from first failure.

- Prompt template system: spec → structured prompt with NestJS few-shot examples
- Claude API integration with streaming JSON output
- TypeScript AST validator (ts-morph) with parse error extraction
- Retry loop: inject error context back into prompt, max 3 attempts
- Basic file emitter: write outputs to local directory

---

### Sprint 2 — Module Coverage Expansion (Weeks 3–4)

**Goal:** Full 8-file module output for 3 different spec types (auth, CRUD entity, event emitter).

- Controller generation: CRUD routes + Swagger `@ApiOperation`, `@ApiResponse`
- DTOs with class-validator decorators (`IsEmail`, `IsString`, `IsOptional`…)
- Repository pattern abstraction (TypeORM-compatible interface)
- Jest unit test generation for service layer (mock injection)
- Barrel `index.ts` auto-generation

---

### Sprint 3 — REST API + CLI (Weeks 5–6)

**Goal:** `curl POST` to hosted API returns zip of valid module. CLI works inside a real NestJS project.

- NestJS API wrapper: `POST /generate` with request validation + streaming response
- CLI tool: `nestforge generate "..."` with `--output` flag
- Zip archive emitter for download
- Rate limiting + API key auth on `/generate` endpoint
- OpenAPI spec for the NestForge API itself (self-referential)

---

### Sprint 4 — Live Web Demo (Weeks 7–8) ⚠️ Hard deadline

**Goal:** Hiring manager opens URL, types spec, watches module appear. **Must ship by week 8.**

- React frontend: spec textarea → streaming file tree with Monaco preview per file
- Real-time validation status indicators (parsing, retry count, success/fail)
- Zip download button, copy-to-clipboard per file
- Deploy to public URL (Railway / Render)
- Example gallery: 5 preset specs (auth, products, orders, notifications, users)

---

### Sprint 5 — AI Security Review Layer (Weeks 9–10)

**Goal:** Each generated module has a security scorecard. Directly mirrors Brain Station 23 AI-assisted code review workflow.

- SonarQube integration: scan generated files, extract issue list
- AI second-pass: feed SonarQube output back to Claude for human-readable fix summary
- Security annotations in UI: inline warnings on specific lines
- Auto-fix suggestions for common issues (missing `ValidationPipe`, unguarded routes)
- Security report export (PDF/JSON)

---

### Sprint 6 — Polish + Portfolio Packaging (Weeks 11–12)

**Goal:** Project is itself an example of the pattern it generates — AI-navigable, well-documented, production-structured.

- CLI UX: progress spinner, colour-coded output, `--dry-run` mode
- Generation history: save + replay past generations
- README and docs auto-generated per module
- NestForge codebase itself: explicit module boundaries, precise types, AI-navigable structure
- Case study write-up: architecture decisions, retry loop design, security review rationale

---

## Retry Loop Detail

The retry loop is the most important reliability mechanism. When AI output fails the TypeScript parse check, the error message is fed back into the next prompt as context:

```
Previous attempt failed:
  src/auth/auth.service.ts — TS2345: Argument of type 'string' is not assignable to parameter of type 'number'

Generate again, fixing this specific error.
```

This is what makes output reliable, not just impressive in demos. Starting from scratch on failure wastes context and loses partial progress. Feeding the error forward converges in 1–2 retries for ~95% of cases.

---

## Strategic Notes

### Self-referential codebase
NestForge's own backend must be built with explicit module boundaries, precise TypeScript types, and comprehensive inline documentation — so AI agents can assist with its own feature generation. The portfolio piece demonstrates the skill by being a working example of it.

### Sprint 4 is the interview weapon
A live web demo at a real URL where a hiring manager can type `"create a product catalogue module with slug-based routing and Stripe price IDs"` and watch it generate in real time is worth more than any CV bullet point. Ship this by week 8 at minimum.

### Sprint 5 is the differentiator
The SonarQube + AI security review layer quotes language directly from the Brain Station 23 job post. In an interview: "I built this because I read that you use this workflow" signals context-aware, quick-learning engineer — exactly what they described.

### Compress if needed
Skipping Sprint 6 CLI polish → working web demo in 8 weeks. Sprints 5 and 6 can overlap. Ship Sprint 4 first, layer in quality after.

---

## Success Criteria

| Milestone | Criteria |
|---|---|
| Sprint 1 complete | Any NestJS module spec → valid TS output, retry recovers failures |
| Sprint 2 complete | 8-file module output, 3+ spec types, all files pass TS compile |
| Sprint 3 complete | API endpoint live, CLI installable via npm, zip download works |
| Sprint 4 complete | Public URL live, real-time streaming UI, 5 example presets |
| Sprint 5 complete | Security scorecard on every module, SonarQube integrated |
| Sprint 6 complete | CLI polished, docs generated, case study published |
