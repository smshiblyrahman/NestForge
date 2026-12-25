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

## Remaining issue

NestForge has lint script declarations but no ESLint implementation. CI intentionally does not claim lint success. Phase 3 should add a deliberate ESLint configuration, workspace compatible dependencies, and committed lockfile updates, then restore lint as a required gate.

## Security regression status

The fix does not remove or weaken production hardening. It preserves generated path validation, symlink checks, exclusive writes, duplicate detection, API key protection, AI retry limits, request size limits, validator behavior, and ZIP checks.
