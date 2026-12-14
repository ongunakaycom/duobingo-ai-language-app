# 🤖 Duobingo AI — Backend

[![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Groq](https://img.shields.io/badge/Groq-LLM-F55036?logo=groq&logoColor=white)](https://groq.com/)
[![Zod](https://img.shields.io/badge/Zod-Validation-3E67B1)](https://zod.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Serverless backend for an AI-native language learning platform. Combines **Groq** (LLM), **local deterministic embeddings** (no external embedding API), **MongoDB Atlas Vector Search** (RAG), **Zod guardrails** (structured outputs), and **Vercel Serverless Functions**.

> **Source:** Part of the [duobingo-ai-language-app](https://github.com/ongunakaycom/duobingo-ai-language-app) monorepo; deployed from `backend/`.

---

## 🔗 Live

| Component     | URL                                                                                     |
| ------------- | --------------------------------------------------------------------------------------- |
| Production API | https://duolingo-vue-backend.vercel.app                                                |
| Frontend      | https://duobingo-is-a-duolingo-inspired-web-application.vercel.app                      |
| AI Endpoint   | `POST /api/ai/evaluate-answer`                                                          |

---

## 🏛️ Architecture

```
[ Vue 3 Client / Postman ]
            │
            │ JWT Bearer (HS256, 1h expiry)
            ▼
[ Vercel Serverless Functions — 7 functions ]
   ├─► POST /api/auth/signup
   ├─► POST /api/auth/login
   ├─► GET/POST /api/auth/verify-email
   ├─► POST /api/auth/resend-verification
   ├─► GET  /api/lessons
   ├─► GET/POST /api/progress
   └─► POST /api/ai/evaluate-answer
            │
            ▼
[ services/ai/ ]
   ├─► groq.js       → Groq chat completions (JSON mode)
   ├─► embeddings.js → local deterministic 768-dim hashing (no Gemini)
   ├─► schemas.js    → Zod structured output guardrails
   └─► vector.js     → MongoDB Vector Search (RAG)
            │
            ▼
[ MongoDB Atlas — Cluster0 / duobingo DB ]
   ├─► users     (bcrypt hashed)
   ├─► lessons   (6 seeded)
   ├─► progress  (per-user, unique index)
   └─► mistakes  (768-dim embeddings, vector index: vector_index)
```

---

## 🛠️ Tech Stack

| Layer       | Technology                       | Engineering Decision                          |
| ----------- | -------------------------------- | --------------------------------------------- |
| Runtime     | Node.js 24                       | Latest LTS, CommonJS handlers                 |
| Serverless  | Vercel Functions                 | Zero-config, edge-close, free tier            |
| LLM         | Groq `llama-3.3-70b-versatile`   | JSON mode, low latency, free tier             |
| Embeddings  | Local feature hashing            | 768-dim, no external API or API key           |
| Vector DB   | MongoDB Atlas Vector Search      | Same cluster, no extra service                |
| Database    | MongoDB Atlas (M0)               | Isolated `duobingo` database from `MONGO_URI` |
| ODM         | Mongoose 9                       | Schema validation, `.lean()` reads            |
| Auth        | JWT + bcrypt                     | Stateless, 1h expiry, 10-round hashing        |
| Validation  | Zod                              | LLM output guardrails                         |
| Deploy      | Vercel (GitHub integration)      | Push → deploy in ~30s                         |

---

## 🗂️ Repository Structure

```
.
├── api/                          # Vercel Serverless Functions (7)
│   ├── ai/
│   │   └── evaluate-answer.js    # POST /api/ai/evaluate-answer
│   ├── auth/
│   │   ├── login.js              # POST /api/auth/login (Google-only guard for password-less accounts)
│   │   ├── signup.js             # POST /api/auth/signup (corporate email policy + admin notification)
│   │   ├── google.js             # POST /api/auth/google (Google ID token verify + account merge)
│   │   ├── link-password.js      # POST /api/auth/link-password (protected; link password to Google-only account)
│   │   ├── verify-email.js       # GET/POST /api/auth/verify-email
│   │   ├── resend-verification.js# POST /api/auth/resend-verification
│   │   └── _errors.js            # Shared auth error helpers
│   ├── lessons.js                # GET /api/lessons
│   ├── progress.js               # GET/POST /api/progress
│   │
│   ├── _lib/                     # Private helpers (not functions)
│   │   └── database.js           # Idempotent MongoDB connect
│   │
│   └── _utils/
│       └── cors.js
│
├── middleware/
│   ├── authMiddleware.js         # Express-style (legacy)
│   └── requireAuth.js            # Serverless adapter
│
├── models/
│   ├── User.js                   # email, optional password, googleSub, authProvider (local/google/hybrid)
│   ├── Lesson.js                 # title, description, questions[], vocabulary[]
│   └── Progress.js               # completedLessons[], stats
│
├── services/
│   ├── ai/
│   │   ├── groq.js               # Groq LLM client (JSON mode)
│   │   ├── embeddings.js         # Local deterministic embeddings
│   │   ├── schemas.js            # Zod guardrails
│   │   └── vector.js             # MongoDB Vector Search (RAG)
│   ├── auth/
│   │   ├── googleAuth.js         # verifyIdToken + findOrCreateGoogleUser (merge cases A/B/C)
│   │   ├── emailPolicy.js        # disposable / free webmail blocklist, corporate enforcement
│   │   ├── login.js              # authenticateUser (password==null → USE_GOOGLE_SIGNIN)
│   │   ├── registration.js       # registerUser (email policy + admin notification)
│   │   └── userLookup.js         # findUserById, isVerifiedUser
│   ├── email/
│   │   └── mailer.js             # Gmail API mailer + sendNewUserAdminNotification
│   └── middleware/
│       └── requireAuth.js
│
├── scripts/
│   └── seed-lessons.js           # Seed 6 lessons
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 🚀 API Endpoints

| Method | Endpoint                     | Auth       | Description                                 |
| ------ | ---------------------------- | ---------- | ------------------------------------------- |
| POST   | `/api/auth/signup`           | ❌         | Register an unverified user + send verification email |
| POST   | `/api/auth/login`            | ❌         | Login → returns JWT (1h expiry)             |
| GET/POST | `/api/auth/verify-email`   | ❌         | Verify an account with the emailed token    |
| POST   | `/api/auth/resend-verification` | ❌      | Resend a verification email (60s cooldown)  |
| POST   | `/api/auth/google`              | ❌      | Verify Google ID token → sign in / sign up + merge |
| POST   | `/api/auth/link-password`       | ✅      | Link a password to a Google-only account    |
| GET    | `/api/lessons`               | ❌         | List all lessons (lean projection)          |
| GET    | `/api/lessons?lessonId=X`    | ❌         | Get lesson detail (questions + vocabulary)  |
| GET    | `/api/progress`              | ✅         | Get user progress (auto-creates)            |
| POST   | `/api/progress`              | ✅         | Update progress (`$addToSet` + `$inc`, upsert) |
| POST   | `/api/ai/evaluate-answer`    | ⚠️ Optional | AI grammar evaluation                       |

> Vercel exposes every non-underscore file under `api/` as a function. Debug/demo
> handlers were removed so only the production routes above are reachable.
> Shared code lives in `api/_lib/`, `api/_utils/`, and `api/auth/_errors.js`.

### Example Requests

**Login:**

```bash
curl -X POST https://duolingo-vue-backend.vercel.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"secret123"}'
```

**AI Evaluation:**

```bash
curl -X POST https://duolingo-vue-backend.vercel.app/api/ai/evaluate-answer \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JWT>" \
  -d '{"sentence":"I goes to school every day","targetRule":"present simple"}'
```

---

## 🧠 AI Pipeline

### 1. Structured Output Guardrails (Zod)

LLM responses are validated against a Zod schema to eliminate hallucinations and malformed payloads.

```javascript
// services/ai/schemas.js
const EvaluationSchema = z.object({
  is_correct: z.boolean(),
  grammar_errors: z.array(
    z.object({
      rule: z.string(),
      explanation: z.string(),
    })
  ).max(10),
  corrected: z.string(),
  cefr_level_estimate: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  encouragement: z.string().max(300),
});
```

> Validation function throws on failure → endpoint returns `500` with details.

### 2. Structured Output Mode (Groq)

```javascript
// services/ai/groq.js
const raw = await callGroqJSON({
  system,
  user: userPrompt,
  temperature: 0.3,
  // response_format: { type: 'json_object' } is set internally
});
```

### 3. Local Embeddings — no Gemini, no embedding API

`services/ai/embeddings.js` does **not** depend on `GEMINI_API_KEY`, the Google
SDK, or any network call. Mistake text is embedded locally with a deterministic
feature-hashing scheme (SHA-256 over unigrams + bigrams) into an
L2-normalized vector, 768 dimensions by default:

```javascript
const { embedTextSync } = require('./embeddings');
const vector = embedTextSync('I goed to school'); // number[768], same input → same vector
```

- Dimensions are configurable with `EMBEDDING_DIMENSIONS` and must match the
  Atlas `vector_index` definition.
- Removing `GEMINI_API_KEY` has **no effect** on vector memory or AI evaluation.
- The implementation is dependency-free, privacy-preserving, and stable across
  requests; it is not a semantic embedding model, but it preserves lexical
  similarity for the mistake-memory use case.

### 4. RAG — MongoDB Vector Search

User mistakes are embedded (768-dim) and stored. Similar past mistakes are retrieved and injected into the LLM prompt for personalized feedback.

```javascript
// services/ai/vector.js
async function logMistake(userId, mistake) {
  const embedding = await embedText(mistake.text);
  await Mistake.create({ userId, rule: mistake.rule, text: mistake.text, embedding });
}

async function findSimilarMistakes(userId, queryText, limit = 5) {
  const queryEmbedding = await embedText(queryText);
  return await Mistake.aggregate([
    {
      $vectorSearch: {
        index: 'vector_index',
        path: 'embedding',
        queryVector: queryEmbedding,
        numCandidates: 50,
        limit,
        filter: { userId },
      },
    },
    { $project: { _id: 0, rule: 1, text: 1, score: { $meta: 'vectorSearchScore' } } },
  ]);
}
```

### 5. Graceful Degradation

If the vector index is unavailable, the endpoint still returns a valid LLM response:

```javascript
try {
  pastMistakes = await findSimilarMistakes(userId, sentence, 5);
} catch (e) {
  console.warn('[RAG] skipped:', e.message);
  pastMistakes = [];  // Endpoint continues
}
```

`findSimilarMistakes()` and `logMistake()` also catch their own failures
internally: a missing `MONGO_URI`, an unavailable Atlas cluster, or a missing
`vector_index` only emits a `[vector] ... failed` warning and returns `[]` /
resolves without writing. The evaluation request never crashes because of vector
memory, and `GEMINI_API_KEY` is never read.

> Response includes `past_mistakes_used: 0` — clients can distinguish RAG-on vs RAG-off.

### 6. Latency Safeguards

Vercel Hobby plan caps serverless duration at **10s**. AI endpoint uses:

- `Promise.race` with LLM timeout (8s)
- `Promise.race` with RAG timeout (2s)
- `setImmediate` for `logMistake` (fire-and-forget)
- Skip RAG for anonymous users

**Result:** ~3–5s typical latency, well under limit.

---

## 📊 Performance

| Metric                | Value                                |
| --------------------- | ------------------------------------ |
| AI endpoint latency   | ~3–5s                                |
| Lessons endpoint      | ~1s                                  |
| Login                 | ~500ms                               |
| Serverless functions  | 7 (Hobby limit: 12)                  |
| Cold start            | ~1–2s                                |
| MongoDB queries       | Optimized with `.lean()` + indexes   |
| Build time            | ~14s                                 |

---

## 📦 Local Development

```bash
git clone https://github.com/ongunakaycom/duobingo-ai-language-app
cd duobingo-ai-language-app
npm install

# Work inside the backend workspace
cd backend

# Configure environment
cp .env.example .env
# Fill in MONGO_URI, JWT_SECRET_KEY, GROQ_API_KEY, and the GMAIL_* OAuth values

# Seed 6 lessons into MongoDB Atlas (duobingo.lessons)
node scripts/seed-lessons.js

# Run serverless dev server
npx vercel dev
# → http://localhost:3000
```

### Environment

```env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/duobingo?retryWrites=true&w=majority
JWT_SECRET_KEY=<48-byte hex>
GROQ_API_KEY=gsk_...
GROQ_MODEL=llama-3.3-70b-versatile
GOOGLE_CLIENT_ID=<google oauth web client id>
ADMIN_NOTIFY_EMAIL=info@ongunakay.com
GMAIL_CLIENT_ID=<oauth web client id>
GMAIL_CLIENT_SECRET=<oauth web client secret>
GMAIL_REFRESH_TOKEN=<refresh token with gmail.send scope>
GMAIL_SENDER=info@ongunakay.com
GMAIL_FROM_NAME=Duobingo
APP_VERIFY_URL=https://duobingo-is-a-duolingo-inspired-web-application.vercel.app/#/verify-email
EMAIL_VERIFICATION_TTL_HOURS=24
ALLOWED_ORIGIN=
PORT=5000
NODE_ENV=development
```

| Variable         | Purpose                   | Notes                                                                                     |
| ---------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| `MONGO_URI`      | MongoDB Atlas connection  | Must include `/duobingo`                                                                  |
| `JWT_SECRET_KEY` | JWT signing               | Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `GROQ_API_KEY`   | Groq LLM                  | https://console.groq.com/keys                                                             |
| `GROQ_MODEL`     | Groq model ID             | Defaults to `llama-3.3-70b-versatile`                                                     |
| `GMAIL_*`        | Gmail API OAuth + sender  | Required for signup verification email delivery                                           |
| `APP_VERIFY_URL` | Frontend verification URL | Defaults to the production `/#/verify-email` route (never `localhost`)                    |
| `ALLOWED_ORIGIN` | Extra CORS origins        | Optional, comma-separated; production frontend is always allowed                          |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID  | Audience used to verify Google ID tokens in `/api/auth/google`                            |
| `ADMIN_NOTIFY_EMAIL` | Admin notification email | Defaults to `info@ongunakay.com`; receives best-effort new-user signup notifications      |
| `EMBEDDING_DIMENSIONS` | Vector dimensions   | Optional; defaults to `768`, must match `vector_index`                                    |
| `PORT`           | Local dev port            | Vercel ignores in production                                                              |
| `NODE_ENV`       | Environment flag          |                                                                                           |

> There is no `GEMINI_API_KEY` and no SMTP/nodemailer configuration. LLM calls
> use Groq and email uses the Gmail API.

> **Production:** Vercel → Settings → Environment Variables → **Save as Secret**.

---

## 🗄️ Database

**MongoDB Atlas — Cluster0**

| Collection | Schema Highlights                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------- |
| `users`    | `{ email (unique), password (bcrypt, 10 rounds), username?, createdAt }`                                |
| `lessons`  | `{ title, description, order (indexed), level, xpReward, gemReward, vocabulary[], questions[] }`        |
| `progress` | `{ userId (unique), completedLessons[], totalXP, streakDays, accuracy, wordsLearned, lastAccessed }`    |
| `mistakes` | `{ userId (indexed), rule, text, embedding[768], createdAt }` — Vector index: `vector_index`            |

> **Multi-DB isolation:** The dedicated Atlas project hosts only this application. Mongoose uses the database name embedded in `MONGO_URI` (`/duobingo`); no code path hardcodes a database name, so the app can never fall back to a shared `DUOLINGO` database.

**Serverless connection pattern:**

```javascript
// services/ai/vector.js + api/_lib/database.js
if (mongoose.connection.readyState === 1) return;  // Reuse existing
await mongoose.connect(process.env.MONGO_URI);     // database comes from /duobingo
```

---

## 🔐 Security Highlights

- **JWT (HS256)** — 1h expiry, stateless verification
- **bcrypt (10 rounds)** — password hashing
- **Zod guardrails** — LLM output validation
- **CORS** — explicit allowlist: the production frontend origin, optional `ALLOWED_ORIGIN` overrides, and `localhost` only outside production; `Vary: Origin` is always set
- **Multi-DB isolation** — the `duobingo` database comes from `MONGO_URI`, never hardcoded
- **Secret rotation** — Vercel's "Save as Secret" (encrypted at rest)
- **Idempotent serverless connection** — prevents pool exhaustion across cold starts
- **Function limit optimization** — private helpers moved to `_lib/` and `_utils/` (Vercel treats `_`-prefixed paths as non-routable)

---

## 🚨 Deployment Notes

### Vercel Hobby Plan Constraints

| Constraint                  | Value | How We Handle It                              |
| --------------------------- | ----- | --------------------------------------------- |
| Max functions per deployment | 12    | 7 functions in use                            |
| Max function duration       | 10s   | AI endpoint optimized to ~3–5s                |
| `vercel.json`               | `{}` (empty) | File-based routing (`api/**/*.js`)     |

### Node.js Version

Requires **Node.js 24.x** (set in `package.json` `engines`).

### `vercel.json` stays empty

`backend/vercel.json` contains only `{}`. Vercel auto-detects `api/**/*.js` as serverless functions. Non-empty `functions`/`routes` blocks caused **"Invalid vercel.json"** errors on the current Vercel CLI, and static CORS headers here would override the per-handler allowlist. All CORS headers come from `api/_utils/cors.js`.

---

## 🛣️ Roadmap

- [x] JWT auth (signup, login)
- [x] MongoDB Atlas integration (isolated `duobingo` project/database, multi-DB isolation)
- [x] Lessons API + Progress API
- [x] Groq AI endpoint (structured outputs, Zod guardrails)
- [x] 6-lesson seed script
- [x] MongoDB Atlas Vector Search index (`vector_index` on `mistakes.embedding`, 768-dim local SHA-256 embeddings)
- [ ] Prompt caching (Redis / Upstash)
- [ ] LLM eval pipeline (DeepEval)
- [ ] Rate limiting (Upstash Ratelimit)
- [ ] Voice tutor (Web Speech API → Groq streaming)

---

## 👤 Author

**Ongun Akay** — Senior Cloud & AI Engineer

🌐 [ongunakay.com](https://ongunakay.com) · 💼 [LinkedIn](https://linkedin.com/in/ongunakay) · 🧑‍💻 [GitHub](https://github.com/ongunakaycom) · 📧 [info@ongunakay.com](mailto:info@ongunakay.com)

Specialized in GCP/OCI infrastructure, Terraform IaC, Kubernetes, serverless, container security, and AI/LLM application orchestration.

---

## 📄 License

MIT — see [LICENSE](LICENSE).