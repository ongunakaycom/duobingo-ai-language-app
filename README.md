# Duobingo — AI Destekli Dil Öğrenme Uygulaması

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Vue.js](https://img.shields.io/badge/Vue.js-3.5-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Express](https://img.shields.io/badge/Express-4.21-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-4EA94B?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)](https://vercel.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![npm](https://img.shields.io/badge/npm-%5E11-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/)

Duobingo, Duolingo'dan esinlenmiş bir web tabanlı dil öğrenme platformudur. Vue 3 (frontend) ve Express/Node.js (backend) ile geliştirilmiştir. Yapay zeka destekli geri bildirim, ders takibi ve birden fazla dil seçeneği sunar.

## Özellikler

- **Çoklu dil desteği** (İngilizce, Almanca, Türkçe, İspanyolca vb.)
- **Yapay zeka destekli geri bildirim** (Google Generative AI entegrasyonu)
- **Kullanıcı kimlik doğrulama** (JWT, bcrypt şifreleme)
- **Ders takibi ve ilerleme kaydı** (MongoDB)
- **Responsive ve modern arayüz** (Bootstrap 5 + Vue 3)
- **Vercel üzerinde sunucusuz (serverless) backend**
- **Monorepo yapısı** (frontend + backend tek repoda)

## Teknoloji Stack'i

| Katman | Teknoloji |
|--------|-----------|
| Frontend | Vue 3, Vite, Pinia, Vue Router, Vue I18n, Bootstrap 5, Axios |
| Backend | Node.js, Express, Mongoose, Serverless-http, Zod, Bcryptjs, JWT |
| Veritabanı | MongoDB |
| Dağıtım | Vercel |
| Paket Yöneticisi | npm workspaces |

## Klasör Yapısı

```
duobingo-monorepo/
├── README.md
├── package.json          # Kök workspaces yapılandırması
├── .gitignore
├── .env.local            # Frontend ortam değişkenleri (yerel)
├── frontend/             # Vue 3 + Vite müşteri uygulaması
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
└── backend/              # Express + Vercel sunucu uygulaması
    ├── package.json
    ├── vercel.json
    ├── api/
    │   ├── auth/
    │   ├── lessons.js
    │   ├── progress.js
    │   ├── ai/
    │   └── ...
    ├── middleware/
    ├── models/
    ├── services/
    └── scripts/
```

## Kurulum

### Önkoşullar

- Node.js **24.x**
- npm **>=11**

### 1. Repoyu klonlayın

```bash
git clone https://github.com/ongunakaycom/duobingo-ai-language-app.git
cd duobingo-ai-language-app
```

### 2. Bağımlılıkları yükleyin

Kök dizinden tüm workspace'ları kurmak için:

```bash
npm install
npm install --workspace=frontend
npm install --workspace=backend
```

### 3. Ortam değişkenlerini yapılandırın

#### Frontend (`frontend/.env.local`)

```env
VITE_API_BASE_URL=https://duolingo-vue-backend.vercel.app/api
```

#### Backend (`backend/.env`)

```env
MONGODB_URI=sizin_mongodb_connection_string
JWT_SECRET=sizin_gizli_anahtar
PORT=3000
```

## Çalıştırma

### Frontend (geliştirme modu)

```bash
npm run dev:frontend
```

Vite sunucusu `http://localhost:8080` adresinde başlatılır.

### Backend (geliştirme modu)

Backend, Vercel serverless fonksiyonlarından oluştuğu için yerel geliştirme için Vercel CLI önerilir:

```bash
cd backend
npx vercel dev
```

### Canlı ortamda

- Frontend: `npm run build:frontend` ile derlenip statik host'a yüklenebilir.
- Backend: `vercel.json` ile Vercel'e dağıtılmaya hazırdır.

## API Endpoints (Özet)

| Yöntem | Yol | Açıklama |
|--------|-----|----------|
| `POST` | `/api/auth/register` | Kullanıcı kaydı |
| `POST` | `/api/auth/login` | Giriş yapma |
| `GET` | `/api/lessons` | Dersleri listele |
| `GET` | `/api/progress` | Kullanıcı ilerlemesi |
| `POST` | `/api/ai/feedback` | AI geri bildirimi |

Detaylı API dökümantasyonu için `backend/api/` klasörüne bakabilirsiniz.

## Çevre Değişkenleri

| Değişken | Açıklama | Gerekli |
|----------|----------|---------|
| `VITE_API_BASE_URL` | Frontend'in çağrı yapacağı API base URL | Evet |
| `MONGODB_URI` | MongoDB bağlantı dizesi | Evet |
| `JWT_SECRET` | JWT imzalama anahtarı | Evet |
| `PORT` | Sunucu portu | Hayır |

## Katkıda Bulunma

1. Bu repoyu fork edin.
2. Yeni bir dal oluşturun: `git checkout -b feature/ozellik-adiniz`
3. Değişikliklerinizi commit edin: `git commit -m 'feat: yeni özellik eklendi'`
4. Dalınızı push edin: `git push origin feature/ozellik-adiniz`
5. Bir Pull Request açın.

Lütfen commit mesajlarında [Conventional Commits](https://www.conventionalcommits.org/) formatını kullanın.

## Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.

## İletişim

- GitHub: [ongunakaycom](https://github.com/ongunakaycom)
- Frontend Repo: [duobingo-ai-language-app](https://github.com/ongunakaycom/duobingo-ai-language-app)
- Backend Repo: [duolingo-vue-backend](https://github.com/ongunakaycom/duolingo-vue-backend)

---

<sup>Duobingo — Yeni diller öğrenin, eğlenin, ilerleyin.</sup>
