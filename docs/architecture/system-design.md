# System Design & Data Flow

FlowNest is a decoupled **two-tier full-stack application** consisting of a **Next.js 16** frontend (`client/`) and a **NestJS** backend (`src/`) backed by **PostgreSQL** and optional **SMTP** mail delivery.

---

## High-Level Topology

```mermaid
flowchart TB
  subgraph ClientTier["Frontend Tier (Next.js 16 — :3000)"]
    UI["App Router Pages & Feature Views"]
    Query["TanStack Query v5 + Redux Toolkit"]
    Axios["Axios Client (Single-Flight Refresh)"]
    Scheduler["useProactiveTokenRefresh (T-2m)"]
    SocketClient["Socket.IO Client (/notifications)"]
    Rewrite["Next.js Rewrite (/api/v1/*) & Proxy Route"]
  end

  subgraph BackendTier["Backend Tier (NestJS ESM — :5000)"]
    Middleware["LoggerMiddleware ('projects')"]
    Guards["JwtAuthGuard -> PermissionGuard"]
    Pipe["ValidationPipe (whitelist + forbidNonWhitelisted)"]
    Controllers["Domain Controllers (/api/v1/*)"]
    Interceptor["ResponseInterceptor ({ success: true, data })"]
    Filter["HttpExceptionFilter ({ success: false, ... })"]
    Gateway["NotificationsGateway (Socket.IO /notifications)"]
    Mail["AppMailService (@nestjs/mail)"]
  end

  subgraph DataTier["Data & External"]
    PG[("PostgreSQL (Prisma 7 + @prisma/adapter-pg)")]
    SMTP["SMTP Server / LogMailTransport"]
  end

  UI --> Query
  Scheduler --> Axios
  Query --> Axios
  Axios -->|"/api/v1/*"| Rewrite
  Rewrite -->|"HTTP + Bearer + HttpOnly Cookie"| Middleware
  Middleware --> Guards --> Pipe --> Controllers
  Controllers --> Interceptor
  Controllers -.-> Filter
  Controllers --> PG
  Controllers --> Mail --> SMTP
  Controllers -->|"emitNotification(userId)"| Gateway
  Gateway <-->|"ws://.../notifications"| SocketClient
```

---

## Transport & Routing Strategy

1. **Same-Origin API Rewrites (`client/next.config.ts`)**:
   - Client HTTP calls target relative `/api/v1/*` (`NEXT_PUBLIC_API_URL` fallback `/api/v1`).
   - Next.js rewrites `/api/v1/:path*` to `${BACKEND_ORIGIN}/api/v1/:path*` (default `http://localhost:5000`).
   - This keeps `HttpOnly` refresh cookies (`flownest_refresh_token`) first-party on `localhost:3000` without cross-origin cookie issues.
2. **Backend Proxy Route Handler (`client/src/app/api/backend/[...path]/route.ts`)**:
   - Forwards `GET`, `POST`, `PATCH`, `PUT`, `DELETE` requests to `BACKEND_API_URL`, preserving `authorization`, `content-type`, `cookie`, and `set-cookie` response headers (`getSetCookie()`), returning a structured `502` envelope if upstream is unreachable.
3. **Direct WebSocket Channel (`client/src/lib/socket/socket-client.ts`)**:
   - Socket.IO connects directly to `${NEXT_PUBLIC_WS_URL}/notifications` (default `http://localhost:5000/notifications`) with dynamic `auth: (cb) => cb({ token: getAccessToken() })`.
   - CORS on `NotificationsGateway` and `main.ts` reads comma-separated `CLIENT_URL` (defaulting to `['http://localhost:3000']`) with `credentials: true`.

---

## End-to-End Request & Realtime Sequences

### Task Update + Audit Trail

```mermaid
sequenceDiagram
  actor ManagerOrAdmin
  participant Client as Next.js Client
  participant API as NestJS TasksController
  participant Svc as TasksService
  participant DB as PostgreSQL

  ManagerOrAdmin->>Client: Edit task (status/priority/assignee)
  Client->>API: PATCH /api/v1/tasks/:id (Bearer Access Token)
  API->>Svc: update(taskId, dto, userId)
  Svc->>DB: Verify team access & manager/admin role
  Svc->>DB: Compute field diffs (old vs new)
  Svc->>DB: $transaction: update Task + create TaskEdit + create TaskActivity
  DB-->>Svc: updatedTask
  Svc-->>API: updatedTask
  API-->>Client: 200 { success: true, data: updatedTask }
  Client->>Client: Invalidate task, detail, and activity QueryKeys
```

### Team Invitation + Live Notification

```mermaid
sequenceDiagram
  actor Manager
  actor Invitee
  participant API as NestJS InvitationsService
  participant DB as PostgreSQL
  participant WS as NotificationsGateway

  Manager->>API: POST /api/v1/teams/:teamId/invitations
  API->>DB: $transaction: create TeamInvitation (7d expiry) + Notification
  API->>WS: emitNotification(inviteeId, notification)
  WS-->>Invitee: event "notification:new"
  Invitee->>Invitee: Invalidate notifications & invitations queries
```
