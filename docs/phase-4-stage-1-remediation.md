# Phase 4 Stage 1 Dependency Remediation

Date: 2026-12-25

## Scope

Stage 1 remediated the three critical production audit findings without starting the NestJS major migration. The npm workspace and `package-lock.json` remain in use.

## Remediation record

| Dependency | Previous | New | Production path | Advisory identifiers | Result |
|---|---:|---:|---|---|---|
| `cross-spawn` | 7.0.6 | 7.1.1 | `typeorm@0.3.31` → `glob@10.5.0` → `foreground-child@3.3.1` → `cross-spawn` | `GHSA-ghv9-86vm-4v8m`, `GHSA-m6qr-m48x-3xhh`, `GHSA-w3gc-668g-rf8f` | Resolved |
| `proxy-addr` | 2.0.7 | 2.0.8 | `@nestjs/platform-express@10.4.22` → `express@4.22.1` → `proxy-addr` | `GHSA-jqcg-44mw-7w3h` | Resolved |
| `tar` | 6.2.1 | 7.5.24, then 8.2.1 override | `sqlite3@5.1.7` → `node-gyp@8.4.1` → `tar`; updated path uses `sqlite3@6.0.1` → `node-gyp@12.4.0` → `tar` | Critical and high `tar` advisories, including `GHSA-23hp-3jrh-7fpw`, `GHSA-34x7-hfp2-rc4v`, `GHSA-8qq5-rm4j-mr97`, `GHSA-83g3-92jg-28cx`, `GHSA-mhqm-9wj8-w7r4`, `GHSA-hqgx-p3r3-2cfg`, `GHSA-gvrf-jx37-rjv5` | Critical findings resolved; audit reports no remaining `tar` finding |

Patched version thresholds used:

* `cross-spawn`: 7.1.1 or later for all reported ranges.
* `proxy-addr`: 2.0.8 or later.
* `tar`: 8.0.2 or later for the current advisory set. The lockfile resolves 8.2.1.

## Dependency changes

* `typeorm` upgraded from `^0.3.20` to `^0.3.31`.
* `sqlite3` upgraded from `^5.1.7` to `^6.0.1`.
* `proxy-addr@2.0.8` is declared explicitly in the backend and root workspace. This keeps npm workspace resolution on the patched version under Express 4.
* Root npm overrides pin `cross-spawn@7.1.1`, `sqlite3@6.0.1`, `tar@8.2.1`, and Express's `proxy-addr` resolution.
* No NestJS major version changed. NestJS remains on version 10.

## Compatibility risks

`sqlite3@6.0.1` is a major package update. It requires Node.js 20.17 or later and uses `node-gyp@12.4.0`. Backend database initialization, TypeORM SQLite operation, schema synchronization, and history persistence passed the existing test and build gates in this environment.

The `tar@8.2.1` override crosses a major version boundary for a transitive build dependency. `npm ci`, native dependency installation, lint, builds, tests, and the production audit completed with this lockfile.

## Verification

Executed after the final remediation group:

```text
npm ci                         passed
npm run lint                   passed, existing warnings only
npm run build                  passed
npm test -- --runInBand        passed
npm audit --omit=dev           completed with exit status 1 because unresolved findings remain
```

Final production audit count:

```text
28 vulnerabilities: 0 critical, 0 low, 16 moderate, 12 high
```

The audit command exits nonzero because unresolved moderate and high findings remain. No critical finding remains for `cross-spawn`, `proxy-addr`, or `tar`.

## Remaining vulnerabilities

Remaining findings include `@nestjs/swagger` and `@nestjs/platform-express` dependency paths, React Router, `picomatch`, `js-yaml`, `lodash`, `qs`, `semver`, `uuid`, `glob`, and related transitive packages. npm recommends breaking upgrades including NestJS 12, Swagger 12, TypeORM 1, or UUID 14 for some paths. Those upgrades are outside Stage 1 and remain deferred.

Risks include denial of service, open redirect, prototype pollution, code injection, and regular expression denial of service. Stage 2 should address compatible patch and minor updates first, then plan major framework migrations separately with dedicated compatibility testing.

No commit or push was performed.
