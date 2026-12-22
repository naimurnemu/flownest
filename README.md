# FlowNest

FlowNest is a full-stack collaborative team, project, and task management platform built with **NestJS**, **Prisma + PostgreSQL**, and **Next.js 16**. It supports role-based workspace governance, team invitations, nested tasks/subtasks, task discussions & audit logs, real-time notifications, transactional emails, and 15-minute access tokens with rotating refresh tokens.

> **Completion Status**: Core platform is feature-complete and verified across both backend (`nest build`) and frontend (`next build`, 29 routes).

---

## Documentation

Full technical documentation is organized part-by-part inside [`docs/`](./docs/README.md):

| Area | Part | Covers |
| --- | --- | --- |
| **Index** | [docs/README.md](./docs/README.md) | Complete documentation map |
| **Architecture** | [System Design](./docs/architecture/system-design.md) · [Security & Auth](./docs/architecture/security-and-auth.md) | Topology, request/WebSocket flows, 15m/7d token rotation, 16 RBAC permissions |
| **Database** | [Schema Overview](./docs/database/schema-overview.md) · [Models & Seeding](./docs/database/models-reference.md) | PostgreSQL ER diagram, 13 Prisma models, enums, indexes, cascade rules |
| **Backend (Main)** | [Modules & Pipeline](./docs/backend/modules-and-pipeline.md) · [API & Realtime](./docs/backend/api-and-realtime.md) | NestJS ESM modules, guards, mail service, REST & Socket.IO `/notifications` |
| **Frontend (Client)** | [Architecture & State](./docs/client/architecture-and-state.md) · [Auth & UI Flows](./docs/client/auth-and-ui-flows.md) | Next.js 16 App Router, TanStack Query + Redux, proactive refresh, Admin suite |
| **Client README** | [client/README.md](./client/README.md) | Frontend quick start, client SD, and directory overview |

---

## System Design (SD)

```mermaid
flowchart LR
  User["Browser (Next.js 16 Client)"] -->|"REST (/api/v1/*)"| Proxy["Next.js Rewrite / Proxy"]
  User <-->|"Socket.IO (/notifications)"| WS["NestJS NotificationsGateway"]
  Proxy -->|"Bearer JWT + HttpOnly Cookie"| API["NestJS REST API (/api/v1)"]
  API -->|"JwtAuthGuard + PermissionGuard"| Modules["Domain Modules"]
  Modules -->|"Prisma 7 (@prisma/adapter-pg)"| DB[("PostgreSQL")]
  Modules -->|"@nestjs/mail (SMTP / Log)"| Mail["Email Delivery"]
  Modules -->|"Emit notification:new"| WS
```

### Core Flows

1. **Auth & Session Lifecycle**: `login` / `register` issues a **15-minute** access token + **7-day** rotating refresh token (`HttpOnly` cookie + JSON). The client proactively refreshes 2 minutes before expiry and deduplicates concurrent `401` retries.
2. **Role & Permission Model**: Built-in `admin`, `manager`, and `member` tiers plus custom roles. Admins govern users, managers, admins, all teams, all projects, global activities, and the 4-column permission matrix.
3. **Workspace Delivery**: Managers create teams and invite registered users; teams own projects; projects organize tasks, nested subtasks, comments, edit diffs, and activity timelines.

---

## Repository Structure

```text
flownest/
├── docs/                  # Architecture & technical documentation (db, backend, client)
├── prisma/                # Modular Prisma schema files & migrations (13 models)
├── scripts/               # Seed scripts for roles/permissions & default users
├── src/                   # NestJS backend API (ESM, global /api/v1 prefix)
│   ├── access-control/    # Roles & permissions management
│   ├── auth/              # JWT auth, refresh rotation, profile, password reset
│   ├── authorization/     # Permission decorator & guard
│   ├── common/            # ResponseInterceptor, HttpExceptionFilter, middleware
│   ├── config/            # Joi environment validation
│   ├── invitations/       # Team invitations & response handling
│   ├── mail/              # @nestjs/mail welcome & password reset emails
│   ├── notifications/     # Notification inbox + Socket.IO /notifications gateway
│   ├── prisma/            # PrismaService & module
│   ├── projects/          # Team & global project management
│   ├── task-discussions/  # Task comments & activity timelines
│   ├── tasks/             # Tasks, subtasks, and field-level edit history
│   ├── teams/             # Team management & member lookup
│   └── users/             # Admin user provisioning, role updates, & removal
└── client/                # Next.js 16 App Router frontend (see client/README.md)
```

---

## Quick Start

```bash
# 1. Install backend dependencies & configure .env (see .env.example)
pnpm install
npx prisma db push
npx prisma generate
pnpm run seed

# 2. Run NestJS backend (http://localhost:5000)
pnpm run start:dev

# 3. Install & run Next.js frontend (http://localhost:3000)
pnpm --dir client install
pnpm --dir client dev
```
