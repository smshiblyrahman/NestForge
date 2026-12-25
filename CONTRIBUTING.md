# Contributing to NestForge

## Development

Use Node.js 18 or newer. Install workspace dependencies with `npm install`, then run the backend, frontend, or both with the scripts in the root `package.json`.

Before opening a pull request, run:

```bash
npm ci
npm run lint
npm run build
npm test -- --runInBand
```

Use `npm run lint:fix` only for safe automatic formatting. Review every resulting diff before committing. CI treats lint errors as blocking; existing explicit `any` and hook dependency findings remain warnings until typed replacements land.

## Pull requests

Keep changes focused. Add tests for behavior changes. Do not commit `.env` files, API keys, generated output, databases, or provider responses containing secrets. Document breaking changes and update the architecture notes when a boundary changes.

Generated code must remain untrusted. Tests must not execute generated code or install generated dependencies.
