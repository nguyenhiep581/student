# Student Management System

A full-stack **Student Management System** with role-based access control (Admin / Teacher / Student), covering departments, students, teachers, courses, enrollments, and grades — plus a dashboard with charts, CSV import/export, audit logging, soft delete, and more.

Built with **React 19 + TypeScript + Vite** on the frontend and **Node.js + Express + TypeScript + Drizzle ORM** on the backend, backed by **TursoDB / libSQL (SQLite-compatible)**.

---

## ✨ Features

- **Authentication & RBAC** — JWT access + refresh tokens (rotation), bcrypt hashing, `ADMIN`/`TEACHER`/`STUDENT` roles, protected routes & API authorization.
- **Dashboard** — totals, students-by-department bar, enrollment-trend line, GPA-distribution pie, recent-activity timeline (Recharts).
- **Students** — CRUD, server-side search/filter/sort/pagination, CSV import & export, bulk delete, soft delete + restore, student profile with enrollments & grades.
- **Teachers / Courses / Departments** — full CRUD; assign teachers to courses; view enrolled students.
- **Enrollments** — enroll, drop, transfer course, view student courses.
- **Grades** — teacher entry with **automatic** average / letter grade / GPA computation (shared logic between client & server).
- **Security** — Helmet, CORS allowlist, rate limiting (general + auth), JWT expiry, parameterized queries (SQL-injection safe), Zod input validation.
- **UX** — light/dark theme (system-aware), responsive (desktop/tablet/mobile), shadcn/ui components, toasts, skeletons, breadcrumbs, keyboard shortcuts.
- **Bonus** — audit log, soft delete, avatar upload, bulk import/export, dark mode, Swagger/OpenAPI docs at `/api/docs`.

---

## 🧱 Tech Stack

| Layer      | Technology                                                              |
| ---------- | ----------------------------------------------------------------------- |
| Frontend   | React 19, TypeScript, Vite, React Router, TanStack Query, React Hook Form, Zod, TailwindCSS, shadcn/ui, Recharts, Axios |
| Backend    | Node.js, Express, TypeScript, Drizzle ORM, JWT, bcrypt, Helmet, Morgan, Multer, swagger-jsdoc |
| Database   | TursoDB / libSQL (SQLite-compatible)                                    |
| Testing    | Vitest, React Testing Library, Supertest                               |
| Tooling    | pnpm workspaces, ESLint, Prettier                                       |

---

## 📁 Folder Structure

```
student-management/
├── docker/                     # Dockerfiles + docker-compose
│   ├── backend.Dockerfile
│   ├── frontend.Dockerfile
│   └── docker-compose.yml
├── shared/                     # Zod schemas + types reused by FE & BE
│   └── src/
│       ├── enums.ts
│       ├── constants.ts
│       ├── schemas.ts
│       ├── api.ts              # response envelopes, auth types
│       ├── grades.ts           # shared grade/GPA computation
│       └── index.ts
├── backend/
│   ├── drizzle/                # generated migrations
│   ├── src/
│   │   ├── config/             # env, logger, swagger
│   │   ├── database/           # schema, client, migrate runner
│   │   ├── middleware/         # auth, RBAC, validation, upload, error handler
│   │   ├── routes/             # route definitions (controller layer)
│   │   ├── controllers/        # request handlers
│   │   ├── services/           # business logic
│   │   ├── repositories/       # Drizzle data access
│   │   ├── utils/              # ApiError, apiResponse, query, password, etc.
│   │   ├── types/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                  # vitest + supertest
│   └── seed/                   # seed script
└── frontend/
    └── src/
        ├── api/                # typed API clients
        ├── components/         # reusable + shadcn/ui primitives
        ├── hooks/              # useAuth, useDebounce, useKeyboardShortcuts
        ├── layouts/            # app shell (sidebar + navbar)
        ├── lib/                # axios client, query client, utils
        ├── pages/              # route pages
        ├── styles/
        ├── types/
        └── App.tsx
```

---

## ✅ Prerequisites

- **Node.js** ≥ 20
- **pnpm** ≥ 9 (enable via `corepack enable`)
- (Optional) **Docker** for containerized runs

---

## 🚀 Getting Started (Local)

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env   # defaults work for local dev

# 3. Run database migrations (creates data/app.sqlite by default)
pnpm db:migrate

# 4. Seed demo data (creates admin + departments, teachers, courses, students)
pnpm seed

# 5. Start both frontend and backend in dev mode
pnpm dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:4000/api
- Swagger docs: http://localhost:4000/api/docs
- Health: http://localhost:4000/api/health

### Default Credentials (from seed)

| Role    | Email                 | Password     |
| ------- | --------------------- | ------------ |
| Admin   | admin@example.com     | `Admin@123`  |
| Teacher | teacher@example.com   | `Teacher@123`|
| Student | student@example.com   | `Student@123`|

---

## 🔧 Environment Variables

### Backend (`backend/.env`)

| Variable               | Default                     | Description                                  |
| ---------------------- | --------------------------- | -------------------------------------------- |
| `PORT`                 | `4000`                      | Backend port                                 |
| `CLIENT_URL`           | `http://localhost:5173`     | Allowed CORS origin                          |
| `JWT_SECRET`           | — *(required, ≥16 chars)*   | Access token signing secret                  |
| `JWT_REFRESH_SECRET`   | — *(required, ≥16 chars)*   | Refresh token signing secret                 |
| `JWT_EXPIRES_IN`       | `15m`                       | Access token lifetime                        |
| `JWT_REFRESH_EXPIRES_IN` | `7d`                      | Refresh token lifetime                       |
| `TURSO_DATABASE_URL`   | `file:./data/app.sqlite`    | libSQL/Turso URL (local file or `libsql://`) |
| `TURSO_AUTH_TOKEN`     | —                           | Required only for remote Turso               |
| `DATA_DIR`             | `./data`                    | SQLite file directory (local mode)           |
| `UPLOAD_DIR`           | `./uploads`                 | Avatar/file upload directory                 |

> **TursoDB**: To use a real Turso database, set `TURSO_DATABASE_URL=libsql://<your-db>.turso.io` and `TURSO_AUTH_TOKEN=<token>`. The Drizzle schema and migrations are identical.

### Frontend (`frontend/.env`)

| Variable       | Default | Description                                |
| -------------- | ------- | ------------------------------------------ |
| `VITE_API_URL` | `/api`  | API base URL (proxied to backend in dev)   |

---

## 🗄️ Database Migrations & Seed

```bash
pnpm db:generate    # generate a new migration from schema changes
pnpm db:migrate     # apply pending migrations
pnpm db:push        # push schema directly (dev convenience)
pnpm db:studio      # open Drizzle Studio
pnpm seed           # seed admin + demo data (idempotent)
```

The schema covers 8 tables: `users`, `departments`, `students`, `teachers`, `courses`, `enrollments`, `grades`, `audit_logs` — with soft-delete (`deleted_at`) and timestamp columns where relevant.

---

## 🐳 Run with Docker

```bash
cd docker
docker compose up --build
```

- Frontend: http://localhost:8080
- Backend: http://localhost:4000

On first start the backend auto-runs migrations. Run the seed once against the containerized backend:

```bash
docker compose exec backend node dist/seed/index.js
```

> Set `JWT_SECRET` / `JWT_REFRESH_SECRET` (≥16 chars) via env or `.env` next to `docker-compose.yml` for production.

---

## 📡 API Overview

All endpoints are prefixed with `/api`. Protected routes require `Authorization: Bearer <accessToken>`.

| Method | Endpoint                       | Description                  | Auth        |
| ------ | ------------------------------ | ---------------------------- | ----------- |
| POST   | `/auth/login`                  | Login → access + refresh     | Public      |
| POST   | `/auth/register`               | Register a new user          | Public      |
| POST   | `/auth/refresh`                | Rotate access + refresh      | Public      |
| POST   | `/auth/logout`                 | Invalidate refresh token     | Auth        |
| GET    | `/auth/me`                     | Current user                 | Auth        |
| GET    | `/dashboard/stats`             | Dashboard totals             | Auth        |
| GET    | `/dashboard/charts`            | Chart data                   | Auth        |
| GET    | `/dashboard/activities`        | Recent activity              | Auth        |
| GET    | `/students`                    | List (search/filter/sort/page) | Auth      |
| POST   | `/students`                    | Create                       | Admin/Teacher |
| GET    | `/students/:id`                | Detail                       | Auth        |
| PUT    | `/students/:id`                | Update                       | Admin/Teacher |
| DELETE | `/students/:id`                | Soft delete                  | Admin       |
| POST   | `/students/:id/restore`        | Restore soft-deleted         | Admin       |
| GET    | `/students/export`             | CSV export                   | Auth        |
| POST   | `/students/import`             | CSV import                   | Admin       |
| POST   | `/students/bulk-delete`        | Bulk soft delete             | Admin       |
| GET/POST/PUT/DELETE | `/teachers`          | Teacher CRUD                 | Admin (write) |
| GET/POST/PUT/DELETE | `/courses`           | Course CRUD + assign teacher | Admin (write) |
| GET    | `/courses/:id/students`        | Enrolled students            | Auth        |
| GET/POST/PUT/DELETE | `/departments`       | Department CRUD              | Admin (write) |
| GET/POST/PUT/DELETE | `/enrollments`       | Enrollment CRUD/drop/transfer | Admin/Teacher |
| GET/POST/PUT/DELETE | `/grades`            | Grade CRUD (auto-computed)   | Admin/Teacher |
| GET/PUT | `/users/me` `/users/me/password` `/users/me/avatar` | Profile management | Auth |

### Response Envelope

```jsonc
// Success
{ "success": true, "message": "OK", "data": {}, "pagination": { "page": 1, "limit": 10, "totalItems": 100, "totalPages": 10, "hasNextPage": true, "hasPrevPage": false } }

// Error
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Invalid email address" }] }
```

**Query parameters** for list endpoints: `page`, `limit`, `search`, `sort` (e.g. `-createdAt` for desc), `filter` (e.g. `status:ACTIVE;departmentId:3`).

Full interactive docs: **`/api/docs`** (Swagger UI).

---

## 🧪 Testing

```bash
pnpm test                            # backend (vitest + supertest): 74 tests
pnpm --filter frontend test          # frontend (vitest + RTL): 42 tests
pnpm --filter frontend typecheck     # frontend type checking
```

### Backend coverage (74 tests, 8 files)
- **auth** — register, login, logout, refresh, duplicate rejection, payload validation, RBAC.
- **departments** — CRUD, duplicate-name rejection, soft delete, 404, admin-only writes.
- **teachers** — CRUD, duplicate code/email rejection, bad-FK, search, soft delete, RBAC.
- **students** — CRUD, duplicate code/email, invalid payload, list+pagination, search, soft delete + restore, CSV export.
- **courses** — CRUD, duplicate code, assign/unassign teacher, enrolled-students list, soft delete, RBAC.
- **enrollments** — enroll, duplicate-term rejection, drop, transfer (incl. conflict), status update, soft delete.
- **grades (integration)** — auto-computed average/letter, duplicate rejection, update recompute, **student GPA recompute** on create + delete, RBAC.
- **grades (unit)** — weighted average, letter thresholds, credit-weighted GPA, empty edge case.

### Frontend coverage (42 tests, 8 files)
- **lib/utils** — `formatDate`, `formatDateTime`, `toQuery`, `cn` (incl. tailwind-merge conflict resolution).
- **lib/grades** — shared grade/GPA computation contract.
- **useDebounce** — initial value, delayed update, timer reset on rapid changes.
- **StatusBadge** — per-status variant mapping.
- **ConfirmDialog** — title/description render, confirm + cancel callbacks, async confirm.
- **Breadcrumb** — path-segment labels, intermediate links, ID segments.
- **DataTable** — row render, empty state, loading skeletons, search, sort toggle, pagination, row/all selection, toolbar.
- **LoginPage** — heading + demo credentials, pre-filled values, `authApi.login` called on submit, validation errors.

---

## 🎹 Keyboard Shortcuts

- `/` — focus search
- `g d` — go to dashboard
- `n` — new record (in modules)

---

## 📜 Scripts (root)

| Script            | Description                                  |
| ----------------- | -------------------------------------------- |
| `pnpm dev`        | Start frontend + backend in dev mode         |
| `pnpm build`      | Build shared, backend, and frontend          |
| `pnpm typecheck`  | Type-check all workspaces                    |
| `pnpm test`       | Run backend tests                            |
| `pnpm db:migrate` | Apply database migrations                    |
| `pnpm seed`       | Seed admin + demo data                       |
| `pnpm lint`       | Lint all workspaces                          |
| `pnpm format`     | Format with Prettier                         |

---

## 📝 Notes & Roadmap

- The grade computation (`average`, `letter`, `GPA`) lives in `shared/src/grades.ts` so the backend (authoritative) and the frontend (live preview) agree.
- Soft delete is applied to students, teachers, courses, departments, and enrollments; use the restore endpoints to recover.
- Audit logs record create/update/delete/login/logout/import/export/bulk-delete events with actor, entity, and IP.

---

## 📄 License

MIT — for demonstration and educational purposes.
