# Client Auth Scheduler, Networking & UI Flows

## 1. Proactive Pre-15-Minute Refresh & Single-Flight Retry

To prevent active users from hitting sudden `401 Unauthorized` interruptions when the **15-minute** access token expires, the client combines three layers:

```mermaid
sequenceDiagram
  participant Timer as useProactiveTokenRefresh
  participant Axios as axiosInstance
  participant Coord as refreshAccessTokenSingleFlight
  participant API as POST /api/v1/auth/refresh
  participant WS as Socket.IO Client

  Note over Timer: Decodes JWT exp -> schedules timer at exp - 2m (minute 13)
  Timer->>Coord: Trigger proactive refresh
  Axios->>Coord: (Or) Pre-request check (< 60s left) / 401 response
  Coord->>API: Coalesced single POST /auth/refresh (cookie + stored refreshToken)
  API-->>Coord: New { accessToken, refreshToken }
  Coord->>Coord: setSessionTokens() + notifySessionListeners()
  Coord-->>WS: Updates socket auth token
  Coord-->>Timer: Reschedules next T-2m timer
```

### Layer Details

1. **JWT Expiry & Cross-Tab Sync (`client/src/lib/auth/session.ts`)**:
   - `getTokenExpirationMs()` decodes the JWT `exp` claim client-side.
   - `PROACTIVE_REFRESH_BUFFER_MS = 2 * 60 * 1000` (refreshes at **13 minutes** of a 15-minute token).
   - `subscribeToSessionChanges()` notifies both in-tab listeners and cross-tab `window.addEventListener('storage')` listeners when tokens rotate or clear.
2. **Proactive Background Scheduler (`useProactiveTokenRefresh` in `client/src/features/auth/hooks/use-auth.ts`)**:
   - Mounted inside `DashboardShell` (`client/src/components/layouts/dashboard-shell.tsx`).
   - Schedules a precise `setTimeout` for `remainingMs - 2 minutes`.
   - Re-checks immediately on `visibilitychange` (`visible`), `window.focus`, and `window.online` (recovering seamlessly after laptop sleep or offline periods).
   - On transient network failures, retries after `30s` without logging the user out; only `401`/`403` from `/auth/refresh` clears the session and redirects to `/login`.
3. **Single-Flight Axios Interceptors (`client/src/lib/api/client.ts`)**:
   - Shares a single `inFlightRefreshPromise` via `refreshAccessTokenSingleFlight()` across background timers, outgoing request checks (`isTokenExpiringSoon(60_000)`), and concurrent `401` response retries.
   - Uses a dedicated interceptor-free `refreshHttpClient` (`withCredentials: true`) to avoid infinite recursion.
4. **WebSocket Sync (`client/src/lib/socket/socket-client.ts`)**:
   - Subscribes to `subscribeToSessionChanges` and supplies `auth: (cb) => cb({ token: getAccessToken() ?? resolvedToken })` so Socket.IO reconnects always use the freshest token.

---

## 2. Public Auth Flow (`client/src/app/(public)/`)

- Shared **12-column `AuthWrapper`** (`client/src/features/auth/components/auth-wrapper.tsx`): **8 columns** for product-focused showcase banners + **4 columns** for the floated form card across `/login`, `/register`, `/forgot-password`, and `/reset-password`.
- `/forgot-password` submits to `POST /api/v1/auth/forgot-password` and displays a confirmation state only when the registered account exists and email dispatch succeeds; `/reset-password` reads `?token=` from the email link.

---

## 3. Workspace & Administration Suite (`client/src/app/(dashboard)/`)

- **Dashboard (`/dashboard`)**: Live status cards (**My Teams**, **My Running Tasks**, **Completed Projects**), pending invitations, and team cards.
- **Settings (`/settings`)**: Avatar upload (client-side resized to 256px WebP data URI) & removal, personal profile fields (`fullName`, `jobTitle`, `gender`, `dateOfBirth`, `phone`, `location`, `bio`), and notification toggle.
- **Administration (`/admin/*`)**:
  - **Separated Directories**: `/admin/users`, `/admin/managers`, `/admin/admins` (create with emailed temporary credentials + reset link, promote existing members, send reset email, toggle status, remove admin/account).
  - **Organization Oversight**: `/admin/teams`, `/admin/projects`, `/admin/activities`.
  - **Roles & 4-Color Permission Matrix**: `/admin/roles` (core tier cards + custom role editor) and `/admin/permissions` (domain boxes with **Action Name**, **Admin**, **Manager**, **User** checkboxes).
