# Frontend Client Architecture & State (Next.js 16)

The frontend application in `client/` is built on **Next.js 16.4.6** (App Router, Turbopack, Cache Components, Partial Prefetching), **React 19**, **TypeScript**, **Tailwind CSS v4**, and **shadcn/ui (`base-luma` style backed by `@base-ui/react`)**.

---

## Directory Structure (`client/src/`)

```text
client/src/
├── app/
│   ├── (public)/               # login, register, forgot-password, reset-password
│   ├── (dashboard)/            # dashboard, teams/*, projects/*, tasks/[taskId],
│   │                           # invitations, notifications, settings, admin/*
│   ├── api/backend/[...path]/  # Next.js Route Handler proxy (auth & Set-Cookie forwarding)
│   ├── page.tsx                # Public landing page
│   ├── layout.tsx              # Public Sans, Noto Sans, Geist fonts + AppProviders
│   ├── globals.css             # Tailwind v4 theme variables & OKLCH tokens
│   ├── error.tsx & not-found.tsx
├── components/
│   ├── layouts/                # AppSidebar, AppHeader, DashboardShell, PageContainer
│   ├── shared/                 # UserAvatar, LoadingState, EmptyState, ErrorState, ConfirmDialog
│   └── ui/                     # shadcn/ui primitives (@base-ui/react)
├── features/                   # Self-contained domain slices (api, components, hooks, schemas, types)
│   ├── auth/
│   ├── users/
│   ├── teams/
│   ├── invitations/
│   ├── projects/
│   ├── tasks/
│   ├── comments/
│   ├── notifications/
│   └── activity/
├── hooks/                      # useDebounce, usePermissions
├── lib/
│   ├── api/                    # client.ts (Axios), server.ts (SSR fetch), endpoints.ts, api-error.ts
│   ├── auth/                   # session.ts, permissions.ts
│   ├── constants/              # routes.ts (APP_ROUTES), query-keys.ts (QUERY_KEYS)
│   ├── socket/                 # socket-client.ts
│   └── utils/                  # cn.ts, format-date.ts
├── providers/                  # AppProviders, QueryProvider, ReduxProvider
├── store/                      # Redux Toolkit store & slices (ui.slice.ts, preferences.slice.ts)
└── types/                      # api.ts (DTOs), common.ts (enums & pagination)
```

---

## State Management Split

| Concern | Technology | Implementation |
| --- | --- | --- |
| **Server / API State** | **TanStack Query v5** | Feature hooks (`useCurrentUser`, `useUsers`, `useMyTeams`, `useAllProjects`, `useGlobalActivity`, etc.) keyed by `QUERY_KEYS` in `client/src/lib/constants/query-keys.ts` |
| **Client UI State** | **Redux Toolkit** (`ui.slice.ts`) | `sidebarOpen`, `mobileSidebarOpen`, `activeTeamId`, `activeProjectId`, `taskStatusFilter`, `taskPriorityFilter`, `taskSearchQuery` |
| **User Preferences** | **Redux Toolkit** (`preferences.slice.ts`) | `theme` (`light` \| `dark` \| `system`), `taskViewMode` (`list` \| `board`), `realtimeNotificationsEnabled` |
| **Forms & Validation** | **React Hook Form + Zod** | Schema-validated forms in `features/*/schemas/*.ts` |
| **Notifications / Toasts** | **Sonner** | Global `<Toaster />` in `AppProviders` |

---

## Next.js 16 Compatibility Notes (`client/next.config.ts`)

- **Turbopack Root Pinning**: `turbopack.root` is pinned to `configDir` (`client/`) with `@tailwindcss/turbopack` so CSS resolution stays scoped to `client/node_modules`.
- **Cache Components & Prerendering**:
  - `cacheComponents: true` and `partialPrefetching: true` are enabled.
  - Dynamic pages and `useSearchParams()` consumers (such as `reset-password`) are wrapped in `<Suspense>` boundaries.
  - Server-side `serverStore` (`client/src/store/index.ts`) and `serverQueryClient` (`client/src/providers/query-provider.tsx`) are instantiated at module scope when `typeof window === "undefined"` to avoid unstable `Math.random()` calls during prerender.
- **`@base-ui/react` Select Display**: `<SelectValue>` renders explicit human-readable text children rather than raw numeric IDs.
