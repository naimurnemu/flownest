# Database Models & Seeding Reference

## 1. Identity & Access Control Models

### `User` (`prisma/user.prisma`)

| Column | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `Int` | Primary key, autoincrement |
| `email` | `VarChar(255)` | Unique |
| `passwordHash` | `String` | Bcrypt hash (cost 12) |
| `refreshTokenHash` | `VarChar(128)?` | SHA-256 hex digest of active refresh token (nullable) |
| `fullName` | `VarChar(100)` | Required display name |
| `avatarUrl` | `Text?` | Profile image URL or resized WebP data URI |
| `gender` | `VarChar(32)?` | Optional profile field |
| `dateOfBirth` | `Date?` | Optional date |
| `phone` | `VarChar(30)?` | Optional contact number |
| `jobTitle` | `VarChar(100)?` | Optional role focus |
| `location` | `VarChar(120)?` | Optional location / timezone |
| `bio` | `VarChar(500)?` | Optional short bio |
| `isActive` | `Boolean` | Default `true` |
| `roleId` | `Int` | FK -> `Role.id` |
| `createdAt` / `updatedAt` | `DateTime` | Managed timestamps |

### `Role`, `Permission`, `RolePermission` (`prisma/role.prisma`, `prisma/permission.prisma`)

- **`Role`**: `id`, `name` (`VarChar(50)`, unique), `description?`, `createdAt`, `updatedAt`.
- **`Permission`**: `id`, `code` (`VarChar(100)`, unique), `description?`.
- **`RolePermission`**: `roleId`, `permissionId`, composite PK `@@id([roleId, permissionId])`, `@@index([permissionId])`.

---

## 2. Team & Invitation Models

### `Team` (`prisma/team.prisma`)

- `id`, `name` (`VarChar(100)`), `description?`, `managerId` (FK -> `User.id`), `createdAt`, `updatedAt`.

### `TeamMember` (`prisma/teammember.prisma`)

- `id`, `teamId` (FK -> `Team.id`), `userId` (FK -> `User.id`), `joinedAt`. Unique `@@unique([teamId, userId])`.

### `TeamInvitation` (`prisma/teaminvitation.prisma`)

- `id`, `teamId`, `inviterId`, `inviteeId`, `status` (`InvitationStatus`, default `PENDING`), `expiresAt`, `respondedAt?`, `createdAt`, `updatedAt`.

---

## 3. Project, Task & Audit Models

### `Project` (`prisma/project.prisma`)

- `id`, `name` (`VarChar(100)`), `status` (`VarChar(20)`, default `'pending'`), `teamId` (FK -> `Team.id`), `createdAt`, `updatedAt`.

### `Task` (`prisma/task.prisma`)

- `id`, `title` (`VarChar(150)`), `description?` (`Text`), `feature?` (`VarChar(100)`), `labels` (`String[]`, default `[]`).
- `status` (`TaskStatus`, default `TODO`), `priority` (`TaskPriority`, default `MEDIUM`).
- Relations: `teamId`, `projectId`, `parentTaskId?` (self-relation `TaskHierarchy`), `assigneeId?`, `creatorId`, `lastEditedById?`.

### `TaskEdit`, `TaskComment`, `TaskActivity`

- **`TaskEdit`** (`prisma/taskedit.prisma`): `id`, `taskId`, `editorId`, `changes` (`Json`), `createdAt`.
- **`TaskComment`** (`prisma/taskcomment.prisma`): `id`, `taskId`, `authorId`, `content` (`Text`), `createdAt`, `updatedAt`.
- **`TaskActivity`** (`prisma/taskactivity.prisma`): `id`, `taskId`, `actorId`, `type` (`VarChar(40)`), `details` (`Json?`), `createdAt`.

### `Notification` (`prisma/notification.prisma`)

- `id`, `userId`, `type` (`NotificationType`), `title`, `message`, `data` (`Json?`), `readAt?`, `createdAt`.

---

## 4. Schema Sync & Seeding Scripts

| Command | Script | Purpose |
| --- | --- | --- |
| `npx prisma db push` | — | Syncs `prisma/*.prisma` changes to PostgreSQL |
| `npx prisma generate` | — | Generates typed client into `src/generated/prisma` |
| `pnpm run seed:permissions` | `scripts/seed-permissions.ts` | Upserts 16 permission codes & `admin`/`manager`/`member` role mappings |
| `pnpm run seed:users` | `scripts/seed-users.ts` | Seeds `admin@flownest.com`, `manager@flownest.com`, `user@flownest.com` |
| `pnpm run seed` | Both scripts | Full database bootstrap |
