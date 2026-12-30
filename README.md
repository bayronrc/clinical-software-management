# Clinical Software Management

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

Full-stack clinical management platform built with **Next.js 16 (App Router)**, **React 19**, **Prisma 7**, and **PostgreSQL 15** — featuring hybrid **RBAC + ABAC** authorization, patient admission & EPS affiliation, appointment scheduling with no-show penalty enforcement, clinical records, and audit logging.

---

## Security & Authorization Architecture

```mermaid
flowchart LR
    Client["Browser / Client"]
    MW["Next.js Middleware<br/>(Auth.js v5 JWT)"]
    Action["Protected Server Actions<br/>(createProtectedAction + Zod)"]
    AuthZ["RBAC + ABAC Engine<br/>(Role, Permissions, Service, Shift)"]
    Prisma["Prisma 7<br/>(@prisma/adapter-pg)"]
    DB[("PostgreSQL 15<br/>+ AuditLog")]

    Client --> MW
    MW --> Action
    Action --> AuthZ
    AuthZ --> Prisma
    Prisma --> DB
```

- **Authentication (`auth.ts`, `auth.config.ts`):** Auth.js / NextAuth v5 with Credentials provider, `bcryptjs` password hashing, and JWT sessions enriched with role, permissions, clinical department (`servicio`), shift, and linked patient profile.
- **RBAC:** 5 roles (`ADMIN`, `MEDICO`, `ENFERMERO`, `RECEPCIONISTA`, `PACIENTE`) mapped to granular permissions in PostgreSQL.
- **ABAC (`lib/auth/abac-rules.ts`):** Context-aware rules validating clinical department (`servicio`), work shift (`MORNING`, `AFTERNOON`, `NIGHT`), and resource ownership.
- **Fail-Closed Cron Endpoint (`/api/cron/cierre-citas`):** Secured with `Authorization: Bearer <CRON_SECRET>` — refuses requests with HTTP 500 if `CRON_SECRET` is unset and HTTP 401 on invalid tokens.
- **Audit Trail (`lib/audit.ts`):** Tracks sensitive clinical and administrative actions in `AuditLog`.

---

## Core Domain Modules

| Module | Key Prisma Models | Highlights |
| :--- | :--- | :--- |
| **Access Control** | `User`, `Role`, `Permission`, `AuditLog` | Hierarchical roles, granular permissions, and ABAC policy checks |
| **Patient Admission** | `Paciente`, `Eps` | Document format validation (`DNI`, `CE`, `PASAPORTE`), duplicate prevention, and EPS coverage tracking |
| **Scheduling & Penalties** | `Cita`, `Penalizacion`, `ServicioConfig` | Slot/conflict handling, 24h confirmation auto-cancellation, and no-show penalty calculation |
| **Clinical Records** | `Historia` | Role- and department-scoped clinical history management |

---

## Project Structure

```text
.
├── .github/workflows/ci.yml   # PostgreSQL 15 CI: migrate, seed, type-check & tests
├── app/
│   ├── (auth)/                # Login views
│   ├── actions/               # Protected Next.js Server Actions
│   ├── api/cron/cierre-citas/ # Secured nightly appointment-closing cron route
│   └── dashboard/             # Role-aware dashboard pages
├── components/                # UI components (shadcn / Base UI + Tailwind CSS 4)
├── lib/
│   ├── auth/                  # RBAC permissions, ABAC rules & action client
│   ├── validators/            # Document & domain validators
│   ├── audit.ts               # Audit logging helper
│   └── prisma.ts              # Prisma 7 client with pg driver adapter
├── prisma/
│   ├── migrations/            # 3 versioned SQL migrations
│   ├── schema.prisma          # Relational PostgreSQL schema
│   └── seed.ts                # Idempotent seed for roles, permissions, users & tariffs
├── tests/
│   ├── auth-rbac-abac.test.ts       # Auth, RBAC & ABAC policy tests
│   ├── agenda-penalizaciones.test.ts # Scheduling, slots & penalty logic tests
│   └── admision-pacientes.test.ts   # Document validation & patient admission tests
├── docker-compose.yml
├── prisma7.config.ts
└── .env.example
```

---

## Getting Started

### 1. Configure environment variables

```bash
cp .env.example .env
```

### 2. Start PostgreSQL with Docker Compose

```bash
docker compose up -d
```

### 3. Install dependencies & prepare the database

```bash
npm ci
npx prisma migrate deploy --config prisma7.config.ts
npx tsx prisma/seed.ts
```

### 4. Run the development server

```bash
npm run dev
```

Open `http://localhost:3000`.

---

## Testing & Quality

```bash
# TypeScript type-check
npx tsc --noEmit

# Prisma schema validation
npx prisma validate --config prisma7.config.ts

# Run all 3 integration test suites (requires PostgreSQL + seed)
npm test
```

The GitHub Actions CI pipeline spins up a live **PostgreSQL 15** container, applies migrations, runs the seed, type-checks with `tsc`, and executes all 3 integration test suites on every push and pull request.

---

## Author

**Bayron Rosero** — Backend Engineer (Python & TypeScript)
- Portfolio: [bayronrc.vercel.app](https://bayronrc.vercel.app)
- LinkedIn: [linkedin.com/in/bayron](https://www.linkedin.com/in/bayron/)
- GitHub: [@bayronrc](https://github.com/bayronrc)
