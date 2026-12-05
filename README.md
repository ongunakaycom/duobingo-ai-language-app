# Duobingo — AI-Powered Language Learning App

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![npm](https://img.shields.io/badge/npm-%5E11-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/)

Duobingo is a Duolingo-inspired web-based language learning platform. Built with Vue 3 (frontend) and Express/Node.js (backend). Features AI-powered feedback, lesson tracking, and multiple language options.

## Features

- **Multi-language support** (English, German, Turkish, Spanish, and more)
- **AI-powered feedback** (Google Generative AI integration)
- **User authentication** (JWT, bcrypt password hashing)
- **Lesson tracking and progress storage** (MongoDB)
- **Responsive modern UI** (Bootstrap 5 + Vue 3)
- **Serverless backend on Vercel**
- **Monorepo structure** (frontend + backend in one repository)

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | Vue 3, Vite, Pinia, Vue Router, Vue I18n, Bootstrap 5, Axios |
| Backend | Node.js, Express, Mongoose, Serverless-http, Zod, Bcryptjs, JWT |
| Database | MongoDB |
| Deployment | Vercel |
| Package Manager | npm workspaces |

## Repository Structure

```
duobingo-monorepo/
├── README.md
├── package.json          # Root workspaces configuration
├── .gitignore
├── .env.local            # Frontend environment variables (local)
├── frontend/             # Vue 3 + Vite client application
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── public/
│   └── src/
│       ├── main.js
│       ├── router.js
│       ├── store/
│       ├── components/
│       ├── views/
│       ├── locales/
│       ├── assets/
│       ├── axios.js
│       └── index.css
└── backend/              # Express + Vercel serverless application
    ├── package.json
    ├── vercel.json
    ├── api/
    │   ├── _lib/
    │   ├── auth/
    │   ├── ai/
    │   ├── lessons.js
    │   ├── progress.js
    │   ├── protectedRoute.js
    │   └── testConnection.js
    ├── middleware/
    ├── models/
    ├── services/
    └── scripts/
```

## Setup

### Prerequisites

- Node.js **24.x**
- npm **>=11**

### 1. Clone the repository

```bash
git clone https://github.com/ongunakaycom/duobingo-ai-language-app.git
cd duobingo-ai-language-app
```

### 2. Install dependencies

From the root directory to install all workspaces:

```bash
npm install
npm install --workspace=frontend
npm install --workspace=backend
```

### 3. Configure environment variables

#### Frontend (`frontend/.env.local`)

```env
VITE_API_BASE_URL=https://duolingo-vue-backend.vercel.app/api
```

#### Backend (`backend/.env`)

```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
PORT=3000
```

## Running

### Frontend (development)

```bash
npm run dev:frontend
```

Vite starts on `http://localhost:8080`.

### Backend (development)

The backend consists of Vercel serverless functions. For local development, Vercel CLI is recommended:

```bash
cd backend
npx vercel dev
```

### Production

- Frontend: `npm run build:frontend` then deploy the static output to any static host.
- Backend: `vercel.json` is ready for deployment to Vercel.

## API Endpoints (Summary)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | User registration |
| `POST` | `/api/auth/login` | Login |
| `GET` | `/api/lessons` | List lessons |
| `GET` | `/api/progress` | User progress |
| `POST` | `/api/ai/feedback` | AI feedback |

For detailed API documentation, check the `backend/api/` directory.

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_API_BASE_URL` | Base URL the frontend calls the API from | Yes |
| `MONGODB_URI` | MongoDB connection string | Yes |
| `JWT_SECRET` | JWT signing secret | Yes |
| `PORT` | Server port | No |

## Contributing

1. Fork this repository.
2. Create a new branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m 'feat: add new feature'`
4. Push to the branch: `git push origin feature/your-feature-name`
5. Open a Pull Request.

Please use [Conventional Commits](https://www.conventionalcommits.org/) format for commit messages.

## License

This project is licensed under the [MIT License](LICENSE).

## Contact

- GitHub: [ongunakaycom](https://github.com/ongunakaycom)
- Frontend Repo: [duobingo-ai-language-app](https://github.com/ongunakaycom/duobingo-ai-language-app)
- Backend Repo: [duolingo-vue-backend](https://github.com/ongunakaycom/duolingo-vue-backend)

---

<sup>Duobingo — Learn new languages, have fun, and progress.</sup>
