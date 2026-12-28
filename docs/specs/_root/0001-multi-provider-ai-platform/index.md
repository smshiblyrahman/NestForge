# 0001. Multi provider AI platform

**Date**: 2026-12-26
**Status**: Proposed

## Summary

NestForge will add a provider neutral AI platform beside its existing module generation pipeline. Backend services will use typed contracts, isolated adapters, a capability aware model registry, deterministic routing, and normalized errors. Stage A supports OpenAI, Anthropic, and Ollama through new REST and SSE endpoints. Existing `/generate` behavior, SQLite schema, frontend contracts, CLI contracts, and security hardening remain unchanged.

## Requirements

**User stories**:

* As an API client, I want to use supported AI providers through one contract so application code does not depend on provider SDKs.
* As an operator, I want provider credentials and endpoints controlled by backend environment configuration so secrets never reach clients.
* As an API client, I want model capabilities and availability exposed so unsupported operations fail clearly.
* As an API client, I want deterministic provider selection and bounded retries so requests remain predictable.

**Acceptance criteria**:

* **AC-1**: OpenAI, Anthropic, and Ollama adapters implement the shared provider contract without exposing SDK types to business services.
* **AC-2**: Existing `POST /generate` preserves current request, response, Anthropic generation, validation, security review, retry, and file output behavior.
* **AC-3**: Backend exposes `GET /api/ai/providers`, `GET /api/ai/providers/:provider/models`, `POST /api/ai/providers/:provider/test`, `GET /api/ai/models`, `POST /api/ai/chat`, `POST /api/ai/chat/stream`, and `POST /api/ai/embeddings`.
* **AC-4**: Provider and model selection follows explicit model, explicit provider, configured default, then permitted capability compatible fallback priority.
* **AC-5**: Routing never crosses providers for sensitive requests unless request sensitivity, caller permission, operator permission, and destination approval all explicitly permit it. Missing or ambiguous policy fails closed.
* **AC-6**: Unsupported or unknown required capabilities return `CAPABILITY_UNSUPPORTED`; unknown model metadata is never inferred.
* **AC-7**: Provider credentials remain backend only, logs exclude credentials and complete prompts, and provider status responses expose configuration state without secret values.
* **AC-8**: Approved schemes, hosts, ports, redirects, proxies, DNS answers, and pinned outbound connections prevent SSRF through provider endpoints. Every IPv4, IPv6, and IPv4 mapped IPv6 result is classified.
* **AC-9**: Production startup fails without `NESTFORGE_API_KEY`. Every `/api/ai` route uses `ApiKeyGuard` and `ThrottlerGuard`; trusted proxy headers cannot spoof rate limit identity.
* **AC-10**: Chat streaming emits exact normalized SSE events, handles pre and post header errors, detects disconnects, cancels connection, stream, retry, and cleanup work, and never writes after disconnect.
* **AC-11**: Shared transport owns retries. SDK retries are disabled, one overall deadline bounds all attempts, `Retry-After` is capped, and ambiguous billable failures do not replay automatically.
* **AC-12**: Mocked tests cover adapters, typed contracts, discovery, routing, capabilities, chat, streaming lifecycle, embeddings, cancellation, timeouts, retries, errors, authentication, throttling, SSRF controls, resource limits, and `/generate` compatibility.
* **AC-13**: `npm ci`, `npm run lint`, `npm run build`, and `npm test -- --runInBand` pass without SQLite schema changes or frontend and CLI migration. Existing `/generate` fixtures cover requests, responses, status codes, SSE events, retries, validation, security review, and ZIP output.

## Decision

**Chosen option**: Build a strangler style backend AI platform beside existing generation services.

OpenAI uses the official `openai` SDK version `7.82.1` with a custom secure WHATWG fetch and `maxRetries: 0`. This SDK requires Node.js 22 or later. NestForge selects Node.js 24 LTS as its future supported runtime and CI baseline. Node.js 20 with OpenAI SDK `7.82.1` is incompatible. OpenAI SDK `6.49.0` is the last reported Node.js 20 compatible release, but NestForge does not select it because it creates an older SDK baseline and conflicts with the approved `7.82.1` target. Anthropic reuses the existing `@anthropic-ai/sdk` declaration `^0.32.0`, with resolved version `0.32.1` compatible with Node.js 24, using the same secure fetch and SDK retries disabled. Ollama uses native HTTP through the existing secure transport. Provider adapters implement domain contracts and remain isolated from business services. A typed in memory catalog combines verified built in metadata with provider discovery. Routing is deterministic and privacy aware.

`sqlite3@6.0.1` supports Node.js `>=20.17.0`, so the runtime move does not require a SQLite change. NestJS 10 and TypeScript 5.6.3 use existing compiler settings and have no recorded Node.js 24 incompatibility. Custom fetch integration still requires runtime tests for WHATWG `Response`, `ReadableStream`, `AbortSignal`, TLS, and stream cleanup after SDK installation. This decision records package metadata and project configuration compatibility only. It does not claim runtime verification. It does not install packages, change manifests or lockfiles, or integrate either SDK.

**Implementation skills**: none detected in project context.

**Runtime compatibility**:

| Component | Node.js 22 LTS | Node.js 24 LTS | Node.js 26 LTS |
| --- | --- | --- | --- |
| OpenAI SDK `7.82.1` | Compatible, requires `>=22.0.0` | Compatible, requires `>=22.0.0` | Compatible, requires `>=22.0.0` |
| Anthropic SDK `0.32.1` | Package compatible | Package compatible | Package compatible, runtime test required |
| `sqlite3@6.0.1` | Package compatible | Package compatible | Package compatible, native module test required |
| NestJS 10 and TypeScript 5.6.3 | Compatible by project baseline | Compatible by project configuration | Compatible by package metadata, runtime test required |
| Custom WHATWG fetch and TLS transport | Runtime test required | Runtime test required | Runtime test required |
| Lifecycle at decision date | Maintenance LTS through 2027-04-30 | Maintenance LTS through 2028-04-30 | Active LTS through 2029-04-30 |
| Decision | Viable fallback | **Selected baseline** | Not selected |

Node.js 20 is scheduled for EOL on 2026-04-30. Node.js 22 satisfies OpenAI SDK requirements but has the shortest remaining support period. Node.js 24 provides longer support and a more established LTS baseline than Node.js 26. Node.js 26 is newer and has longer support, but native modules, transitive dependencies, CI images, and deployment images need wider compatibility evidence before selection. Node.js 26 introduces no known OpenAI engine conflict, but its newer runtime increases unverified compatibility risk for `sqlite3`, SDK dependencies, and transport behavior. README and GitHub Actions now use Node.js 24. Deployment runtime remains unresolved because the Dockerfile referenced by `docker-compose.yml` is missing. Deployment configuration requires separate work.

## Feature design

**Module architecture**:

* `ai-core`: domain contracts, normalized types, capability enums, error codes, stream events, and cancellation abstractions.
* `ai-providers`: OpenAI, Anthropic, and Ollama adapters. Each adapter owns SDK or HTTP translation, discovery, capability reporting, timeout handling, and provider error mapping.
* `ai-registry`: static verified model catalog, dynamic discovery merge, configured provider state, and availability tracking.
* `ai-routing`: deterministic model and provider selection. It receives task requirements, explicit overrides, privacy flags, and fallback permission.
* `ai-transport`: shared retry, deadline, abort, URL validation, DNS and redirect checks, pinned safe provider request execution, explicit proxy handling, and `sdk-fetch.ts`.
* `sdk-fetch.ts`: WHATWG compatible custom fetch for OpenAI and Anthropic SDKs. It returns live `Response.body` streams, binds every validated DNS result to the actual socket, preserves TLS hostname and SNI, disables redirects, propagates abort, cleans sockets and streams, and applies backpressure without buffering complete responses.
* `ai-api`: NestJS controller, DTOs, guards, SSE writer, and normalized HTTP mapping.
* Existing `generation` remains separate and continues using `AiEngineService` for `/generate`.

**Data model sketch**:

No database entities or migrations. Credentials and registries stay in memory only. Contracts use provider namespace identifiers such as `openai:gpt-4o` and `ollama:llama3`, preventing cross provider collisions. `CapabilityState` is exactly `supported | unsupported | unknown`.

TypeScript contract shapes must define `ProviderId`, `ModelId`, `ChatRequest`, `ChatMessage`, text and multimodal `ContentPart`, `ToolDefinition`, `ToolCall`, `ToolResult`, `StructuredOutput`, `ChatResponse`, `Usage`, `StreamEvent`, `EmbeddingRequest`, `EmbeddingResponse`, `ProviderDefinition`, `ModelDefinition`, and `RoutingPolicy`. Chat responses normalize text, finish reason, tool calls, usage, provider, and model. Embeddings normalize vectors and dimensions. No provider SDK type crosses adapter boundary.

Required capability checks reject `unknown` and `unsupported` with `CAPABILITY_UNSUPPORTED`. Static catalog values are verified and authoritative. Dynamic discovery only fills missing fields, has freshness and expiry, and cannot overwrite verified values. Conflicts retain verified values and record a safe conflict state.

**API surface**:

| Endpoint | Method | Key inputs | Key outputs | Auth | Key errors |
|---|---|---|---|---|---|
| `/api/ai/providers` | GET | none | safe provider status and capabilities | `X-API-Key` | `401`, `429` |
| `/api/ai/providers/:provider/models` | GET | provider id, optional refresh | model definitions and metadata source | `X-API-Key` | provider errors |
| `/api/ai/providers/:provider/test` | POST | optional model and timeout | safe connection result | `X-API-Key` | configuration and provider errors |
| `/api/ai/models` | GET | capability, provider, availability filters | routable model definitions | `X-API-Key` | `400`, `429` |
| `/api/ai/chat` | POST | messages, model, provider, task, policy, tools, structured output | normalized response and safe usage metadata | `X-API-Key` | normalized AI errors |
| `/api/ai/chat/stream` | POST | chat request | normalized SSE events | `X-API-Key` | normalized AI errors |
| `/api/ai/embeddings` | POST | input, model, provider | vectors and safe usage metadata | `X-API-Key` | capability and provider errors |
| `/generate` | POST | existing `GenerateRequestDto` | existing generation response or SSE | `X-API-Key` | existing behavior |

**Normalized request and response contract**:

* Chat messages support system, user, assistant, and tool roles with text and multimodal content parts.
* Chat options include provider override, model override, task, temperature, token limit, tools, structured output schema, timeout, and privacy policy.
* Responses include text, finish reason, tool calls, usage, selected provider, selected model, and an explicit allowlist of safe metadata fields only: provider request id, model revision, latency class, and metadata source. No credentials, authorization headers, credentialed URLs, raw exceptions, or unreviewed provider payloads.
* Stream events are exact schemas: `start {requestId, provider, model}`, `text_delta {delta}`, `tool_call_delta {index, id?, name?, argumentsDelta}`, `usage {inputTokens?, outputTokens?, totalTokens?}`, `error {code, message, retryable}`, and `done {finishReason, usage?}`. `done` emits only after successful completion.
* Embeddings return vectors, model, provider, dimensions, and usage.
* Provider SDK types never cross adapter boundaries. SDK retry options are always `maxRetries: 0`; shared transport owns retry policy.
* SDK fetch uses live WHATWG streams. It must not convert provider responses to complete buffered bodies.

**Routing rules**:

1. Explicit model override selects its provider and validates required capabilities.
2. Explicit provider override selects only that provider and applies its configured default model when model is absent.
3. Configured default provider and model apply when compatible.
4. Configured fallback applies only when request has explicit `allowCrossProviderFallback: true`, request sensitivity is explicit (`public`, `internal`, or `sensitive`), operator policy allows that sensitivity, destination provider is approved, and capability requirements match.
5. Missing or ambiguous sensitivity, caller permission, operator permission, or destination approval fails closed. Authentication, validation, capability, model, and other non retryable errors never trigger fallback.
6. Ties resolve by configured order, then model id. No random selection.

**Error model**:

`PROVIDER_NOT_FOUND`, `PROVIDER_DISABLED`, `PROVIDER_NOT_CONFIGURED`, `AUTHENTICATION_FAILED`, `MODEL_NOT_FOUND`, `CAPABILITY_UNSUPPORTED`, `RATE_LIMITED`, `PROVIDER_UNAVAILABLE`, `REQUEST_TIMEOUT`, `INVALID_REQUEST`, `SSRF_BLOCKED`, `CLIENT_DISCONNECTED`, and `INTERNAL_AI_ERROR`. HTTP responses expose code, safe message, request id, and retryable flag. Raw provider messages stay in sanitized logs only.

**Value sourcing**:

| Action | Value | Source |
|---|---|---|
| Provider list | enabled state | environment configuration and registry definition |
| Provider list | capabilities | adapter declaration and verified catalog |
| Model list | model id and metadata | static catalog or provider discovery, with metadata source |
| Routing | selected provider and model | request overrides, environment defaults, registry, deterministic rules |
| Chat | response text and finish reason | adapter normalized provider response |
| Chat | usage | provider response when supplied, otherwise unknown |
| Embeddings | vectors and dimensions | provider response |
| SSE | event data | adapter stream and normalized lifecycle events |
| Error | normalized code | adapter classification and transport state |

**Key invariants**:

* No adapter SDK type appears in domain or controller code.
* No request runs when required capability metadata is false or unknown.
* No secret appears in API response, exception message, or log entry.
* No unapproved provider URL is contacted.
* No fallback crosses privacy boundary without explicit permission.
* Retry count and delay remain bounded.
* Client disconnect aborts upstream request.
* Existing generation path remains separate.

**Security model**:

Production startup fails when `NESTFORGE_API_KEY` is missing. Every `/api/ai` endpoint applies `ApiKeyGuard` and `ThrottlerGuard`; `X-API-Key` remains required. Rate limits use a hash of the API key plus trusted client network identity. Forwarded headers count only when the immediate peer is in explicit `TRUSTED_PROXY_CIDRS`; otherwise ignore them. Clients cannot spoof forwarding headers to bypass limits.

Transport accepts only configured `https` and explicitly permitted `http` for trusted local Ollama. Hosts, ports, and proxy use require explicit configuration. No ambient proxy is used. A custom transport normalizes URL, resolves all DNS A and AAAA results, converts IPv4 mapped IPv6 to IPv4 for classification, and rejects private, loopback, link local, multicast, reserved, cloud metadata, and other non global destinations. It binds validated addresses to the actual outbound connection, or uses an equivalent pinned dispatcher, preventing DNS validation time of check and time of use bypass. TLS hostname verification and SNI always use the original hostname. Redirects are disabled by default. If enabled, every target repeats full scheme, host, port, DNS, address, and proxy validation per hop. Local Ollama private URLs require explicit trusted operator configuration and strict destination validation.

Credentials remain environment controlled and backend only. Logs and responses exclude credentials, authorization headers, credentialed URLs, raw exceptions, prompts, complete responses, and unreviewed provider payloads.

**Configuration required**:

* `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_ENABLED`, `OPENAI_DEFAULT_MODEL`
* `ANTHROPIC_API_KEY`, `ANTHROPIC_BASE_URL`, `ANTHROPIC_ENABLED`, `ANTHROPIC_DEFAULT_MODEL`
* `OLLAMA_BASE_URL`, `OLLAMA_ENABLED`, `OLLAMA_DEFAULT_MODEL`, `OLLAMA_ALLOW_PRIVATE_URL`
* `AI_DEFAULT_PROVIDER`, `AI_DEFAULT_MODEL`, `AI_FALLBACK_PROVIDERS`
* `OPENAI_SDK_VERSION` (proposed `7.82.1`, pending package installation validation)
* `ANTHROPIC_SDK_VERSION` (retain current declared `^0.32.0`; no upgrade proposed)
* `AI_TIMEOUT_MS`, `AI_MAX_RETRIES`, `AI_RETRY_BASE_DELAY_MS`, `AI_RETRY_AFTER_MAX_MS`
* `AI_ALLOWED_BASE_URLS`, `AI_ALLOWED_SCHEMES`, `AI_ALLOWED_PORTS`, `AI_PROXY_URL`
* `AI_ALLOW_SENSITIVE_FALLBACK`, `AI_APPROVED_FALLBACK_PROVIDERS`, `AI_MAX_MESSAGES`, `AI_MAX_CONTENT_BYTES`, `AI_MAX_TOOLS`, `AI_MAX_SCHEMA_BYTES`, `AI_MAX_OUTPUT_TOKENS`, `AI_MAX_EMBEDDING_INPUTS`, `AI_MAX_EMBEDDING_BYTES`, `AI_MAX_VECTOR_COUNT`, `AI_MAX_VECTOR_DIMENSIONS`, `AI_MAX_CONCURRENT_PER_KEY`, `AI_MAX_CONCURRENT_PER_PROVIDER`
* `NESTFORGE_API_KEY`, `TRUSTED_PROXY_CIDRS`, `AI_DISCOVERY_TIMEOUT_MS`, `AI_DISCOVERY_REFRESH_MIN_MS`, `AI_DISCOVERY_CACHE_TTL_MS`, `AI_DISCOVERY_STALE_TTL_MS`

Unset credentials disable providers. Values are loaded through a centralized typed configuration service. No API key is returned by configuration endpoints.

**Critical test scenarios**:

* OpenAI, Anthropic, and Ollama mocked chat responses verify **AC-1**, **AC-4**, **AC-12**.
* Existing `/generate` fixtures verify unchanged Anthropic behavior under **AC-2**, **AC-13**.
* Unknown capability rejects embeddings or tools under **AC-6**.
* Invalid key, timeout, rate limit, provider outage, and malformed response verify **AC-7**, **AC-9**, **AC-11**, **AC-12**.
* Loopback, metadata, private, link local, multicast, reserved, IPv4 mapped IPv6, DNS change, redirect, disallowed scheme, port, host, and proxy targets reject under **AC-8**, **AC-12**.
* Production missing key, missing key request, spoofed forwarding headers, and trusted proxy cases verify **AC-9**.
* Every sensitivity, caller permission, operator permission, and destination approval combination verifies fail closed fallback policy under **AC-5**.
* Client disconnect aborts mocked upstream work during connection, stream, backoff, and iterator cleanup under **AC-10**, **AC-12**.
* Oversized messages, tools, schemas, embeddings, vectors, output limits, concurrency, spend or quota controls reject under **AC-12**.
* Discovery refresh throttling, cache and stale lifetimes, outage behavior, request coalescing, conflicts, and unverified capability protection verify **AC-4**, **AC-6**, **AC-12**.
* SDK fetch tests verify DNS rebinding, actual socket pinning, IPv4 and IPv6, TLS hostname and SNI, redirect rejection, per hop validation, proxy environment isolation, connection abort, stream abort, backpressure, SDK retry disablement, credential safe errors, and malformed or interrupted provider streams.

## Build plan

1. Add concrete domain contracts, capability states, normalized errors, exact stream schemas, resource limits, privacy policy, and typed configuration. No schema change. Satisfies **AC-1**, **AC-5**, **AC-6**, **AC-7**, **AC-11**.
2. Extract shared transport safety, one overall deadline, bounded retry owner, abort, URL and proxy policy, DNS address classification, pinned connection, TLS verification, and per hop redirect validation. Disable SDK retries. Satisfies **AC-8**, **AC-11**, **AC-12**.
3. Add `sdk-fetch.ts`, then OpenAI SDK and Anthropic SDK adapters with retries disabled, plus native Ollama adapter and mocked contract tests. Keep existing `AiEngineService` unchanged. Satisfies **AC-1**, **AC-2**, **AC-12**.
4. Add static registry, provider discovery merge, capability filtering, and deterministic routing. Satisfies **AC-4**, **AC-5**, **AC-6**, **AC-12**.
5. Add AI module and REST endpoints with DTOs, existing guards, normalized HTTP errors, and endpoint tests. Satisfies **AC-3**, **AC-7**, **AC-9**, **AC-12**.
6. Add SSE streaming with abort handling, disconnect detection, normalized lifecycle events, and stream tests. Satisfies **AC-10**, **AC-12**.
7. Add embeddings endpoint and capability tests. Satisfies **AC-3**, **AC-6**, **AC-12**.
8. Add regression fixtures for `/generate`, run full npm validation, and confirm no frontend, CLI, SQLite, or unrelated dependency changes. Preserve existing `AI_TIMEOUT_MS` and `AI_MAX_RETRIES` interpretation; use separate generic settings where needed. Satisfies **AC-2**, **AC-13**.

## Consequences

**Positive**:

* Business services no longer depend on provider SDKs.
* OpenAI, Anthropic, and Ollama share predictable API behavior.
* Capability checks prevent false support claims.
* Existing generation behavior remains isolated and compatible.
* Future Gemini, Groq, and OpenAI compatible adapters can implement the same contracts.

**Negative / tradeoffs**:

* Three adapters and protocol translations increase backend code.
* Provider capability differences require explicit unknown states and more tests.
* DNS and redirect validation adds connection setup complexity.
* In memory configuration requires process restart for changes.
* Provider discovery can be slow or unavailable. Bounded timeout, refresh throttle, request coalescing, cache TTL, stale TTL, and explicit stale behavior keep in process state only.
* Resource and concurrency limits can reject legitimate large requests. Operators must choose bounded values.
* Retry ownership and pinned DNS transport add implementation complexity.

**Neutral**:

* Frontend and CLI continue using existing contracts during Stage A.
* SQLite remains unchanged.
* Provider usage metrics are returned only when providers supply them and are not persisted.

## Follow-up

* [ ] Add Gemini, Groq, and OpenAI compatible adapters in a later backend stage.
* [ ] Migrate frontend provider management UI after Stage A approval.
* [ ] Migrate CLI provider selection after frontend and API contracts stabilize.
* [ ] Decide whether persistent user or tenant provider policy is needed before multi tenant rollout.
* [ ] After approval, update supported runtime, CI, deployment images, and README to Node.js 24, install and validate `openai@7.82.1`, retain current `@anthropic-ai/sdk` declaration `^0.32.0`, and update `package-lock.json` with the approved package change only. Validate `sqlite3` native loading, custom fetch `Response`, `ReadableStream`, and `AbortSignal` behavior, abort cleanup, TLS and SNI, retries, and provider error normalization. Do not perform unrelated dependency upgrades.

## Rationale

Reasoning and options: see `rationale.md`.
