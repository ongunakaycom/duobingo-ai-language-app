# Duobingo — AI-Powered Language Learning App

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![npm](https://img.shields.io/badge/npm-%5E11-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/)

Duobingo is a Duolingo-inspired language learning platform built as an npm-workspaces monorepo. The Vue 3 client delivers a responsive, gamified learning experience, while the Express backend runs as Vercel serverless functions backed by MongoDB, Gmail API, and Groq.

## Highlights

- **Monorepo architecture** — one repository for frontend, backend, tests, and CI/CD.
- **Multi-language UI** — English, Spanish, German, and Turkish locales.
- **AI-powered feedback** — Groq evaluates learner sentences with CEFR-aligned grammar feedback.
- **Mandatory email verification & JWT authentication** — bcrypt password hashing, Gmail API verification messages, and protected progress endpoints. Accounts created before the verification cutover remain verified.
- **Lesson & progress tracking** — lessons, XP, streaks, accuracy, and completed lessons persisted in MongoDB.
- **Vector-based mistake memory** — similar past mistakes are retrieved with MongoDB Atlas Vector Search.
- **Enterprise CI/CD** — linting, unit tests, builds, secret scanning, dependency review, vulnerability scanning, and Vercel deployments.
- **Zero known npm vulnerabilities** — `npm audit` is clean for the workspace lockfile.

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Vue 3, Vite 8, Pinia, Vue Router, Vue I18n, Bootstrap 5, Axios |
| Backend | Node.js 24, Express, Mongoose, Zod, Bcryptjs, JWT, Gmail API OAuth, Serverless-http |
| AI | Groq API (`llama-3.3-70b-versatile`) |
| Database | MongoDB / MongoDB Atlas (Vector Search) |
| Deployment | Vercel (frontend + serverless backend) |
| CI/CD | GitHub Actions, Gitleaks, Trivy, Zizmor, Dependency Review, npm audit |
| Package manager | npm workspaces |

## Repository Structure

```text
duobingo-monorepo/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                 # Lint, test, build, security gates
│   │   ├── deploy-frontend.yml    # Frontend production deployment
│   │   └── deploy-backend.yml     # Backend production deployment
│   └── dependabot.yml
├── frontend/
│   ├── src/
│   │   ├── components/            # Landing, lessons, dashboard, UI
│   │   ├── views/                 # Route-level views (Home, VerifyEmail)
│   │   ├── store/                 # Pinia stores
│   │   ├── locales/               # i18n messages
│   │   ├── axios.js               # API client + JWT interceptor
│   │   ├── router.js
│   │   └── main.js
│   ├── test/                      # Frontend unit tests (node:test)
│   ├── eslint.config.js
│   └── vite.config.js
├── backend/
│   ├── api/                       # Vercel serverless handlers
│   │   ├── auth/
│   │   ├── ai/
│   │   ├── _lib/
│   │   ├── _utils/
│   │   ├── lessons.js
│   │   └── progress.js
│   ├── middleware/
│   ├── models/
│   ├── services/
│   │   ├── ai/                    # Groq client, schemas, embeddings, vector search
│   │   ├── auth/                  # Registration, login, email verification, resend
│   │   └── email/                 # Gmail API OAuth mailer
│   ├── scripts/                   # Seed + syntax check
│   ├── test/                      # Backend unit tests (node:test)
│   ├── .env.example               # Backend environment variable template
│   └── vercel.json
├── package.json                   # Workspace root
├── package-lock.json              # Single lockfile used by CI
└── vercel.json                    # Frontend production build config
```

## Prerequisites

- **Node.js 24.x**
- **npm >= 11**
- A MongoDB connection string (local MongoDB or MongoDB Atlas)
- A Groq API key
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
```

For production, point it at the deployed backend:

```env
VITE_API_BASE_URL=https://duolingo-vue-backend.vercel.app/api
```

### 3. Configure the backend

Create `backend/.env` (see [`backend/.env.example`](backend/.env.example)):

```env
MONGO_URI=your_mongodb_connection_string
JWT_SECRET_KEY=your_long_random_secret
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
GMAIL_CLIENT_ID=your_oauth_web_client_id
GMAIL_CLIENT_SECRET=your_oauth_web_client_secret
GMAIL_REFRESH_TOKEN=your_gmail_send_refresh_token
GMAIL_SENDER=info@ongunakay.com
GMAIL_FROM_NAME=Duobingo
APP_VERIFY_URL=https://duobingo-is-a-duolingo-inspired-web-application.vercel.app/#/verify-email
```

> These variable names must match the environment variables configured in Vercel.

For Gmail API mail delivery, enable the Gmail API in the Google Cloud project and authorize the Workspace sender with the `https://www.googleapis.com/auth/gmail.send` scope. Create the refresh token using the OAuth web client, then add all `GMAIL_*` variables to the **backend Vercel project**. Keep the OAuth client secret and refresh token out of Git.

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

## Testing

Both workspaces use Node's built-in test runner — no extra test framework required.

```bash
npm run test --workspace=backend
npm run test --workspace=frontend
```

Current coverage includes:

- Backend authorization middleware (`requireAuth`, `authMiddleware`, `optionalAuth`) enforcing `isEmailVerified`
- Email verification flow (CSPRNG token hashing, signup, `403 EMAIL_NOT_VERIFIED` login block, verification, rate-limited resend, Gmail API OAuth)
- Groq AI evaluation client (`callGroqJSON`), strict Zod schema validation, and deterministic local embeddings
- CORS wrapper preflight and normal request handling
- Frontend language store, locale parity (`en`, `es`, `de`, `tr`), Vercel config, and auth/verification UI & router checks

## CI/CD Pipeline

Every push and pull request to `main` runs **Enterprise CI**:

| Job | Purpose |
|-----|---------|
| Secret Scanning (Gitleaks) | Blocks committed credentials and API keys |
| Vulnerability Scan (Trivy) | Scans the filesystem and lockfiles for HIGH/CRITICAL CVEs |
| Dependency Review | Blocks vulnerable or disallowed licenses in pull requests |
| Workflow Hardening (Zizmor) | Audits GitHub Actions workflows for security issues |
| Lint Frontend / Backend | ESLint and a full backend syntax gate |
| Test Frontend / Backend | 52 unit tests across both workspaces (39 backend, 13 frontend) |
| Build Frontend / Backend | Vite production build and Vercel structure validation |
| Security Audit | `npm audit --audit-level=high` across the workspace |

Deployment workflows run on pushes to `main` and on manual dispatch.

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `VERCEL_TOKEN` | Vercel access token used by the CLI |
| `VERCEL_ORG_ID` | Vercel team/org ID |
| `VERCEL_PROJECT_ID_FRONTEND` | Frontend project ID |
| `VERCEL_PROJECT_ID_BACKEND` | Backend project ID |

If deployment credentials are not configured, the deploy workflows emit a warning and skip the Vercel step instead of failing the pipeline.

### Manual Deployment

```bash
# Frontend (from repository root)
npx vercel deploy --prod

# Backend
cd backend
npx vercel deploy --prod
```

Frontend production URL: <https://duobingo-is-a-duolingo-inspired-web-application.vercel.app>  
Backend production URL: <https://duolingo-vue-backend.vercel.app>

## API Overview

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/auth/signup` | Register an unverified user and send a verification email | No |
| `POST` | `/api/auth/login` | Authenticate verified users and return a JWT | No |
| `GET` / `POST` | `/api/auth/verify-email` | Verify an account using the email token | No |
| `POST` | `/api/auth/resend-verification` | Resend a verification email (rate-limited) | No |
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
| `GMAIL_CLIENT_ID` | Backend | Yes | Google OAuth web client ID with Gmail API access |
| `GMAIL_CLIENT_SECRET` | Backend | Yes | Google OAuth client secret |
| `GMAIL_REFRESH_TOKEN` | Backend | Yes | Refresh token authorized for the `gmail.send` scope |
| `GMAIL_SENDER` | Backend | Yes | Workspace mailbox used as the sender |
| `GMAIL_FROM_NAME` | Backend | No | Sender display name (defaults to `Duobingo`) |
| `APP_VERIFY_URL` | Backend | No | Frontend verification URL (defaults to production `/#/verify-email`) |
| `EMAIL_VERIFICATION_TTL_HOURS` | Backend | No | Verification token lifetime in hours (defaults to `24`) |

## Security

- New accounts require email verification before login (`403 EMAIL_NOT_VERIFIED`) and protected API access. Accounts created before the verification cutover are grandfathered and migrated to verified status on database connection.
- Verification tokens are generated with a CSPRNG, stored as SHA-256 hashes, and expire automatically.
- JWT tokens expire after one hour.
- Passwords are hashed with bcrypt (cost factor 10).
- CORS is restricted to the production frontend origin.
- Gitleaks, Trivy, Dependency Review, Zizmor, and `npm audit` run in CI.
- Never commit `.env` files or real credentials.

See [SECURITY.md](SECURITY.md) for the vulnerability disclosure policy.

## Contributing

1. Fork the repository.
2. Create a feature branch: `git checkout -b feature/your-feature`.
3. Keep changes scoped and add tests where behavior changes.
4. Run lint, tests, and the production build locally.
5. Commit using [Conventional Commits](https://www.conventionalcommits.org/).
6. Open a pull request against `main`.

```bash
npm run lint --workspace=frontend
npm run lint --workspace=backend
npm run test --workspace=frontend
npm run test --workspace=backend
npm run build --workspace=frontend
```

## License

This project is licensed under the [MIT License](LICENSE).

## Contact

- GitHub: [ongunakaycom](https://github.com/ongunakaycom)
- Repository: [duobingo-ai-language-app](https://github.com/ongunakaycom/duobingo-ai-language-app) — frontend and backend live together in this monorepo.

---

<sup>Duobingo — Learn new languages, have fun, and progress.</sup>
