# Security, Authentication & RBAC

## 1. Dual-Token Session Architecture

FlowNest separates short-lived request authorization from long-lived session continuity:

| Token | Default TTL | Signing Secret | Storage / Transport | Purpose |
| --- | --- | --- | --- | --- |
| **Access Token** | `900s` (15 min) | `JWT_SECRET` | `localStorage` (`flownest_access_token`) + `Authorization: Bearer` | Stateless API & WebSocket auth (`type: 'access'`) |
| **Refresh Token** | `604800s` (7 days) | `JWT_REFRESH_SECRET` (or `${JWT_SECRET}::refresh`) | `HttpOnly; SameSite=Lax` cookie (`flownest_refresh_token`) + `localStorage` fallback | Rotating session renewal (`type: 'refresh'`, `jti: uuid`) |
| **Reset Token** | `900s` (15m) / `86400s` (24h admin invite) | `JWT_SECRET` | Email URL query `?token=...` | One-time password reset (`purpose: 'password-reset'`, `fp: passwordHash.slice(-10)`) |

### Token Rotation & Reuse Detection (`src/auth/auth.service.ts`)

1. On `register`, `login`, or `refresh`, `AuthService.issueSessionTokens()` signs a fresh `accessToken` and `refreshToken` (with unique `jti` via `randomUUID()`).
2. A **SHA-256** digest of the refresh token is stored in `User.refreshTokenHash`.
3. On `POST /api/v1/auth/refresh`:
   - Verifies the JWT signature, `type === 'refresh'`, and active user status.
   - Compares `sha256(incomingToken)` against `User.refreshTokenHash` using constant-time `crypto.timingSafeEqual`.
   - **Reuse Detection**: If the hash does not match (meaning an older rotated token was replayed), `refreshTokenHash` is immediately wiped (`null`) in PostgreSQL and `401 Unauthorized` is thrown.
4. **Automatic Session Revocation**: `refreshTokenHash` is cleared on:
   - `POST /api/v1/auth/logout`
   - `POST /api/v1/auth/reset-password`
   - Account deactivation via `PATCH /api/v1/users/:id/status` (`isActive: false`)

### Guard & Strategy Hardening (`src/auth/strategies/jwt.strategy.ts`)

- `JwtAuthGuard` is registered globally via `APP_GUARD`; only routes decorated with `@Public()` bypass it.
- `JwtStrategy.validate()` rejects any token where `(payload.type && payload.type !== 'access') || payload.purpose === 'password-reset'`, preventing refresh or reset tokens from being used as Bearer credentials.
- Active status (`user.isActive`) and live role permissions are loaded from PostgreSQL on every validated request.

---

## 2. Password Hashing & Recovery Security

- **Password Hashing**: `bcrypt` with cost factor **12** (`bcrypt.hash(password, 12)`).
- **One-Time Reset Fingerprint**: Password-reset tokens embed `fp: user.passwordHash.slice(-10)`. Once the password is updated, `fp` no longer matches, invalidating any remaining reset links immediately.
- **Strict Account Verification (`src/mail/app-mail.service.ts`)**: `sendPasswordResetEmail()` queries PostgreSQL for the normalized email and requires an **existing, active** user before dispatching via `@nestjs/mail`. Unregistered emails return `404` (`success: false`), inactive accounts return `400`, and mail transport failures return `503`.

---

## 3. Role-Based Access Control (16 Permissions)

`PermissionGuard` (`APP_GUARD`) reads `@RequirePermissions(...)` metadata and verifies the authenticated user's role permissions:

| Domain | Permission Codes |
| --- | --- |
| **Teams** | `teams:create`, `teams:manage`, `teams:read` |
| **Directory Lookup** | `users:search_by_email` |
| **Projects** | `projects:create`, `projects:read`, `projects:update`, `projects:delete` |
| **Tasks** | `tasks:create`, `tasks:read`, `tasks:update`, `tasks:delete`, `tasks:comment` |
| **Administration** | `users:read`, `users:manage`, `roles:manage` |

### Default Role Tiers (`scripts/seed-permissions.ts`)

- **`admin`**: All 16 permissions (locked in `RolesService.updatePermissions`), plus cross-team access across all teams, projects, tasks, comments, and activities.
- **`manager`**: 13 permissions (`teams:*`, `users:search_by_email`, `projects:*`, `tasks:*`). Team/project/task mutations are scoped to teams where `team.managerId === user.id`.
- **`member` (User)**: 6 permissions (`teams:read`, `projects:read`, `tasks:create`, `tasks:read`, `tasks:update`, `tasks:comment`). Access is scoped to joined teams (`TeamMember`).

### Administrative Safeguards (`src/users/users.service.ts` & `src/access-control/roles.service.ts`)

- An admin **cannot** change their own role, deactivate themselves, or delete their own account.
- The system **blocks** demoting, deactivating, or deleting the **last active admin**.
- Built-in `admin` role cannot be renamed, deleted, or stripped of permissions.
- Accounts with historical audit records (`createdTasks`, `taskComments`, `taskActivities`, `taskEdits`, or `managedTeams`) are protected from destructive deletion; administrators can deactivate or reassign roles instead.
