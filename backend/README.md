# 🤖 Duobingo AI — Backend

[![Node.js](https://img.shields.io/badge/Node.js-24.x-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Vercel](https://img.shields.io/badge/Vercel-Serverless-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Google Gemini](https://img.shields.io/badge/Google-Gemini-4285F4?logo=google&logoColor=white)](https://ai.google.dev/)
[![Zod](https://img.shields.io/badge/Zod-Validation-3E67B1)](https://zod.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Serverless backend for an AI-native language learning platform. Combines **Google Gemini** (LLM + Embeddings), **MongoDB Atlas Vector Search** (RAG), **Zod guardrails** (structured outputs), and **Vercel Serverless Functions**.

> **Visibility:** Private. Public architecture showcase: [duobingo-ai](https://github.com/ongunakaycom)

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
   ├─► GET  /api/lessons
   ├─► GET  /api/progress
   ├─► POST /api/progress
   ├─► POST /api/ai/evaluate-answer
   └─► GET  /api/{protectedRoute,testConnection}
            │
            ▼
[ services/ai/ ]
   ├─► gemini.js   → Gemini 3.5 Flash + embedding-001 (768-dim)
   ├─► schemas.js  → Zod structured output guardrails
   └─► vector.js   → MongoDB Vector Search (RAG)
            │
            ▼
[ MongoDB Atlas — Cluster0 / DUOLINGO DB ]
   ├─► users     (bcrypt hashed)
   ├─► lessons   (6 seeded)
   ├─► progress  (per-user, unique index)
   └─► mistakes  (768-dim embeddings, vector index: vector_index)
```

---

## 🛠️ Tech Stack

| Layer       | Technology                       | Engineering Decision                          |
| ----------- | -------------------------------- | --------------------------------------------- |
| Runtime     | Node.js 24                       | Latest LTS, native ESM                        |
| Serverless  | Vercel Functions                 | Zero-config, edge-close, free tier            |
| LLM         | Google Gemini 3.5 Flash          | Free tier, JSON mode, low latency             |
| Embeddings  | Gemini embedding-001             | 768-dim, Gemini-native                        |
| Vector DB   | MongoDB Atlas Vector Search      | Same cluster, no extra service                |
| Database    | MongoDB Atlas (M0)               | Multi-DB isolation (`dbName: 'DUOLINGO'`)     |
| ODM         | Mongoose 8                       | Schema validation, `.lean()` reads            |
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
│   │   ├── login.js              # POST /api/auth/login
│   │   └── signup.js             # POST /api/auth/signup
│   ├── lessons.js                # GET /api/lessons
│   ├── progress.js               # GET/POST /api/progress
│   ├── protectedRoute.js         # GET /api/protectedRoute
│   ├── testConnection.js         # GET /api/testConnection
│   │
│   ├── _lib/                     # Private helpers (not functions)
│   │   ├── database.js           # Idempotent MongoDB connect
│   │   ├── lessonController.js
│   │   ├── lessonRoutes.js
│   │   ├── progressController.js
│   │   └── progressRoutes.js
│   │
│   └── _utils/
│       └── cors.js
│
├── middleware/
│   ├── authMiddleware.js         # Express-style (legacy)
│   └── requireAuth.js            # Serverless adapter
│
├── models/
│   ├── User.js                   # email, bcrypt password
│   ├── Lesson.js                 # title, description, questions[], vocabulary[]
│   └── Progress.js               # completedLessons[], stats
│
├── services/ai/
│   ├── gemini.js                 # LLM + embedding client
│   ├── schemas.js                # Zod guardrails
│   └── vector.js                 # MongoDB Vector Search (RAG)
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
| POST   | `/api/auth/signup`           | ❌         | Register new user (bcrypt, 10 rounds)       |
| POST   | `/api/auth/login`            | ❌         | Login → returns JWT (1h expiry)             |
| GET    | `/api/lessons`               | ❌         | List all lessons (lean projection)          |
| GET    | `/api/lessons?lessonId=X`    | ❌         | Get lesson detail (questions + vocabulary)  |
| GET    | `/api/progress`              | ✅         | Get user progress (auto-creates)            |
| POST   | `/api/progress`              | ✅         | Update progress (`$addToSet` + `$inc`, upsert) |
| POST   | `/api/ai/evaluate-answer`    | ⚠️ Optional | AI grammar evaluation                       |
| GET    | `/api/protectedRoute`        | ✅         | Example protected route                     |
| GET    | `/api/testConnection`        | ❌         | MongoDB health check                        |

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

### 2. Structured Output Mode (Gemini)

```javascript
// services/ai/gemini.js
const model = client().getGenerativeModel({
  model: 'gemini-3.5-flash-lite',
  systemInstruction: system,
  generationConfig: {
    temperature: 0.3,
    responseMimeType: 'application/json',  // LLM forced to JSON
  },
});
```

### 3. RAG — MongoDB Vector Search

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

### 4. Graceful Degradation

If the vector index is unavailable, the endpoint still returns a valid LLM response:

```javascript
try {
  pastMistakes = await findSimilarMistakes(userId, sentence, 5);
} catch (e) {
  console.warn('[RAG] skipped:', e.message);
  pastMistakes = [];  // Endpoint continues
}
```

> Response includes `past_mistakes_used: 0` — clients can distinguish RAG-on vs RAG-off.

### 5. Latency Safeguards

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
# Fill in MONGO_URI, JWT_SECRET_KEY, GEMINI_API_KEY

# Seed 6 lessons into MongoDB Atlas (DUOLINGO.lessons)
node scripts/seed-lessons.js

# Run serverless dev server
npx vercel dev
# → http://localhost:3000
```

### Environment

```env
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/DUOLINGO?retryWrites=true&w=majority
JWT_SECRET_KEY=<48-byte hex>
GEMINI_API_KEY=AIza...
PORT=5000
NODE_ENV=development
```

| Variable         | Purpose                   | Notes                                                                                     |
| ---------------- | ------------------------- | ----------------------------------------------------------------------------------------- |
| `MONGO_URI`      | MongoDB Atlas connection  | Must include `/DUOLINGO`                                                                  |
| `JWT_SECRET_KEY` | JWT signing               | Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `GEMINI_API_KEY` | Google AI                 | https://aistudio.google.com/apikey                                                        |
| `PORT`           | Local dev port            | Vercel ignores in production                                                              |
| `NODE_ENV`       | Environment flag          |                                                                                           |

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

> **Multi-DB isolation:** The Atlas cluster hosts other databases (`admin`, `crypto_db`, `local`). All Mongoose connections pin `dbName: 'DUOLINGO'` so this project cannot accidentally write to other databases.

**Serverless connection pattern:**

```javascript
// services/ai/vector.js + api/_lib/database.js
if (mongoose.connection.readyState === 1) return;  // Reuse existing
await mongoose.connect(process.env.MONGO_URI, { dbName: 'DUOLINGO' });
```

---

## 🔐 Security Highlights

- **JWT (HS256)** — 1h expiry, stateless verification
- **bcrypt (10 rounds)** — password hashing
- **Zod guardrails** — LLM output validation
- **CORS** — configured per endpoint
- **Multi-DB isolation** — `dbName: 'DUOLINGO'` pinned in every connect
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
| `vercel.json`               | Not required | File-based routing (`api/**/*.js`)     |

### Node.js Version

Requires **Node.js 24.x** (set in `package.json` `engines`).

### Removing `vercel.json`

The `vercel.json` file is intentionally not present. Vercel auto-detects `api/**/*.js` as serverless functions. Adding `vercel.json` with `functions`/`routes` caused **"Invalid vercel.json"** errors on the current Vercel CLI.

---

## 🛣️ Roadmap

- [x] JWT auth (signup, login)
- [x] MongoDB Atlas integration (DUOLINGO DB, multi-DB isolation)
- [x] Lessons API + Progress API
- [x] Gemini AI endpoint (structured outputs, Zod guardrails)
- [x] 6-lesson seed script
- [ ] MongoDB Vector Search index (`vector_index` on `mistakes.embedding`)
- [ ] Prompt caching (Redis / Upstash)
- [ ] LLM eval pipeline (DeepEval)
- [ ] Rate limiting (Upstash Ratelimit)
- [ ] Voice tutor (Web Speech API → Gemini streaming)

---

## 👤 Author

**Ongun Akay** — Senior Cloud & AI Engineer

🌐 [ongunakay.com](https://ongunakay.com) · 💼 [LinkedIn](https://linkedin.com) · 🧑‍💻 [GitHub](https://github.com/ongunakaycom) · 📧 [info@ongunakay.com](mailto:info@ongunakay.com)

Specialized in GCP/OCI infrastructure, Terraform IaC, Kubernetes, serverless, container security, and AI/LLM application orchestration.

---

## 📄 License

MIT — see [LICENSE](LICENSE).