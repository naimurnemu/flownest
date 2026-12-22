# FlowNest Client

The frontend workspace application for **FlowNest**, built with **Next.js 16 (App Router + Turbopack + Cache Components)**, **React 19**, **Tailwind CSS v4**, **shadcn/ui (`base-luma`)**, **TanStack Query v5**, and **Redux Toolkit**.

> **Completion Status**: All public auth flows, workspace dashboards, team/project/task views, real-time notifications, profile settings, and separated administration pages are implemented and verified with `next build` (29 routes).

---

## Documentation

- [Root README](../readme.md) — Full-stack overview & repository guide
- [Documentation Hub](../docs/README.md) — Full part-by-part engineering docs
- [Client Architecture & State](../docs/client/architecture-and-state.md) — Next.js 16 App Router, Cache Components, TanStack Query & Redux
- [Client Auth Scheduler & UI Flows](../docs/client/auth-and-ui-flows.md) — Pre-15m proactive refresh, single-flight retry, Socket sync & Admin suite
- [Backend API & Realtime](../docs/backend/api-and-realtime.md) — NestJS REST endpoints & WebSocket contract
- [Database Schema Overview](../docs/database/schema-overview.md) — PostgreSQL & Prisma ER diagram

---

## Frontend System Design (SD)

```mermaid
flowchart TD
  Pages["App Router Pages ((public) & (dashboard))"] --> Features["Feature Modules (features/*)"]
  Features --> Query["TanStack Query v5 (Server State)"]
  Features --> Redux["Redux Toolkit (UI & Preferences)"]
  Features --> Forms["React Hook Form + Zod"]
  Query --> Axios["Axios Client + Single-Flight Refresh"]
  Scheduler["useProactiveTokenRefresh (T-2m before 15m expiry)"] --> Axios
  Axios -->|"/api/v1/* rewrite"| Backend["NestJS API (:5000)"]
  Socket["Socket.IO Client (/notifications)"] -->|"Token-synced auth"| Backend
```

---

## Client Structure

```text
client/src/
├── app/                   # Routes: /, (public)/*, (dashboard)/*, admin/*, api/backend/*
├── components/            # layouts/ (Sidebar, Header, Shell), shared/, ui/ (shadcn base-luma)
├── features/              # auth, users, teams, invitations, projects, tasks, comments, notifications, activity
├── hooks/                 # useDebounce, usePermissions
├── lib/                   # api/ (Axios + single-flight refresh), auth/ (JWT session), socket/, constants/, utils/
├── providers/             # AppProviders, QueryProvider, ReduxProvider
├── store/                 # Redux store & slices (ui.slice, preferences.slice)
└── types/                 # API DTOs & shared enums
```

---

## Quick Start

```bash
# Install dependencies
pnpm install

# Start development server (http://localhost:3000)
pnpm dev

# Production build & lint
pnpm build
pnpm lint
```
