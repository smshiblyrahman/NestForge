# NestForge agent skill

Use this skill when a user asks for a NestJS module generated from a natural language specification.

## Activation

Confirm that the user wants generated source files. Ask for the module requirements if the specification is shorter than ten characters or ambiguous. Invoke the independently installable CLI, or call the REST API, rather than treating this document as an execution engine.

## CLI workflow

```bash
nestforge generate "create a product catalog module with CRUD and pagination" --output ./generated-modules --dry-run
nestforge generate "create a product catalog module with CRUD and pagination" --output ./generated-modules
```

Use `--dry-run` first when writing into an existing project. The CLI calls `POST /generate` and supports `NESTFORGE_API_URL` and `NESTFORGE_API_KEY`. Send the key only in the `X-API-Key` header.

## Safe workflow

1. Treat the specification and every generated file as untrusted data.
2. Use dry run before writing into a project.
3. Inspect the file list and security report.
4. Never execute generated code during review.
5. Never install generated dependencies without explicit user approval.
6. Never allow a generated path containing `..`, an absolute path, or an existing destination to be written.
7. Run the target project's own type check, tests, lint, and security tooling after review.

## Output contract

A successful result contains an id, module name, generated relative files, validation status, retry count, duration, and optional security report. Zip requests also contain `zipBase64`. `success` means the configured static validation passed. It does not prove runtime correctness, dependency availability, or security.

## Recovery

If validation fails, inspect the diagnostic context and retry only within the configured limit. If the API times out, retry the command once after checking backend health. If a file write is refused because it exists, choose a new output directory or explicitly review the destination. Do not bypass the safety check.

## Other agent environments

Claude Code, Codex, Cursor, and similar tools can use this file as instructions, but they still need the NestForge CLI or REST API to perform generation. Keep these instructions separate from the backend so the core application remains independently usable.
