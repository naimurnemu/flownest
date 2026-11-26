# FlowNest Backend API Reference

> Machine- and human-readable specification of every HTTP endpoint and WebSocket event exposed by the FlowNest NestJS backend (`src/`).

---

## 1. Global Conventions

| Property | Value |
| --- | --- |
| **Base URL** | `http://localhost:5000/api/v1` |
| **Auth Header** | `Authorization: Bearer <accessToken>` (required on all routes unless marked **Public**) |
| **Validation** | `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` — unknown body/query fields are rejected with `400 Bad Request` |
| **Success Envelope** | `{ "success": true, "data": <T> }` (applied globally via `ResponseInterceptor`) |
| **Error Envelope** | `{ "success": false, "statusCode": number, "timestamp": string, "path": string, "message": string \| string[], "error"?: string }` (applied globally via `HttpExceptionFilter`) |

### Domain Enums

- **`ProjectStatus`**: `"pending" | "active" | "completed"`
- **`TaskStatus`**: `"TODO" | "IN_PROGRESS" | "REVIEW" | "DONE" | "CANCELLED"`
- **`TaskPriority`**: `"LOW" | "MEDIUM" | "HIGH" | "URGENT"`
- **`InvitationStatus`**: `"PENDING" | "ACCEPTED" | "REJECTED" | "REVOKED" | "EXPIRED"`
- **`InvitationAction`**: `"ACCEPT" | "REJECT"`
- **`NotificationType`**: `"TEAM_INVITATION" | "TEAM_INVITATION_ACCEPTED" | "TEAM_INVITATION_REJECTED" | "TEAM_MEMBER_REMOVED"`

---

## 2. Endpoint Index

| Domain | Method | URL | Auth / Permission | Summary |
| --- | --- | --- | --- | --- |
| Auth | `POST` | `/api/v1/auth/register` | Public | Register a new member account and receive JWT |
| Auth | `POST` | `/api/v1/auth/login` | Public | Sign in with email & password and receive JWT |
| Auth | `GET` | `/api/v1/auth/me` | Bearer JWT | Get current authenticated user profile |
| Users | `GET` | `/api/v1/users` | `users:read` | List all users |
| Users | `GET` | `/api/v1/users/:id` | `users:read` | Get a single user by ID |
| Users | `PATCH` | `/api/v1/users/:id/role` | `users:manage` | Assign a role to a user |
| Users | `PATCH` | `/api/v1/users/:id/status` | `users:manage` | Activate or deactivate a user |
| Roles | `GET` | `/api/v1/roles` | `roles:manage` | List all roles with permissions and user count |
| Roles | `GET` | `/api/v1/roles/:id` | `roles:manage` | Get a single role by ID |
| Roles | `POST` | `/api/v1/roles` | `roles:manage` | Create a new role |
| Roles | `PATCH` | `/api/v1/roles/:id` | `roles:manage` | Update role name or description |
| Roles | `PUT` | `/api/v1/roles/:id/permissions` | `roles:manage` | Replace permission set for a role |
| Roles | `DELETE` | `/api/v1/roles/:id` | `roles:manage` | Delete an unassigned non-admin role |
| Permissions | `GET` | `/api/v1/permissions` | `roles:manage` | List all available permissions |
| Teams | `POST` | `/api/v1/teams` | `teams:create` (manager) | Create a new team |
| Teams | `GET` | `/api/v1/teams/mine` | `teams:read` | List teams managed by or joined by current user |
| Teams | `GET` | `/api/v1/teams/users/lookup` | `users:search_by_email` (manager) | Lookup active user by exact email |
| Teams | `GET` | `/api/v1/teams/:id` | `teams:read` | Get team details, manager, members, project count |
| Teams | `DELETE` | `/api/v1/teams/:id/members/:userId` | `teams:manage` (team manager) | Remove a member from a team |
| Invitations | `POST` | `/api/v1/teams/:teamId/invitations` | `teams:manage` (team manager) | Invite a registered user to a team by email |
| Invitations | `GET` | `/api/v1/invitations/mine` | `teams:read` | List invitations received by current user |
| Invitations | `POST` | `/api/v1/invitations/:id/reject` | `teams:read` | Respond (`ACCEPT` or `REJECT`) to an invitation |
| Projects | `POST` | `/api/v1/projects/teams/:teamId/projects` | `projects:create` (team manager) | Create a project inside a team |
| Projects | `GET` | `/api/v1/projects/teams/:teamId/projects` | `projects:read` | List all projects belonging to a team |
| Projects | `GET` | `/api/v1/projects/projects/:id` | `projects:read` | Get a single project by ID |
| Projects | `PATCH` | `/api/v1/projects/projects/:id` | `projects:update` (team manager) | Update project name or status |
| Projects | `DELETE` | `/api/v1/projects/projects/:id` | `projects:delete` (team manager) | Delete a project |
| Tasks | `POST` | `/api/v1/teams/:teamId/projects/:projectId/tasks` | `tasks:create` | Create a task or subtask in a project |
| Tasks | `GET` | `/api/v1/teams/:teamId/projects/:projectId/tasks` | `tasks:read` | List top-level tasks with nested subtasks |
| Tasks | `GET` | `/api/v1/tasks/:id` | `tasks:read` | Get task details, subtasks, and edit history |
| Tasks | `PATCH` | `/api/v1/tasks/:id` | `tasks:update` (team manager) | Update task fields and log edit/activity |
| Tasks | `DELETE` | `/api/v1/tasks/:id` | `tasks:delete` (team manager) | Delete task and cascade subtasks |
| Discussions | `POST` | `/api/v1/tasks/:taskId/comments` | `tasks:comment` | Add a comment to a task |
| Discussions | `GET` | `/api/v1/tasks/:taskId/comments` | `tasks:read` | List all comments on a task |
| Discussions | `PATCH` | `/api/v1/comments/:commentId` | `tasks:comment` | Edit own comment (or team manager) |
| Discussions | `DELETE` | `/api/v1/comments/:commentId` | `tasks:comment` | Delete own comment (or team manager) |
| Discussions | `GET` | `/api/v1/tasks/:taskId/activity` | `tasks:read` | List activity audit log for a task |
| Notifications | `GET` | `/api/v1` | `teams:read` | List paginated notifications for current user |
| Notifications | `GET` | `/api/v1/unread-count` | `teams:read` | Get unread notification count |
| Notifications | `PATCH` | `/api/v1/read-all` | `teams:read` | Mark all unread notifications as read |
| Notifications | `PATCH` | `/api/v1/:id/read` | `teams:read` | Mark a single notification as read |

---

## 3. Detailed Endpoint Specifications

### 3.1 Authentication (`src/auth/auth.controller.ts`)

#### `POST /api/v1/auth/register`
- **Auth**: Public (`@Public()`)
- **Params**: None
- **Query**: None
- **Body**:
  ```json
  {
    "email": "string (valid email, max 255)",
    "fullName": "string (required, max 100)",
    "password": "string (min 8, max 72)"
  }
  ```
- **Response `data`**:
  ```json
  {
    "accessToken": "string",
    "tokenType": "Bearer"
  }
  ```

#### `POST /api/v1/auth/login`
- **Auth**: Public (`@Public()`)
- **Params**: None
- **Query**: None
- **Body**:
  ```json
  {
    "email": "string (valid email)",
    "password": "string (min 1, max 72)"
  }
  ```
- **Response `data`**:
  ```json
  {
    "accessToken": "string",
    "tokenType": "Bearer"
  }
  ```

#### `GET /api/v1/auth/me`
- **Auth**: Bearer JWT
- **Params**: None
- **Query**: None
- **Body**: None
- **Response `data`**:
  ```json
  {
    "id": 1,
    "email": "user@example.com",
    "fullName": "Jane Doe",
    "role": "manager",
    "permissions": ["teams:read", "projects:read"]
  }
  ```

---

### 3.2 Users (`src/users/users.controller.ts`)

#### `GET /api/v1/users`
- **Auth / Permission**: `users:read`
- **Params**: None
- **Query**: None
- **Body**: None
- **Response `data`**: `Array<{ id: number, email: string, fullName: string, isActive: boolean, role: { id: number, name: string }, createdAt: string }>`

#### `GET /api/v1/users/:id`
- **Auth / Permission**: `users:read`
- **Params**: `id` (`number`, integer)
- **Query**: None
- **Body**: None
- **Response `data`**: `{ id: number, email: string, fullName: string, isActive: boolean, role: { id: number, name: string }, createdAt: string, updatedAt: string }`

#### `PATCH /api/v1/users/:id/role`
- **Auth / Permission**: `users:manage` (cannot change own role or demote last active admin)
- **Params**: `id` (`number`, integer)
- **Query**: None
- **Body**:
  ```json
  {
    "roleId": 2
  }
  ```
- **Response `data`**: `{ id: number, email: string, fullName: string, role: { id: number, name: string } }`

#### `PATCH /api/v1/users/:id/status`
- **Auth / Permission**: `users:manage` (cannot deactivate self or last active admin)
- **Params**: `id` (`number`, integer)
- **Query**: None
- **Body**:
  ```json
  {
    "isActive": true
  }
  ```
- **Response `data`**: `{ id: number, email: string, fullName: string, isActive: boolean, role: { name: string } }`

---

### 3.3 Roles & Permissions (`src/access-control/`)

#### `GET /api/v1/roles`
- **Auth / Permission**: `roles:manage`
- **Params / Query / Body**: None
- **Response `data`**: Array of roles including permission relations and `_count: { users: number }`.

#### `GET /api/v1/roles/:id`
- **Auth / Permission**: `roles:manage`
- **Params**: `id` (`number`, integer)
- **Query / Body**: None
- **Response `data`**: Single role object with permission relations and `_count: { users: number }`.

#### `POST /api/v1/roles`
- **Auth / Permission**: `roles:manage`
- **Params / Query**: None
- **Body**:
  ```json
  {
    "name": "string (required, max 50)",
    "description": "string (optional, max 255)"
  }
  ```
- **Response `data`**: `{ id: number, name: string, description: string | null, createdAt: string, updatedAt: string }`

#### `PATCH /api/v1/roles/:id`
- **Auth / Permission**: `roles:manage` (`admin` role cannot be renamed)
- **Params**: `id` (`number`, integer)
- **Query**: None
- **Body**:
  ```json
  {
    "name": "string (optional, non-empty, max 50)",
    "description": "string (optional, max 255)"
  }
  ```
- **Response `data`**: Updated `Role`.

#### `PUT /api/v1/roles/:id/permissions`
- **Auth / Permission**: `roles:manage` (`admin` permissions cannot be modified)
- **Params**: `id` (`number`, integer)
- **Query**: None
- **Body**:
  ```json
  {
    "permissions": ["teams:read", "projects:read", "tasks:read"]
  }
  ```
- **Response `data`**: Updated role with `roles: Array<{ roleId: number, permissionId: number, permission: Permission }>`.

#### `DELETE /api/v1/roles/:id`
- **Auth / Permission**: `roles:manage` (cannot delete `admin` or roles with assigned users)
- **Params**: `id` (`number`, integer)
- **Query / Body**: None
- **Response `data`**: `{ message: "Role deleted successfully" }`

#### `GET /api/v1/permissions`
- **Auth / Permission**: `roles:manage`
- **Params / Query / Body**: None
- **Response `data`**: `Array<{ id: number, code: string, description: string | null, roles: Array<{ role: { id: number, name: string } }> }>`

---

### 3.4 Teams (`src/teams/teams.controller.ts`)

#### `POST /api/v1/teams`
- **Auth / Permission**: `teams:create` (requires `manager` role)
- **Params / Query**: None
- **Body**:
  ```json
  {
    "name": "string (required, max 100)",
    "description": "string (optional, max 500)"
  }
  ```
- **Response `data`**: `{ id: number, name: string, description: string | null, managerId: number, createdAt: string }`

#### `GET /api/v1/teams/mine`
- **Auth / Permission**: `teams:read`
- **Params / Query / Body**: None
- **Response `data`**: `Array<{ id: number, name: string, description: string | null, managerId: number, createdAt: string, updatedAt: string, manager: { id: number, fullName: string, email: string }, _count: { members: number, projects: number } }>`

#### `GET /api/v1/teams/users/lookup`
- **Auth / Permission**: `users:search_by_email` (requires `manager` role)
- **Params**: None
- **Query**: `email` (`string`, required valid email) — e.g. `/api/v1/teams/users/lookup?email=dev@example.com`
- **Body**: None
- **Response `data`**: `{ id: number, email: string, fullName: string, isActive: boolean }`

#### `GET /api/v1/teams/:id`
- **Auth / Permission**: `teams:read` (must manage or belong to team)
- **Params**: `id` (`number`, integer)
- **Query / Body**: None
- **Response `data`**: `{ id: number, name: string, description: string | null, managerId: number, createdAt: string, updatedAt: string, manager: { id: number, fullName: string, email: string }, members: Array<{ id: number, teamId: number, userId: number, joinedAt: string, user: { id: number, fullName: string, email: string } }>, _count: { projects: number } }`

#### `DELETE /api/v1/teams/:id/members/:userId`
- **Auth / Permission**: `teams:manage` (must be manager of this team)
- **Params**: `id` (`number`, team ID), `userId` (`number`, member user ID)
- **Query / Body**: None
- **Response `data`**: `{ success: true, message: "Team member romoved successfully" }`

---

### 3.5 Invitations (`src/invitations/invitations.controller.ts`)

#### `POST /api/v1/teams/:teamId/invitations`
- **Auth / Permission**: `teams:manage` (must be manager of `:teamId`)
- **Params**: `teamId` (`number`, integer)
- **Query**: None
- **Body**:
  ```json
  {
    "email": "string (valid email of active registered user)"
  }
  ```
- **Response `data`**: `{ id: number, status: "PENDING", expiresAt: string, createdAt: string, team: { id: number, name: string }, invitee: { id: number, email: string, fullName: string } }`

#### `GET /api/v1/invitations/mine`
- **Auth / Permission**: `teams:read`
- **Params / Query / Body**: None
- **Response `data`**: `Array<{ id: number, teamId: number, inviterId: number, inviteeId: number, status: InvitationStatus, expiresAt: string, respondedAt: string | null, createdAt: string, updatedAt: string, team: { id: number, name: string, description: string | null }, inviter: { id: number, fullName: string, email: string } }>`

#### `POST /api/v1/invitations/:id/reject`
- **Auth / Permission**: `teams:read` (recipient only)
- **Params**: `id` (`number`, invitation ID)
- **Query**: None
- **Body**:
  ```json
  {
    "action": "ACCEPT"
  }
  ```
  > **Backend Route Note**: Although the controller path is `/invitations/:id/reject`, `InvitationsService.respond()` processes **both** `"ACCEPT"` and `"REJECT"` values passed in `body.action`.
- **Response `data`**: `{ message: string, status: "ACCEPTED" | "REJECTED", teamId: number }`

---

### 3.6 Projects (`src/projects/projects.controller.ts`)

> **Backend Route Note**: `ProjectsController` uses `@Controller('projects')` alongside method prefixes `teams/:teamId/projects` and `projects/:id`, resulting in `/api/v1/projects/teams/:teamId/projects` and `/api/v1/projects/projects/:id`.

#### `POST /api/v1/projects/teams/:teamId/projects`
- **Auth / Permission**: `projects:create` (must be manager of `:teamId`)
- **Params**: `teamId` (`number`, integer)
- **Query**: None
- **Body**:
  ```json
  {
    "name": "string (required, max 100)",
    "status": "pending"
  }
  ```
  > **Validation Note**: `CreateProjectDto.status` has `@IsIn(['active', 'completed', 'pending'])` without `@IsOptional()`, so `status` must always be sent in the request body.
- **Response `data`**: `{ id: number, name: string, status: string, teamId: number, createdAt: string, updatedAt: string }`

#### `GET /api/v1/projects/teams/:teamId/projects`
- **Auth / Permission**: `projects:read` (team member or manager)
- **Params**: `teamId` (`number`, integer)
- **Query / Body**: None
- **Response `data`**: `Array<{ id: number, name: string, status: string, teamId: number, createdAt: string, updatedAt: string }>`

#### `GET /api/v1/projects/projects/:id`
- **Auth / Permission**: `projects:read` (team member or manager)
- **Params**: `id` (`number`, project ID)
- **Query / Body**: None
- **Response `data`**: `{ id: number, name: string, status: string, teamId: number, createdAt: string, updatedAt: string }`

#### `PATCH /api/v1/projects/projects/:id`
- **Auth / Permission**: `projects:update` (team manager)
- **Params**: `id` (`number`, project ID)
- **Query**: None
- **Body**:
  ```json
  {
    "name": "string (optional, 1..100)",
    "status": "active | completed | pending (optional)"
  }
  ```
- **Response `data`**: Updated `Project`.

#### `DELETE /api/v1/projects/projects/:id`
- **Auth / Permission**: `projects:delete` (team manager)
- **Params**: `id` (`number`, project ID)
- **Query / Body**: None
- **Response `data`**: `{ message: "Project deleted successfully" }`

---

### 3.7 Tasks (`src/tasks/tasks.controller.ts`)

#### `POST /api/v1/teams/:teamId/projects/:projectId/tasks`
- **Auth / Permission**: `tasks:create` (team member or manager)
- **Params**: `teamId` (`number`), `projectId` (`number`)
- **Query**: None
- **Body**:
  ```json
  {
    "title": "string (required, 2..150)",
    "description": "string (optional)",
    "feature": "string (optional, max 100)",
    "labels": ["string (optional, each max 50)"],
    "status": "TODO | IN_PROGRESS | REVIEW | DONE | CANCELLED (optional)",
    "priority": "LOW | MEDIUM | HIGH | URGENT (optional)",
    "assigneeId": 2,
    "parentTaskId": 10
  }
  ```
- **Response `data`**: Created task with `assignee`, `creator`, and `parentTask`.

#### `GET /api/v1/teams/:teamId/projects/:projectId/tasks`
- **Auth / Permission**: `tasks:read` (team member or manager)
- **Params**: `teamId` (`number`), `projectId` (`number`)
- **Query / Body**: None
- **Response `data`**: Top-level tasks (`parentTaskId === null`) ordered by `createdAt desc`, including `assignee`, `creator`, `lastEditedBy`, and `subTasks` (with their `assignee` and `creator`).

#### `GET /api/v1/tasks/:id`
- **Auth / Permission**: `tasks:read` (team member or manager)
- **Params**: `id` (`number`, task ID)
- **Query / Body**: None
- **Response `data`**: Full task object including `team: { id }`, `assignee`, `creator`, `lastEditedBy`, `parentTask`, `subTasks`, and `edits: Array<{ id: number, taskId: number, editorId: number, changes: Record<string, { old: unknown, new: unknown }>, createdAt: string, editor: { id: number, fullName: string } }>`.

#### `PATCH /api/v1/tasks/:id`
- **Auth / Permission**: `tasks:update` (team manager)
- **Params**: `id` (`number`, task ID)
- **Query**: None
- **Body**:
  ```json
  {
    "title": "string (optional, 2..150)",
    "description": "string (optional)",
    "feature": "string (optional, max 100)",
    "labels": ["string (optional, each max 50)"],
    "status": "TODO | IN_PROGRESS | REVIEW | DONE | CANCELLED (optional)",
    "priority": "LOW | MEDIUM | HIGH | URGENT (optional)",
    "assigneeId": "number | null (optional)"
  }
  ```
- **Response `data`**: Updated `Task`.

#### `DELETE /api/v1/tasks/:id`
- **Auth / Permission**: `tasks:delete` (team manager)
- **Params**: `id` (`number`, task ID)
- **Query / Body**: None
- **Response `data`**: `{ message: "Task deleted successfully" }`

---

### 3.8 Task Discussions (`src/task-discussions/task-discussions.controller.ts`)

#### `POST /api/v1/tasks/:taskId/comments`
- **Auth / Permission**: `tasks:comment` (team member or manager)
- **Params**: `taskId` (`number`)
- **Query**: None
- **Body**:
  ```json
  {
    "content": "string (required, non-empty, max 5000)"
  }
  ```
- **Response `data`**: `{ id: number, taskId: number, authorId: number, content: string, createdAt: string, updatedAt: string, author: { id: number, fullName: string, email: string } }`

#### `GET /api/v1/tasks/:taskId/comments`
- **Auth / Permission**: `tasks:read` (team member or manager)
- **Params**: `taskId` (`number`)
- **Query / Body**: None
- **Response `data`**: `Array<{ id: number, taskId: number, authorId: number, content: string, createdAt: string, updatedAt: string, author: { id: number, fullName: string } }>`

#### `PATCH /api/v1/comments/:commentId`
- **Auth / Permission**: `tasks:comment` (comment author or team manager)
- **Params**: `commentId` (`number`)
- **Query**: None
- **Body**:
  ```json
  {
    "content": "string (required, non-empty, max 5000)"
  }
  ```
- **Response `data`**: Updated `TaskComment` with `author`.

#### `DELETE /api/v1/comments/:commentId`
- **Auth / Permission**: `tasks:comment` (comment author or team manager)
- **Params**: `commentId` (`number`)
- **Query / Body**: None
- **Response `data`**: `{ message: "Comment deleted successfully" }`

#### `GET /api/v1/tasks/:taskId/activity`
- **Auth / Permission**: `tasks:read` (team member or manager)
- **Params**: `taskId` (`number`)
- **Query / Body**: None
- **Response `data`**: `Array<{ id: number, taskId: number, actorId: number, type: string, details: Record<string, unknown> | null, createdAt: string, actor: { id: number, fullName: string } }>`

---

### 3.9 Notifications & Realtime (`src/notifications/`)

> **Backend Route Note**: `NotificationsController` uses `@Controller()` with no prefix, mounting its routes directly under `/api/v1`. Note also that the pagination metadata field in `findAll` is spelled `pegination`.

#### `GET /api/v1`
- **Auth / Permission**: `teams:read`
- **Params**: None
- **Query**:
  - `page` (`number`, optional, min `1`, default `1`)
  - `limit` (`number`, optional, `1..100`, default `20`)
- **Body**: None
- **Response `data`**:
  ```json
  {
    "items": [
      {
        "id": 1,
        "userId": 2,
        "type": "TEAM_INVITATION",
        "title": "Team invitation",
        "message": "You have been invited to join Core Platform.",
        "data": { "invitationId": 4, "teamId": 1 },
        "readAt": null,
        "createdAt": "2026-11-26T00:00:00.000Z"
      }
    ],
    "pegination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    },
    "unreadCount": 1
  }
  ```

#### `GET /api/v1/unread-count`
- **Auth / Permission**: `teams:read`
- **Params / Query / Body**: None
- **Response `data`**: `{ unreadCount: number }`

#### `PATCH /api/v1/read-all`
- **Auth / Permission**: `teams:read`
- **Params / Query / Body**: None
- **Response `data`**: `{ message: "Notifications marked as read", updatedCount: number }`

#### `PATCH /api/v1/:id/read`
- **Auth / Permission**: `teams:read`
- **Params**: `id` (`number`, notification ID)
- **Query / Body**: None
- **Response `data`**: Updated `Notification` object with `readAt` timestamp.

#### WebSocket: `/notifications` (`NotificationsGateway`)
- **Namespace**: `ws://localhost:5000/notifications` (Socket.IO)
- **Handshake Auth**: `{ auth: { token: "<accessToken>" } }` or header `Authorization: Bearer <accessToken>`
- **Server Event**: `notification:new` — payload is the newly created `Notification` object.
