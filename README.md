# Duobingo — AI-Powered Language Learning App

[![Security CI](https://github.com/ongunakaycom/duobingo-ai-language-app/actions/workflows/security-ci.yml/badge.svg)](https://github.com/ongunakaycom/duobingo-ai-language-app/actions/workflows/security-ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](https://nodejs.org/)

Duobingo is a Duolingo-inspired language learning platform built as an npm-workspaces monorepo. The Vue 3 client delivers a responsive, gamified learning experience, while the Express-style backend runs as Vercel serverless functions backed by MongoDB, Gmail API, and Groq.

**Live:** [App](https://duobingo-is-a-duolingo-inspired-web-application.vercel.app) · [API](https://duolingo-vue-backend.vercel.app/api/lessons)

## Highlights

- **English-only UI** — the interface is in English; the learning curriculum currently features Spanish lessons (additional language packs planned).
- **AI-powered feedback** — Groq (`llama-3.3-70b-versatile`) evaluates learner sentences with CEFR-aligned grammar feedback, validated by strict Zod schemas.
- **Mandatory email verification** — new signups receive a verification email sent through the **Gmail API** (OAuth `gmail.send`, lazily refreshed access tokens, per-invocation caching). Login returns `403 EMAIL_NOT_VERIFIED` until the account is confirmed.
- **Zero-friction legacy migration** — accounts created before the verification cutover are grandfathered and flipped to verified in a one-way, idempotent migration on the first database connection. Nobody has to re-verify.
- **Lesson & progress tracking** — lessons, XP, streaks, accuracy, and completed lessons persisted in MongoDB.
- **Vector-based mistake memory** — mistakes are embedded locally with a deterministic 768-dim SHA-256 feature hash (no external embedding API) and retrieved through the MongoDB Atlas `vector_index` for prompt context.
- **Self-built security CI** — a dependency-free secret scanner plus tests, lint, build, and `npm audit` gates on GitHub's own runners. No third-party security bots.
- **Zero known npm vulnerabilities** — `npm audit` is clean across the workspace lockfile.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Vue 3, Vite 8, Pinia, Vue Router, Bootstrap 5, Axios |
| Backend | Node.js 24, Express, Mongoose, Zod, Bcryptjs, JWT, Gmail API OAuth, Serverless-http |
| AI | Groq API (`llama-3.3-70b-versatile`) |
| Email | Gmail API (`gmail.send` OAuth scope) |
| Database | MongoDB Atlas — isolated `duobingo` project/database, Vector Search (`vector_index`) |
| Deployment | Vercel — frontend and `backend/` from this monorepo (project `duolingo-vue-backend`) |
| CI/CD | GitHub Actions (secret scanning, tests, lint, build, npm audit) |
| Package manager | npm workspaces |

## AI, GEO & Agent Discovery

Duobingo is optimized for both traditional search engines and generative AI / answer engines (ChatGPT Search, Perplexity, Gemini, Claude) as well as autonomous coding agents:

| Artifact | URL | Purpose |
|----------|-----|---------|
| `robots.txt` | `/robots.txt` | Allows Googlebot, Bingbot, and generative-AI crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, PerplexityBot, Google-Extended, Applebot-Extended); points to the sitemap. |
| `sitemap.xml` | `/sitemap.xml` | XML sitemap indexing the canonical root URL (`changefreq: weekly`, no hash fragments). |
| `llms.txt` | `/llms.txt` | Concise LLM index following the [llmstxt.org](https://llmstxt.org) specification (executive summary, architecture, key links). |
| `llms-full.txt` | `/llms-full.txt` | Comprehensive technical dossier: REST API catalog, architecture diagram, security controls, contributor workflow. |
| `.well-known/agent.json` | `/.well-known/agent.json` | Machine-readable agent manifest: name, version, author, frontend/backend URLs, capabilities, auth modes, documentation URLs, repository URL. |
| `index.html` | `/` | Semantic SEO `<head>` (canonical, robots, Open Graph, Twitter cards, JSON-LD `@graph` with WebSite/EducationalApplication/Person) plus a `<noscript>` fallback for non-JS crawlers. |
| `AGENTS.md` | repo root | Authoritative coding-agent contract: monorepo map, CI gates, code invariants, and the PR-only enterprise workflow. |

## Enterprise Governance & Branch Ruleset Policy

The `main` branch is protected by an enterprise GitHub Repository Ruleset (`main-enterprise-protection`, defined in `scripts/github/ruleset-main.json` and enforced server-side via `scripts/github/setup-governance.sh`):

- **Pull Request required** before any merge to `main` — direct pushes to `main` are forbidden.
- **1 approving review** required, with **code-owner review required** (`.github/CODEOWNERS` names `@ongunakaycom`).
- **Status checks must pass** (secret scan, backend, frontend) with a strict policy.
- **Branch deletion and force pushes are blocked**; linear history is required.
- **Only repository owner `@ongunakaycom`** can approve and merge Pull Requests into `main`. Collaborators/bots receive `push` (Write) access at most via `scripts/github/manage-contributors.sh` so they can push feature branches and open PRs, but never `admin`.

All humans and AI agents must work on feature branches (`feat/`, `fix/`, `chore/`, `docs/`) branched from latest `main`, use Conventional Commits, run the local CI gates, and open a Pull Request targeting `main`.

## Architecture

```text
┌────────────────────────────┐        ┌─────────────────────────────────────┐
│  Vue 3 SPA (this repo)     │  HTTPS │  Vercel Serverless (backend/)       │
│  duobingo-ai-language-app  ├───────►│  duolingo-vue-backend (project)     │
│  Pinia · Axios  │  JWT   │  7 functions: auth / lessons /      │
└────────────────────────────┘        │  progress / ai                      │
                                      └───────┬───────────┬─────────────────┘
                                              │           │
                                    ┌─────────▼──┐   ┌────▼──────────────┐
                                    │ MongoDB    │   │ Groq (LLM)        │
                                    │ Atlas      │   │ Gmail API (mail)  │
                                    └────────────┘   └───────────────────┘
```

Every push to `main` triggers two GitHub-integrated Vercel deployments from this repository: the SPA (`frontend/`) and the API (`backend/`). No manual deploy steps.

## Email Verification Flow

```text
signup → 32-byte CSPRNG token → SHA-256 hash stored on the user
       → Gmail API verification link (24h TTL, 60s resend cooldown)
login  → unverified? → 403 EMAIL_NOT_VERIFIED
       → verified?  → JWT (1h expiry)
verify-email (GET link / POST token) → isEmailVerified = true
```

Legacy accounts (created before the cutover timestamp baked into
`services/auth/legacyAccount.js`) are migrated to verified on the first DB
connection — one `$updateMany`, idempotent, zero user action required.

## Repository Structure

```text
duobingo-monorepo/
├── .github/
│   ├── CODEOWNERS                    # Global code owner: @ongunakaycom
│   ├── copilot-instructions.md       # Copilot rules pointer -> AGENTS.md
│   ├── PULL_REQUEST_TEMPLATE.md      # PR checklist
│   └── workflows/
│       └── security-ci.yml           # Secret scan, lint, tests, build, npm audit
├── scripts/
│   ├── ci/
│   │   └── scan-secrets.js           # Zero-dependency secret scanner (used by CI)
│   └── github/                       # Enterprise governance automation
│       ├── ruleset-main.json         # main Repository Ruleset payload
│       ├── setup-governance.sh       # Repo metadata + ruleset via gh API
│       └── manage-contributors.sh    # Collaborator permission helper
├── AGENTS.md                         # Coding agent contract (authoritative)
├── CONTRIBUTING.md                   # Enterprise contribution workflow
├── CONTRIBUTORS.md                   # Recognized contributors
├── frontend/
│   ├── public/                       # Static SEO/GEO assets (served by Vercel)
│   │   ├── robots.txt
│   │   ├── sitemap.xml
│   │   ├── llms.txt
│   │   ├── llms-full.txt
│   │   ├── .well-known/agent.json
│   │   ├── og-cover.svg
│   │   ├── favicon.ico
│   │   ├── manifest.json
│   │   ├── logo192.png
│   │   └── logo512.png
│   ├── src/
│   │   ├── components/            # Landing, lessons, dashboard, UI
│   │   ├── views/                 # Route-level views (Home, VerifyEmail)
│   │   ├── store/                 # Pinia stores
│   │   ├── axios.js               # API client + JWT interceptor
│   │   ├── router.js
│   │   └── main.js
│   ├── test/                      # Frontend unit tests (node:test)
│   ├── eslint.config.js
│   ├── index.html                 # SEO/GEO entry + JSON-LD @graph + noscript fallback
│   └── vite.config.js
├── backend/                       # Vercel serverless API (project: duolingo-vue-backend)
│   ├── api/                       # Vercel serverless handlers
│   │   ├── auth/                  # signup, login, verify-email, resend-verification
│   │   ├── ai/                    # evaluate-answer
│   │   ├── _lib/                  # Private helpers (non-routable)
│   │   ├── _utils/                # CORS wrapper
│   │   ├── lessons.js
│   │   └── progress.js
│   ├── middleware/
│   ├── models/                    # User, Lesson, Progress
│   ├── services/
│   │   ├── ai/                    # Groq client, Zod schemas, embeddings, vector search
│   │   ├── auth/                  # Registration, login, verification, legacy migration
│   │   └── email/                 # Gmail API OAuth mailer
│   ├── scripts/                   # Seed + syntax gate
│   ├── test/                      # Backend unit tests (node:test)
│   ├── .env.example               # Backend environment variable template
│   └── vercel.json                # Empty config; CORS is applied per handler
├── package.json                   # Workspace root
├── package-lock.json              # Single lockfile used by CI
└── vercel.json                    # Frontend production build config
```

## Prerequisites

- **Node.js 24.x** and **npm >= 11**
- A MongoDB connection string (local MongoDB or MongoDB Atlas)
- A Groq API key ([console.groq.com](https://console.groq.com))
- Google OAuth client credentials and a Gmail API refresh token with the `gmail.send` scope
- Vercel account (for deployment)

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/ongunakaycom/duobingo-ai-language-app.git
cd duobingo-ai-language-app
npm ci
```

The root `npm ci` installs both workspaces from the committed root lockfile.

### 2. Configure the frontend

Create `frontend/.env.local`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
```

For production, point it at the deployed backend:

```env
VITE_API_BASE_URL=https://duolingo-vue-backend.vercel.app/api
VITE_GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
```

### 3. Configure the backend

Create `backend/.env` (see [`backend/.env.example`](backend/.env.example)):

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET_KEY=your_long_random_secret
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
GOOGLE_CLIENT_ID=your_google_oauth_client_id.apps.googleusercontent.com
ADMIN_NOTIFY_EMAIL=info@ongunakay.com
GMAIL_CLIENT_ID=your_oauth_web_client_id
GMAIL_CLIENT_SECRET=your_oauth_web_client_secret
GMAIL_REFRESH_TOKEN=your_gmail_send_refresh_token
GMAIL_SENDER=info@ongunakay.com
GMAIL_FROM_NAME=Duobingo
APP_VERIFY_URL=https://duobingo-is-a-duolingo-inspired-web-application.vercel.app/#/verify-email
```

> These variable names must match the environment variables configured in Vercel.

For Gmail API mail delivery, enable the Gmail API in the Google Cloud project and authorize the sender with the `https://www.googleapis.com/auth/gmail.send` scope. Create the refresh token using the OAuth web client, then add all `GMAIL_*` variables to the **backend Vercel project**. Keep the OAuth client secret and refresh token out of Git — the secret scanner in CI will fail the build if one leaks.

### 4. Run locally

```bash
# Frontend (http://localhost:8080)
npm run dev:frontend

# Backend (Vercel serverless runtime)
cd backend
npx vercel dev
```

### 5. Seed lessons (optional)

```bash
cd backend
node scripts/seed-lessons.js
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the frontend dev server |
| `npm run dev:frontend` | Start the frontend workspace |
| `npm run dev:backend` | Start the backend workspace |
| `npm run build` | Production build for the frontend |
| `npm run lint --workspace=frontend` | ESLint for the frontend |
| `npm run lint --workspace=backend` | Syntax gate for every backend file |
| `npm run test --workspace=frontend` | Frontend unit tests |
| `npm run test --workspace=backend` | Backend unit tests |
| `node scripts/ci/scan-secrets.js` | Run the secret scanner locally |

## Testing

Both workspaces use Node's built-in test runner — no extra test framework required. **95 tests total (71 backend, 24 frontend), all green in CI.**

```bash
npm run test --workspace=backend
npm run test --workspace=frontend
```

Current coverage includes:

- Backend authorization middleware (`requireAuth`, `authMiddleware`, `optionalAuth`) enforcing `isEmailVerified`
- Email verification flow (CSPRNG token hashing, signup, `403 EMAIL_NOT_VERIFIED` login block, verification, rate-limited resend, Gmail API OAuth)
- Legacy account grandfathering (`isLegacyAccount` + idempotent DB migration)
- Groq AI evaluation client (`callGroqJSON`), strict Zod schema validation, and deterministic local embeddings
- CORS wrapper preflight and normal request handling
- Frontend Vercel config, auth/verification UI & router checks
- SEO/GEO static-file verification (`index.html`, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `/.well-known/agent.json`) and governance files (`AGENTS.md`, `.github/CODEOWNERS`, `scripts/github/ruleset-main.json`)

## CI/CD Pipeline

Every push and pull request to `main` runs **Security CI** on GitHub's free
Ubuntu runners — entirely self-built, no third-party security services:

| Job | Purpose |
|-----|---------|
| Secret scan | Custom zero-dependency scanner blocks committed credentials (API keys, private keys, DB URIs, assigned secrets) with placeholder allowlisting |
| Lint Frontend / Backend | ESLint and a full backend syntax gate |
| Test Frontend / Backend | 95 unit tests across both workspaces (71 backend, 24 frontend) |
| Build Frontend | Vite production build |
| Security Audit | `npm audit --omit=dev --audit-level=high` on both workspaces |

The scanner is [scripts/ci/scan-secrets.js](scripts/ci/scan-secrets.js) — run it locally anytime:

```bash
node scripts/ci/scan-secrets.js
```

### Deployment

Deployments are fully GitHub-integrated — push to `main` and Vercel does the rest:

| Artifact | Repository | Vercel project | Trigger |
|----------|-----------|----------------|---------|
| Frontend SPA | `duobingo-ai-language-app` (this repo) | `duobingo-is-a-duolingo-inspired-web-application` | push to `main` |
| Backend API | `duobingo-ai-language-app` (`backend/`) | `duolingo-vue-backend` | push to `main` |

The repository ships [deploy workflow files](.github/workflows/) for frontend
and backend. They deploy to Vercel Production on every push to `main` (the
required `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID_*` secrets are
configured), alongside Vercel's Git integration.

Manual deployment, if ever needed:

```bash
# Frontend (from repository root)
npx vercel deploy --prod

# Backend (from backend/)
npx vercel deploy --prod
```

## API Overview

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/signup` | Register an unverified user and send a verification email | No |
| `POST` | `/api/auth/login` | Authenticate verified users and return a JWT | No |
| `GET` / `POST` | `/api/auth/verify-email` | Verify an account using the email token | No |
| `POST` | `/api/auth/resend-verification` | Resend a verification email (60s cooldown) | No |
| `POST` | `/api/auth/google` | Sign in / sign up with a Google ID token (merges or creates account) | No |
| `POST` | `/api/auth/link-password` | Link a password to a Google-only account (requires JWT) | Yes |
| `GET` | `/api/lessons` | List lessons (`?lessonId=` for one lesson) | Optional |
| `GET` | `/api/progress` | Fetch the current user's progress | Yes |
| `POST` | `/api/progress` | Record XP, words, accuracy, and completed lesson | Yes |
| `POST` | `/api/ai/evaluate-answer` | Evaluate a sentence with Groq | Optional |

Authenticated requests use:

```http
Authorization: Bearer <jwt>
```

## Environment Variables

| Variable | Workspace | Required | Description |
|----------|-----------|----------|-------------|
| `VITE_API_BASE_URL` | Frontend | Yes | Base URL of the backend API |
| `MONGO_URI` | Backend | Yes | MongoDB connection string |
| `JWT_SECRET_KEY` | Backend | Yes | JWT signing and verification secret |
| `GROQ_API_KEY` | Backend | Yes | Groq API key |
| `GROQ_MODEL` | Backend | No | Groq model ID (defaults to `llama-3.3-70b-versatile`) |
| `GROQ_API_URL` | Backend | No | Groq API endpoint override |
| `GOOGLE_CLIENT_ID` | Backend | Yes | Google OAuth web client ID (audience for ID token verification) |
| `ADMIN_NOTIFY_EMAIL` | Backend | No | Admin email for new-user notifications (defaults to `info@ongunakay.com`) |
| `GMAIL_CLIENT_ID` | Backend | Yes | Google OAuth web client ID with Gmail API access |
| `GMAIL_CLIENT_SECRET` | Backend | Yes | Google OAuth client secret |
| `GMAIL_REFRESH_TOKEN` | Backend | Yes | Refresh token authorized for the `gmail.send` scope |
| `GMAIL_SENDER` | Backend | Yes | Mailbox used as the sender |
| `GMAIL_FROM_NAME` | Backend | No | Sender display name (defaults to `Duobingo`) |
| `APP_VERIFY_URL` | Backend | No | Frontend verification URL (defaults to production `/#/verify-email`) |
| `EMAIL_VERIFICATION_TTL_HOURS` | Backend | No | Verification token lifetime in hours (defaults to `24`) |
| `EMAIL_VERIFICATION_RESEND_COOLDOWN_SECONDS` | Backend | No | Resend cooldown in seconds (defaults to `60`) |
| `ALLOWED_ORIGIN` | Backend | No | Additional comma-separated trusted origins for CORS |

## Security

- New accounts require email verification before login (`403 EMAIL_NOT_VERIFIED`) and protected API access. Accounts created before the verification cutover are grandfathered and migrated to verified status on the first database connection.
- Verification tokens are generated with a CSPRNG, stored as SHA-256 hashes, and expire automatically (24h default).
- JWT tokens expire after one hour.
- Passwords are hashed with bcrypt (cost factor 10).
- CORS is restricted to trusted origins (the production frontend, optional `ALLOWED_ORIGIN` overrides, and `localhost` outside production), with `Vary: Origin` and credentials enabled.
- GitHub security features are active: **CodeQL** code scanning, **Dependabot** weekly root package updates, and **Secret Scanning** with **Push Protection**.
- A self-built secret scanner, unit tests, syntax gates, and `npm audit` run in CI on every push and PR.
- Never commit `.env` files or real credentials — the scanner will catch them.

## Google Sign-In & Corporate Email Policy

- **Continue with Google** is available on login and signup via Google Identity Services. ID tokens are verified with `google-auth-library` (audience, issuer, `email`, `email_verified`, non-disposable domain).
- **Manual (email/password) signup** is restricted to corporate/institutional domains:
  - Corporate domains (e.g. `ongunakay.com`) → allowed.
  - `gmail.com` / `googlemail.com` → redirected to Google Sign-In (`USE_GOOGLE_SIGNIN`).
  - Other free webmail (yahoo, outlook, …) → rejected (`CORPORATE_EMAIL_REQUIRED`).
  - Disposable/temporary domains → rejected (`DISPOSABLE_EMAIL_NOT_ALLOWED`).
- **Account merging** (Case A/B/C): signing in with Google on an existing email/password account links the Google sub and upgrades the provider to `hybrid`; a Google-only account gets `password: null` and cannot log in via the password form (`400 USE_GOOGLE_SIGNIN`) until a password is linked via `/api/auth/link-password`.
- New-user signups trigger a best-effort admin notification to `ADMIN_NOTIFY_EMAIL` (default `info@ongunakay.com`).

See [SECURITY.md](SECURITY.md) for the vulnerability disclosure policy.

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Keep changes scoped and add tests where behavior changes.
4. Run lint, tests, the secret scanner, and the production build locally.
5. Commit using [Conventional Commits](https://www.conventionalcommits.org/).
6. Open a pull request against `main`.

```bash
npm run lint --workspace=frontend
npm run lint --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=backend
node scripts/ci/scan-secrets.js
npm run build --workspace=frontend
```

## License

This project is licensed under the [MIT License](LICENSE).

## Contact

- GitHub: [ongunakaycom](https://github.com/ongunakaycom)
- Email: [info@ongunakay.com](mailto:info@ongunakay.com)
- Repository: [duobingo-ai-language-app](https://github.com/ongunakaycom/duobingo-ai-language-app) — the Vue frontend and the `backend/` serverless API deploy from this monorepo.

---

<sup>Duobingo — Learn new languages, have fun, and progress.</sup>
