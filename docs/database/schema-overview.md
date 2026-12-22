# Database Schema Overview (PostgreSQL + Prisma 7)

FlowNest uses **PostgreSQL** with **Prisma 7** (`prisma-client` generator outputting to `src/generated/prisma`) and `@prisma/adapter-pg` for connection pooling. Schema definitions are modularized into **13 domain `.prisma` files** inside `prisma/`.

---

## Entity-Relationship Diagram

```mermaid
erDiagram
  Role ||--o{ User : "role"
  Role ||--o{ RolePermission : "roles"
  Permission ||--o{ RolePermission : "roles"

  User ||--o{ Team : "TeamManager"
  User ||--o{ TeamMember : "teamMembership"
  Team ||--o{ TeamMember : "members"
  Team ||--o{ TeamInvitation : "invitations"
  User ||--o{ TeamInvitation : "InvitationSender"
  User ||--o{ TeamInvitation : "InvitationRecipient"

  Team ||--o{ Project : "projects"
  Team ||--o{ Task : "tasks"
  Project ||--o{ Task : "tasks"

  Task ||--o{ Task : "TaskHierarchy (subTasks)"
  User ||--o{ Task : "TaskCreator"
  User ||--o{ Task : "TaskAssignee"
  User ||--o{ Task : "TaskLastEditor"

  Task ||--o{ TaskEdit : "edits"
  User ||--o{ TaskEdit : "TaskEditAuthor"
  Task ||--o{ TaskComment : "comments"
  User ||--o{ TaskComment : "TaskCommentAuthor"
  Task ||--o{ TaskActivity : "activities"
  User ||--o{ TaskActivity : "TaskActivityActor"

  User ||--o{ Notification : "notifications"
```

---

## Enums

| Enum | Values | Defined In |
| --- | --- | --- |
| `InvitationStatus` | `PENDING`, `ACCEPTED`, `REJECTED`, `REVOKED`, `EXPIRED` | `prisma/team.prisma` |
| `NotificationType` | `TEAM_INVITATION`, `TEAM_INVITATION_ACCEPTED`, `TEAM_INVITATION_REJECTED`, `TEAM_MEMBER_REMOVED` | `prisma/team.prisma` |
| `TaskStatus` | `TODO`, `IN_PROGRESS`, `REVIEW`, `DONE`, `CANCELLED` | `prisma/task.prisma` |
| `TaskPriority` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | `prisma/task.prisma` |

---

## Referential Integrity & Indexing Strategy

### Cascade vs. Restrict Rules

- **Audit & Ownership Preservation (`onDelete: Restrict`)**:
  - `Team.manager`, `Project.team`, `Task.team`, `Task.project`, `Task.creator`, `TaskComment.author`, `TaskEdit.editor`, `TaskActivity.actor`, and `TeamInvitation.inviter` use `Restrict` so historical project/task audit trails cannot be silently orphaned.
- **Nullification for Optional Links (`onDelete: SetNull`)**:
  - `Task.assignee` and `Task.lastEditedBy` set to `NULL` if an optional assignee/editor reference is cleared.
- **Dependent Cleanup (`onDelete: Cascade`)**:
  - `RolePermission`, `TeamMember`, `TeamInvitation.invitee`, `Notification`, `Task.parentTask` (subtasks), `TaskEdit`, `TaskComment`, and `TaskActivity` cascade cleanly when their owning entity is deleted.

### Key Performance Indexes

- **Team & Invite Lookups**: `Team(managerId)`, `TeamMember(teamId, userId)` unique, `TeamMember(userId)`, `TeamInvitation(inviteeId, status)`, `TeamInvitation(teamId, status)`.
- **Project & Task Queries**: `Project(teamId)`, `Task(teamId)`, `Task(projectId)`, `Task(assigneeId)`, `Task(creatorId)`, `Task(parentTaskId)`, `Task(status)`.
- **Timeline & Inbox Feeds**: `TaskComment(taskId, createdAt)`, `TaskEdit(taskId, createdAt)`, `TaskActivity(taskId, createdAt)`, `Notification(userId, createdAt)`.
