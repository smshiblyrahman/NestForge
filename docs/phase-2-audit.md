# Phase 2 audit

Date: 2026-12-25

## Review scope

Reviewed previous hardening changes, generation lifecycle, file emission, CLI writes, validator behavior, API boundary, agent documentation, CI workflow, and dependency installation behavior.

## Bugs found and fixed

1. CLI file writes did not use backend path checks. Added independent CLI containment and exclusive file creation.
2. Disk output used an existence check followed by a write. This allowed a race. Replaced it with atomic exclusive open using `wx`.
3. Symlinked output roots and directory components were not rejected. Added symlink checks before generated writes.
4. Module names could affect archive roots. Added strict module name validation.
5. AI file uniqueness was case sensitive. Added case folded collision detection.
6. Generated `README.md` conflicted with the archive generated README. Reserved that name.
7. Malformed AI JSON errors included response content. Removed response content from thrown errors and logs.
8. Generation logs included part of the user specification. Logs now record length only.
9. Final generation errors included provider or parser details. API errors now use a generic message.
10. SSE responses manually set wildcard origin while credentials were enabled. Removed the conflicting header.
11. Backend request body size was unrestricted. Added JSON and URL encoded limits.

## Security findings

### Resolved

Path traversal, absolute paths, Windows separators, null bytes, empty path segments, disallowed Unicode paths, symlink output roots, existing destination overwrites, archive path entries, case folded collisions, and reserved archive names now have checks.

API keys remain header only and use constant time comparison. Generated code is not executed. Dependencies are not installed automatically.

### Remaining

The CLI receives generated content over HTTP, so its local safety checks remain necessary even when the backend is trusted. A malicious process with write access to the output directory can still race directory creation. Full protection needs a dedicated private temporary directory or platform specific openat style APIs.

The validator uses an in memory TypeScript project without generated project dependencies. It proves syntax, selected semantic diagnostics, relative import resolution, and structure. It does not prove runtime behavior, dependency compatibility, or security.

AI security review remains advisory. SonarQube integration remains a stub and is not an active scanner.

## Verification

Environment:

* Node.js `v26.13.1`
* npm unavailable
* pnpm `12.4.2` available
* Repository uses npm workspaces and `package-lock.json`

Installed dependencies with pnpm in each workspace using `--ignore-workspace --lockfile=false --ignore-scripts`. This avoided changing the npm lockfile. Direct workspace binaries were used because pnpm tried to process an unrelated parent workspace and stopped on an unapproved `sharp` build script.

Passed:

* Backend build with `./node_modules/.bin/nest build`
* Frontend type check and build with `./node_modules/.bin/tsc && ./node_modules/.bin/vite build`
* CLI build with `./node_modules/.bin/tsc`
* Backend tests with `./node_modules/.bin/jest --runInBand`
* 15 backend tests, including 11 file safety assertions and zip or disk emitter coverage
* `git diff --check`

Blocked or failed:

* npm commands blocked because npm is unavailable.
* pnpm script wrappers blocked by unrelated parent workspace `sharp` build approval policy.
* `pnpm audit --prod` reported 16 vulnerabilities from unrelated parent workspace packages, including `nuxt-studio`, `chrome-devtools-mcp`, `domutils`, `css-what`, and `minimatch`. These packages are not declared by NestForge manifests. Workspace scoped npm audit should run in a clean checkout.
* No live Anthropic integration test was run because it would require a real credential and paid external API calls.
* No end to end API test was run because no backend server or database test fixture was started.

## Phase 3 priorities

1. Add focused tests for `AiEngineService` response parsing and retry classification without network calls.
2. Add emitter tests for zip extraction, nested paths, empty files, reserved names, and symlink rejection.
3. Add API tests for body limits, API key behavior, DTO coercion, and sanitized errors.
4. Add controlled dependency resolution for validator semantic checks.
5. Replace direct environment access with typed validated configuration.
6. Add npm based clean CI verification using the committed lockfile.
7. Decide whether history should retain generated source and add retention and redaction rules.
8. Implement or remove SonarQube configuration and claims.
