# AGENTS.md — Duobingo Coding Agent Contract

This file is the authoritative contract for every human contributor and every autonomous coding agent (GitHub Copilot, Cursor, OpenCode, etc.) working on this repository. Read it before writing or changing any code.

## 1. Monorepo map

| Path | Purpose |
|------|---------|
| `package.json` (root) | npm workspaces: `frontend`, `backend`. Single `package-lock.json`. Node 24.x, npm >= 11. |
| `frontend/` | Vue 3 + Vite 8 SPA, Pinia, Vue Router (**hash history**), Bootstrap 5, Axios. Static build → `frontend/dist/`. |
| `frontend/src/router.js` | Hash-based routes: `/`, `/verify-email`, `/lessons`, `/dashboard` → redirect. Preserve `/\#/verify-email` so `APP_VERIFY_URL` email links never break. |
| `frontend/index.html` | SEO/GEO entry: canonical, robots, Open Graph, Twitter cards, JSON-LD `@graph`, `/llms.txt` + `/llms-full.txt` discovery links, semantic `<noscript>` fallback. |
| `frontend/public/` | Static SEO/GEO files served by Vercel: `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `.well-known/agent.json`, `og-cover.svg`. |
| `backend/` | Node.js 24 Express-style Vercel serverless API: Mongoose, Zod, Groq (`llama-3.3-70b-versatile`), Gmail API, bcrypt, JWT. |
| `backend/api/` | Routable serverless handlers: `auth/*`, `lessons.js`, `progress.js`, `ai/evaluate-answer.js`. |
| `backend/api/_lib/` | Private helpers (non-routable): `database.js`. |
| `backend/api/_utils/` | Private helpers (non-routable): CORS wrapper `cors.js`. |
| `scripts/ci/scan-secrets.js` | Zero-dependency secret scanner used by CI. Never weaken its allowlists. |
| `.github/workflows/security-ci.yml` | CI: Secret scan, Backend, Frontend jobs (runs on push + PR to `main`). |

## 2. Exact build, lint, test & security gates

Run locally before every commit and always before opening a Pull Request:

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

All gates must be 100% green: secret scanner, ESLint/backend syntax gate, `node:test` suites, Vite production build, `npm audit` at 0 high+ vulnerabilities across root, `frontend`, and `backend`.

## 3. Code & security invariants

- `backend/api/_lib` and `backend/api/_utils` are **private helpers** — never routable as endpoints.
- Every new backend endpoint must use the CORS wrapper (`allowCors` from `backend/api/_utils/cors`) and the appropriate auth middleware:
  - `requireAuth` — enforces `isEmailVerified` (403 `EMAIL_NOT_VERIFIED` otherwise).
  - `optionalAuth` — for public-friendly endpoints.
- All Groq outputs must be validated with strict Zod schemas before use.
- Never modify or weaken `scripts/ci/scan-secrets.js` allowlists to bypass real credential checks.
- Never commit `.env` files, real tokens, API keys, or secrets. Placeholders (`your_*`, `replace_with_*`, `example`) only.
- Keep SEO/GEO artifacts synchronized whenever APIs or features change:
  `frontend/index.html`, `frontend/public/llms.txt`, `frontend/public/llms-full.txt`,
  `frontend/public/.well-known/agent.json`, `frontend/public/sitemap.xml`,
  `frontend/public/robots.txt`, `README.md`, `AGENTS.md`.

## 4. Enterprise Git & PR workflow for agents

- **Direct pushes to `main` are forbidden.** The `main` branch is protected by an enterprise GitHub Repository Ruleset (`main-enterprise-protection`).
- Always branch from latest `main`: `feat/...`, `fix/...`, `chore/...`, `docs/...`.
- Use Conventional Commits: `feat(area): description`, `fix(area): description`, etc.
- Run all local CI gates (section 2) before pushing.
- Open a Pull Request targeting `main`.
- **Only repository owner `@ongunakaycom` is authorized to approve and merge Pull Requests into `main`.**
- All CI checks (`security-ci.yml` jobs) must pass before merge.

## 5. What agents must never do

- Never force-push to `main`.
- Never commit secrets or real `.env` values.
- Never add heavy runtime dependencies (`npm audit --omit=dev --audit-level=high` must stay at 0).
- Never rewrite the SPA into Nuxt/SSR or change the hash routing.
- Never disable or weaken the secret scanner, CORS wrapper, or auth middleware.
