export type EntityId = number;
export type Nullable<T> = T | null;

export type SystemRoleName = "admin" | "manager" | "member" | (string & {});

export type ProjectStatus = "pending" | "active" | "completed";

export type TaskStatus =
  | "TODO"
  | "IN_PROGRESS"
  | "REVIEW"
  | "DONE"
  | "CANCELLED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type InvitationStatus =
  | "PENDING"
  | "ACCEPTED"
  | "REJECTED"
  | "REVOKED"
  | "EXPIRED";

export type InvitationAction = "ACCEPT" | "REJECT";

export type NotificationType =
  | "TEAM_INVITATION"
  | "TEAM_INVITATION_ACCEPTED"
  | "TEAM_INVITATION_REJECTED"
  | "TEAM_MEMBER_REMOVED";

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
