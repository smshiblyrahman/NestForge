
## References

* OpenAI Node SDK package metadata: https://www.npmjs.com/package/openai
* OpenAI Node SDK configuration and retry documentation: https://github.com/openai/openai-node/blob/main/docs/configuration.md
* OpenAI Node SDK migration and runtime requirements: https://github.com/openai/openai-node/blob/main/MIGRATION.md
* OpenAI Node SDK release `7.82.1`: https://github.com/openai/openai-node/releases/tag/v7.82.1
* OpenAI Node version policy: https://github.com/openai/openai-node/blob/main/NODE_VERSION_POLICY.md
* Anthropic TypeScript SDK documentation: https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript
* Anthropic TypeScript SDK client options: https://github.com/anthropics/anthropic-sdk-typescript/blob/main/src/index.ts
* Node.js release schedule: https://nodejs.org/en/about/previous-releases
* SQLite 6 Node.js compatibility evidence: https://github.com/TryGhost/node-sqlite3/pull/1857

## Runtime decision evidence

OpenAI SDK `7.82.1` declares Node.js `>=22.0.0`. Node.js 22, 24, and 26 satisfy this package requirement. This is package metadata compatibility, not proof of NestForge runtime behavior.

Node.js 24 is selected because it provides longer support than Node.js 22 while offering a more established LTS baseline than Node.js 26. Node.js 26 remains technically possible, but current repository evidence does not verify its native module, CI image, deployment image, SDK dependency, or transport behavior.

Repository inspection found:

* NestJS 10 dependencies.
* TypeScript `^5.6.3`.
* Compiler target `ES2021` with CommonJS modules.
* Resolved `@anthropic-ai/sdk` version `0.32.1`.
* `sqlite3@6.0.1` with native install script.
* npm workspaces and lockfile version 3.
* GitHub Actions pinned to Node.js 20.
* No backend Dockerfile at the path referenced by `docker-compose.yml`; deployment runtime needs separate confirmation.

Required runtime evidence remains uncollected. Future validation must cover `sqlite3` native loading, custom WHATWG `Response`, `ReadableStream`, and `AbortSignal` behavior, TLS and SNI, abort cleanup, SDK dependency loading, CI images, and deployment images.
