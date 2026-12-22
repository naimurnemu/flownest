# Backend REST API & Realtime Protocol

All HTTP routes are prefixed with `/api/v1` and guarded globally by `JwtAuthGuard` + `PermissionGuard` unless marked `@Public()`.

---

## 1. Auth & Profile (`/api/v1/auth`)

| Method | Route | Access | Request / Notes |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | `@Public()` | `{ email, fullName, password (8..72) }` -> returns tokens + sets `HttpOnly` refresh cookie |
| `POST` | `/auth/login` | `@Public()` | `{ email, password }` -> returns `{ accessToken, refreshToken, expiresIn, refreshExpiresIn, tokenType }` + cookie |
| `POST` | `/auth/refresh` | `@Public()` | `{ refreshToken? }` or `flownest_refresh_token` cookie -> rotates both tokens |
| `POST` | `/auth/logout` | `@Public()` | `{ refreshToken? }` or cookie -> clears `refreshTokenHash` & cookie |
| `POST` | `/auth/forgot-password` | `@Public()` | `{ email }` -> requires existing active account; emails 15m reset link or returns `404`/`400`/`503` |
| `POST` | `/auth/reset-password` | `@Public()` | `{ token, newPassword (8..72) }` -> updates `passwordHash` & revokes `refreshTokenHash` |
| `GET` | `/auth/me` | Authenticated | Returns current user profile, role, and permission codes |
| `PATCH` | `/auth/profile` | Authenticated | `{ fullName?, avatarUrl?, gender?, dateOfBirth?, phone?, jobTitle?, location?, bio? }` |

---

## 2. Users & Access Control

### Users (`/api/v1/users`)

| Method | Route | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/users` | `users:read` | Lists all accounts with role & team/task counts |
| `GET` | `/users/:id` | `users:read` | Account details + activity counts |
| `POST` | `/users` | `users:manage` | `{ fullName, email, roleId?, roleName?, password? }` -> creates user & emails credentials + 24h reset link |
| `POST` | `/users/:id/send-reset` | `users:manage` | Emails 24h password reset link to active user |
| `PATCH` | `/users/:id/role` | `users:manage` | `{ roleId }` (blocks self-change & demoting last active admin) |
| `PATCH` | `/users/:id/status` | `users:manage` | `{ isActive }` (clears `refreshTokenHash` on deactivation) |
| `DELETE` | `/users/:id` | `users:manage` | Removes account (blocks self, last admin, or accounts with task/team audit history) |

### Roles & Permissions (`/api/v1/roles`, `/api/v1/permissions`)

| Method | Route | Permission | Notes |
| --- | --- | --- | --- |
| `GET` | `/roles` | `roles:manage` | Lists all roles with assigned permissions and user counts |
| `GET` | `/roles/:id` | `roles:manage` | Role detail |
| `POST` | `/roles` | `roles:manage` | `{ name, description? }` |
| `PATCH` | `/roles/:id` | `roles:manage` | `{ name?, description? }` (`admin` cannot be renamed) |
| `PUT` | `/roles/:id/permissions` | `roles:manage` | `{ permissions: string[] }` (`admin` permissions are locked) |
| `DELETE` | `/roles/:id` | `roles:manage` | Deletes custom role (blocked if `admin` or assigned to users) |
| `GET` | `/permissions` | `roles:manage` | Lists all 16 permissions with role mappings |

---

## 3. Teams, Invitations & Projects

| Method | Route | Permission | Notes |
| --- | --- | --- | --- |
| `POST` | `/teams` | `teams:create` | `{ name, description? }` (manager or admin) |
| `GET` | `/teams/mine` | `teams:read` | User's teams (or **all teams** for `admin`) |
| `GET` | `/teams/users/lookup` | `users:search_by_email` | Query `?email=...` for active user verification |
| `GET` | `/teams/:id` | `teams:read` | Team roster & project count (`admin` bypasses membership check) |
| `DELETE` | `/teams/:id/members/:userId` | `teams:manage` | Removes member & emits `TEAM_MEMBER_REMOVED` notification |
| `POST` | `/teams/:teamId/invitations` | `teams:manage` | `{ email }` -> creates 7-day `TeamInvitation` + emits notification |
| `GET` | `/invitations/mine` | `teams:read` | Recipient's invitations |
| `POST` | `/invitations/:id/reject` | `teams:read` | `{ action: 'ACCEPT' | 'REJECT' }` |
| `GET` | `/projects` | `projects:read` | All accessible projects (all projects for `admin`) with team & task counts |
| `POST` | `/projects/teams/:teamId/projects` | `projects:create` | `{ name, status? }` |
| `GET` | `/projects/teams/:teamId/projects` | `projects:read` | Projects in team |
| `GET` | `/projects/projects/:id` | `projects:read` | Project detail |
| `PATCH` | `/projects/projects/:id` | `projects:update` | `{ name?, status? }` |
| `DELETE` | `/projects/projects/:id` | `projects:delete` | Deletes project |

---

## 4. Tasks, Discussions, Activity & Notifications

| Method | Route | Permission | Notes |
| --- | --- | --- | --- |
| `POST` | `/teams/:teamId/projects/:projectId/tasks` | `tasks:create` | `{ title (2..150), description?, feature?, labels?, status?, priority?, assigneeId?, parentTaskId? }` |
| `GET` | `/teams/:teamId/projects/:projectId/tasks` | `tasks:read` | Top-level tasks with nested `subTasks` |
| `GET` | `/tasks/:id` | `tasks:read` | Task detail with `subTasks` and `edits` diff history |
| `PATCH` | `/tasks/:id` | `tasks:update` | Manager/admin edit; records `TaskEdit` & `TaskActivity` |
| `DELETE` | `/tasks/:id` | `tasks:delete` | Manager/admin delete (cascades subtasks) |
| `POST` | `/tasks/:taskId/comments` | `tasks:comment` | `{ content }` |
| `GET` | `/tasks/:taskId/comments` | `tasks:read` | Ordered task comments |
| `PATCH` | `/comments/:commentId` | `tasks:comment` | Author, team manager, or admin |
| `DELETE` | `/comments/:commentId` | `tasks:comment` | Author, team manager, or admin |
| `GET` | `/tasks/:taskId/activity` | `tasks:read` | Task-scoped activity timeline |
| `GET` | `/activity` | `tasks:read` | Global/accessible recent 100 `TaskActivity` records |
| `GET` | `/` | `teams:read` | Paginated notifications (`?page&limit`) + `unreadCount` |
| `GET` | `/unread-count` | `teams:read` | `{ unreadCount }` |
| `PATCH` | `/read-all` | `teams:read` | Marks all user notifications read |
| `PATCH` | `/:id/read` | `teams:read` | Marks single notification read |

### Realtime WebSocket Gateway (`src/notifications/notifications.gateway.ts`)

- **Namespace**: `/notifications`
- **Authentication**: Extracts JWT from `handshake.auth.token`, `handshake.query.token`, or `Authorization: Bearer ...`; verifies active user and joins room `user:${user.id}`.
- **Server Event**: `notification:new` pushed to `user:${userId}` whenever invitations are sent, accepted/rejected, or a member is removed.
