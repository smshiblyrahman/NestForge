# NestForge repository guide

## Purpose
NestForge is an npm workspace containing a NestJS generation API, a React frontend, and a Commander CLI. The backend is the source of truth for generation, validation, security review, and archive output.

## Important paths

* `apps/backend/src/generation` contains prompt construction, the Anthropic adapter, validation, file safety, and the retry pipeline.
* `apps/backend/src/security` contains the optional AI security review.
* `apps/backend/src/auth` contains API authentication.
* `packages/cli` calls the backend and writes generated files locally.
* `docs` contains architecture and agent usage documentation.

## Safe change rules

Generated code is untrusted input. Never execute it, install its dependencies, or accept a generated path without containment checks. Do not log API keys, complete prompts, or generated secrets. Preserve the REST and CLI interfaces unless a breaking change is documented.

The validator checks syntax, generated relative imports, and project structure. It does not prove runtime behavior or security. AI security output is advisory and must not be presented as a guarantee.

## Verification

From the repository root, use `npm install`, then `npm run build`, `npm test -- --runInBand`, and `npm run lint`. The environment used for the initial audit did not have npm available, so those commands still need to run in CI or a Node environment.

## Context files

* [docs/architecture-assessment.md](docs/architecture-assessment.md) Initial audit and prioritized plan.
* [docs/agent-skill/SKILL.md](docs/agent-skill/SKILL.md) Agent native usage instructions.
