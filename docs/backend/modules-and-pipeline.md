# Backend Modules & Request Pipeline (NestJS ESM)

FlowNest's backend is built with **NestJS** (`type: "module"` ESM, TypeScript) using `.js` relative import specifiers and `src/main.ts` as the application bootstrapper.

---

## Bootstrap & Global Pipeline (`src/main.ts`, `src/app.module.ts`)

1. **Environment Validation (`src/config/env.validation.ts`)**:
   - `ConfigModule.forRoot({ isGlobal: true, validationSchema })` validates via **Joi**:
     - `PORT` (default `5000`), `APP_NAME` (required), `CLIENT_URL` (optional), `PRISMA_DB_CONNECTION_STRING` (required), `JWT_SECRET` (required), `JWT_EXPIRES_IN` (default `900`), `JWT_REFRESH_SECRET` (optional), `JWT_REFRESH_EXPIRES_IN` (default `604800`), `SMTP_URL` (optional), `MAIL_FROM` (optional).
2. **Global Prefix & CORS**:
   - `app.setGlobalPrefix('api/v1')`
   - `app.enableCors({ origin: configuredOrigins ?? ['http://localhost:3000'], credentials: true })`
3. **ValidationPipe**:
   - `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true` — strips unknown fields and rejects unexpected properties with `400 Bad Request`.
4. **Response & Error Envelopes**:
   - **Success (`ResponseInterceptor`)**: `{ success: true, data }`
   - **Error (`HttpExceptionFilter`)**: `{ success: false, statusCode, timestamp, path, message, ... }`

---

## Domain Module Breakdown

| Module | Files | Key Responsibilities |
| --- | --- | --- |
| `PrismaModule` | `src/prisma/` | Global `PrismaService` using `@prisma/adapter-pg` |
| `AppMailModule` | `src/mail/` | Global `AppMailService` (`@nestjs/mail`); `SmtpTransport` (pooled) when `SMTP_URL` is set, `LogMailTransport` otherwise |
| `AuthModule` | `src/auth/` | `AuthService`, `JwtStrategy`, global `JwtAuthGuard` + `PermissionGuard`, `refreshTokenHash` rotation, profile updates |
| `UsersModule` | `src/users/` | Admin user creation (auto-generates `Flow@<random>` password + emails welcome & reset link), role assignment, status toggle, safe deletion |
| `AccessControlModule` | `src/access-control/` | `RolesService` + `PermissionsService` for role CRUD and `RolePermission` matrix updates |
| `TeamsModule` | `src/teams/` | Team creation, `mine` (returns all teams for `admin`), email lookup, member removal + live notification |
| `InvitationsModule` | `src/invitations/` | 7-day expiring team invitations, atomic accept (`TeamMember` insert) / reject, and live notification emission |
| `ProjectsModule` | `src/projects/` | Team-scoped and admin-global project lifecycle (`pending`, `active`, `completed`) |
| `TasksModule` | `src/tasks/` | Top-level tasks & nested subtasks, transactional `TaskEdit` field diffing, and `TASK_CREATED`/`TASK_UPDATED` activity logging |
| `TaskDiscussionsModule` | `src/task-discussions/` | Comments (`COMMENT_ADDED`/`UPDATED`/`DELETED`) and per-task + global (`GET /activity`) activity feeds |
| `NotificationsModule` | `src/notifications/` | Paginated inbox, unread count, mark-read endpoints, and `NotificationsGateway` |

---

## Transactional & Mail Guarantees

- **Transactional Integrity**: Multi-table mutations (creating a task + `TaskActivity`, updating a task + `TaskEdit` + `TaskActivity`, accepting an invitation + creating `TeamMember` + `Notification`, removing a team member + `Notification`) execute inside `prisma.$transaction(...)`.
- **Mail Verification (`src/mail/app-mail.service.ts`)**: `sendPasswordResetEmail()` queries PostgreSQL to verify the user exists and `isActive === true` before sending, throwing `404`/`400`/`503` on missing, inactive, or failed deliveries.
