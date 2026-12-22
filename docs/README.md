# FlowNest Technical Documentation

Welcome to the FlowNest engineering documentation. The docs are organized by architectural layer so you can inspect system design, database modeling, backend APIs, and frontend client engineering independently.

## Documentation Map

### 1. System Architecture & Security
- [**System Design & Data Flow**](./architecture/system-design.md) — Full-stack topology, Next.js rewrite/proxy layer, REST + WebSocket transport, and end-to-end sequence diagrams.
- [**Security, Auth & RBAC**](./architecture/security-and-auth.md) — 15-minute access tokens, 7-day rotating refresh tokens with reuse detection, 16-permission RBAC matrix, admin overrides, and password-reset verification.

### 2. Database (PostgreSQL + Prisma 7)
- [**Schema Overview & ER Diagram**](./database/schema-overview.md) — Multi-file `prisma/*.prisma` layout, `@prisma/adapter-pg`, enums, ER diagram, cascade/restrict policies, and index strategy.
- [**Models & Seeding Reference**](./database/models-reference.md) — Field-by-field reference for all 13 models, constraints, and database/seed commands.

### 3. Backend (NestJS ESM)
- [**Modules & Request Pipeline**](./backend/modules-and-pipeline.md) — NestJS module graph, `Joi` env validation, `ValidationPipe`, `ResponseInterceptor`, `HttpExceptionFilter`, and `@nestjs/mail` delivery.
- [**REST API & Realtime Protocol**](./backend/api-and-realtime.md) — Complete endpoint inventory (routes, permissions, DTO validation rules) and Socket.IO `/notifications` gateway contract.

### 4. Frontend Client (Next.js 16)
- [**Client Architecture & State**](./client/architecture-and-state.md) — App Router route groups, Next.js 16 Cache Components & Turbopack rules, feature-sliced modules, TanStack Query, and Redux Toolkit.
- [**Auth Scheduler & UI Flows**](./client/auth-and-ui-flows.md) — Proactive pre-15m refresh scheduler, single-flight Axios retry, Socket token sync, 8/4 `AuthWrapper`, and the Administration suite.
