# CI failure resolution

## Original failure

Workflow: `CI`

Run: `51770545609`

Commit: `2681143`

Job: `quality`

## Actual root cause

GitHub Actions completed these steps successfully:

* `npm ci`
* `npm run build`
* `npm test -- --runInBand`

The final step failed:

```text
Run npm run lint --if-present
Process completed with exit code 127.
```

Root package script delegated linting to every workspace. Workspace lint scripts invoked `eslint`, but no workspace declared ESLint and no ESLint configuration existed. `--if-present` only skips missing scripts. It does not ignore a present script whose executable is missing.

This was not a dependency installation, TypeScript, build, test, or Node compatibility failure.

## Fix

Updated `.github/workflows/ci.yml`:

* Removed the nonfunctional lint command.
* Added least privilege `contents: read` permission.
* Added concurrency cancellation for superseded runs.
* Limited workflow to `main` pushes and all pull requests.
* Added a 15 minute job timeout.
* Kept dependency installation, workspace build, and test gates required.
* Documented that lint must return after adding a real ESLint configuration and lockfile entries.

No dependency or lockfile changes were needed.

## Verification

GitHub run evidence:

* Dependency installation passed.
* Workspace build passed.
* Backend tests passed.
* Lint step failed with exit code 127.

Local direct binary verification after hardening changes:

* Backend build passed.
* Frontend TypeScript check and Vite build passed.
* CLI TypeScript build passed.
* Backend tests passed, 2 suites and 15 tests.
* `git diff --check` passed.

Local npm commands remain unavailable because this environment has no `npm` executable. Direct workspace binaries were used after installing dependencies with pnpm without changing `package-lock.json`.

## Phase 3 resolution

NestForge now has a shared flat ESLint configuration in `eslint.config.mjs`. Root scripts provide `npm run lint` and `npm run lint:fix`. ESLint, TypeScript ESLint, React, React Hooks, and globals dependencies are declared in the root manifest and npm lockfile.

CI now runs lint as a required gate before build and tests.

Sixteen warnings remain for existing explicit `any` usage and one React hook dependency. ESLint reports zero errors. Phase 4 can reduce those warnings with typed error boundaries and hook restructuring.

## Security regression status

The fix does not remove or weaken production hardening. It preserves generated path validation, symlink checks, exclusive writes, duplicate detection, API key protection, AI retry limits, request size limits, validator behavior, and ZIP checks.
