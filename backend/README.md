# BridgeX Backend

Production-grade Node.js + Express + MongoDB backend for the BridgeX e-learning platform.

## Setup

1. Install dependencies:
   ```bash
   npm --prefix backend install
   ```
2. Copy the environment template and configure your values:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Set `MONGODB_URI`, `JWT_SECRET`, and (for seeding) `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`.

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | No | `5000` | HTTP server port |
| `MONGODB_URI` | Yes | - | MongoDB connection string |
| `JWT_SECRET` | Yes | - | Secret key (minimum 16 characters) |
| `JWT_EXPIRES_IN` | No | `1d` | JWT expiration duration |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `SEED_ADMIN_EMAIL` | Seed only | - | Email for the initial admin account |
| `SEED_ADMIN_PASSWORD` | Seed only | - | Password for the initial admin account |
| `SERVE_FRONTEND` | No | `false` | Serve built `dist/` SPA from Express when `true` |
| `LOG_LEVEL` | No | `info` | Pino log level (`fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`) |

## Scripts

Run inside `backend/` (or via `npm --prefix backend run <script>`):

| Script | Description |
|---|---|
| `dev` | Start API server with watch reload |
| `start` | Start API server in production mode |
| `seed` | Seed initial admin (`--demo` for sample data, `--force` in production) |
| `lint` | Run ESLint across `src` and `tests` |
| `format` | Check formatting with Prettier |
| `test` | Run Jest + Supertest + `mongodb-memory-server` test suite |

From the repository root, convenience scripts are available: `npm run server`, `npm run server:start`, `npm run server:seed`, `npm run server:test`.

## Seeding

Create the initial admin account:
```bash
npm --prefix backend run seed
```

Create the initial admin account plus sample categories, instructors, students, courses, enrollments, quizzes, certificates, reviews, inquiries, and activity logs:
```bash
npm --prefix backend run seed -- --demo
```

## API Endpoints (`/api`)

### Health & Auth
- `GET /api/health` — Database state and uptime
- `POST /api/auth/register` — Register student or instructor
- `POST /api/auth/login` — Login with email or phone and portal role
- `GET /api/auth/me` — Current authenticated user
- `POST /api/auth/logout` — Stateless logout (`204`)

### Public
- `GET /api/categories` — List all categories
- `GET /api/courses` — List published courses (`q`, `category`, `level`, `price`, `page`, `limit`)
- `POST /api/inquiries` — Submit contact inquiry
- `POST /api/leads` — Submit consultation call lead

### Admin (`/api/admin`, role: `admin`)
- `GET /stats`, `GET /analytics`
- `GET /profile`, `PUT /profile`, `PUT /profile/password`
- `GET /settings`, `PUT /settings`
- `GET /students`, `POST /students`, `GET /instructors`
- `GET /users/:id`, `PATCH /users/:id/status`, `PATCH /instructors/:id/access`
- `GET /courses`, `PUT /courses/:id`, `DELETE /courses/:id`
- `POST /courses/:id/approve`, `POST /courses/:id/reject`, `POST /courses/:id/publish`, `POST /courses/:id/unpublish`
- `GET /categories`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`
- `GET /enrollments`, `GET /quizzes`, `GET /quizzes/:id/attempts`
- `GET /certificates`, `GET /certificates/:certId/verify`, `PATCH /certificates/:certId/status`
- `GET /reviews`, `GET /reviews/:id/audit`, `PATCH /reviews/:id/moderate`
- `GET /inquiries`, `PATCH /inquiries/:id`
- `GET /logs`

### Instructor (`/api/instructor`, role: `instructor`)
- `GET /courses`, `POST /courses`, `DELETE /courses/:id`
- `GET /students`, `GET /reviews`, `GET /quizzes`, `POST /quizzes`, `GET /analytics`
- `GET /profile`, `PUT /profile`, `GET /settings`, `PUT /settings`

### Student (`/api/student`, role: `student`)
- `GET /overview`
- `GET /courses/mine`, `GET /courses/catalog`, `POST /courses/:id/enroll`, `PATCH /courses/:id/progress`
- `GET /quizzes`, `POST /quizzes/:id/attempt`
- `GET /certificates`
- `GET /profile`, `PUT /profile`, `GET /settings`, `PUT /settings`
