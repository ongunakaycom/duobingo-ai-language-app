# Contributing to Duobingo

Duobingo is an open-source, AI-powered language learning platform (Vue 3 + Node.js 24 serverless, npm workspaces monorepo). This document defines the enterprise contribution workflow for **human collaborators and AI coding agents alike**.

## Repository governance policy

- The `main` branch is protected by an enterprise GitHub Repository Ruleset (`main-enterprise-protection`, enforced via `.github/CODEOWNERS` + `scripts/github/ruleset-main.json`).
- **Direct pushes to `main` are forbidden.** All changes enter `main` through a Pull Request.
- All CI checks (`.github/workflows/security-ci.yml`) must pass: secret scan, lint, `node:test` suites, Vite build, `npm audit`.
- **Only repository owner `@ongunakaycom` merges Pull Requests into `main`** (code-owner review required). Collaborators never receive Admin rights — they can push feature branches and open PRs, but not merge to `main`.

## Getting started

```bash
git clone https://github.com/ongunakaycom/duobingo-ai-language-app.git
cd duobingo-ai-language-app
npm ci
```

Configure `frontend/.env.local` and `backend/.env` (see `README.md` "Quick Start"). Never commit real `.env` values.

## Workflow

1. Create a branch from latest `main`:

   ```bash
   git switch main
   git pull --ff-only
   git switch -c feat/your-feature     # or fix/, chore/, docs/
   ```

2. Make scoped changes. Add or update `node:test` unit tests for any behavior change.

3. Run the full local verification:

   ```bash
   node scripts/ci/scan-secrets.js
   npm run lint --workspace=frontend
   npm run lint --workspace=backend
   npm run test --workspace=frontend
   npm run test --workspace=backend
   npm run build --workspace=frontend
   npm audit --omit=dev --audit-level=high
   ```

4. Commit with Conventional Commits:

   ```bash
   git commit -m "feat(lessons): add CEFR lesson list view"
   ```

5. Push and open a Pull Request against `main`:

   ```bash
   git push -u origin feat/your-feature
   gh pr create --base main --head feat/your-feature
   ```

6. Use the [Pull Request template](.github/PULL_REQUEST_TEMPLATE.md). The PR is ready when all checks are green.

7. Wait for `@ongunakaycom` to review and merge. Only `@ongunakaycom` can approve/merge into `main`.

## Zero-secret policy

- Never commit `.env`, `.env.local`, tokens, API keys, or database URIs.
- `scripts/ci/scan-secrets.js` blocks committed credentials in CI; run it locally before pushing.
- Documentation examples use placeholders only (`your_*`, `replace_with_*`, `example`).

## SEO / GEO / agent artifacts

When endpoints or behavior change, keep synchronized:

- `frontend/index.html` (canonical, Open Graph, JSON-LD `@graph`, `<noscript>`)
- `frontend/public/llms.txt` and `llms-full.txt`
- `frontend/public/.well-known/agent.json`
- `frontend/public/robots.txt` and `sitemap.xml`
- `README.md` and `AGENTS.md`

## Recognition

Recognized contributors are listed in `CONTRIBUTORS.md`. Repository access is managed with `scripts/github/manage-contributors.sh` (default role `push` = Write: feature branches + PRs; `admin` is never assigned).
