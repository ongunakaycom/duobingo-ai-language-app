# GitHub Copilot Instructions — Duobingo

This repository is governed by [`AGENTS.md`](AGENTS.md) at the repo root. Copilot Coding Agent and workspace agents must obey it automatically.

## Mandatory rules

1. **Read `AGENTS.md` first.** It defines the monorepo map, the exact CI gates, code invariants, and the PR workflow.
2. **Conventional Commits only:** `feat(area):`, `fix(area):`, `chore(area):`, `docs(area):`.
3. **Tests:** Node's built-in runner (`node:test` + `node:assert/strict`). No extra test frameworks.
4. **Backend invariants:** `backend/api/_lib` and `backend/api/_utils` are private (non-routable). Every endpoint uses the CORS wrapper plus `requireAuth` (enforces `isEmailVerified`) or `optionalAuth`. Groq outputs validated with strict Zod schemas.
5. **Security:** never commit secrets/real `.env` values; never weaken `scripts/ci/scan-secrets.js`.
6. **SEO/GEO sync:** when APIs or features change, update `frontend/index.html`, `frontend/public/llms.txt`, `frontend/public/llms-full.txt`, `frontend/public/.well-known/agent.json`, `README.md`, and `AGENTS.md`.
7. **Branching:** no direct pushes to `main`. Branch from latest `main`, run the local gates, open a Pull Request targeting `main`. Only `@ongunakaycom` merges into `main`.

## Local verification before any PR

```bash
npm ci
node scripts/ci/scan-secrets.js
npm run lint --workspace=frontend
npm run lint --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=backend
npm run build --workspace=frontend
npm audit --omit=dev --audit-level=high
```
