# Architecture assessment

## Current shape

NestForge is a single npm workspace with three deployable surfaces. The backend owns the generation pipeline. The pipeline builds a prompt, calls Anthropic, parses JSON, validates generated TypeScript with ts morph, retries with diagnostics, optionally runs an AI security review, and returns files or a zip. The CLI calls the REST API and writes files. The frontend consumes the streaming API.

## Findings

### High priority

1. Model supplied paths were previously passed directly to `path.join` and archive entries. This allowed traversal and could overwrite unrelated files. The backend now validates and contains paths, and refuses existing files.
2. API keys were accepted in query strings and compared with ordinary string equality. Query strings leak through logs and browser history. The guard now requires `X API Key` and uses a constant time comparison.
3. Anthropic calls had no explicit timeout or transient retry policy, and errors exposed provider details. The client now has configurable timeouts, bounded exponential backoff, and generic outward errors.
4. The validator suppressed all missing module and missing name diagnostics. Relative generated imports are now retained as errors. External package diagnostics remain advisory exclusions because dependencies are not installed in the in memory project.
5. Zip mode was documented but did not create a zip. The response now includes `zipBase64` when zip mode is selected.

### Medium priority

1. Environment configuration is read directly from `process.env` in several services. A typed configuration provider should be introduced in a later phase.
2. History persistence is present, but the generation service does not save results. This should be wired deliberately with retention limits and redaction before production use.
3. The security reviewer has a SonarQube stub. It must not be described as an active SonarQube integration.
4. There are no repository tests in the initial commit. Focused tests for file safety and prompt parsing are the next useful additions.
5. The current validator does not install or resolve NestJS dependencies, so it cannot prove complete compilation. It must continue to describe itself as static validation only.

### Low priority

1. The CLI writes synchronously. This is acceptable for small generated modules but can move to promises after the overwrite policy is stabilized.
2. API documentation and README currently describe some roadmap behavior as complete. Documentation should be corrected incrementally.

## Prioritized plan

1. Complete path, secret, and API boundary hardening.
2. Add deterministic unit tests for safety, prompt parsing, response parsing, and retry classification.
3. Add typed environment configuration and request DTO validation for booleans and pagination.
4. Add generation persistence only after redaction and retention decisions.
5. Replace the security review score with structured, evidence based findings and an explicit unavailable state.
6. Add CI and publish the agent interface independently of the core engine.
