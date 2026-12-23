export type EntityId = number;
export type Nullable<T> = T | null;

export type SystemRoleName = "admin" | "manager" | "member" | (string & {});

export type ProjectStatus = "pending" | "active" | "completed";

export type TaskStatus = string;

export const DEFAULT_BOARD_SECTIONS = [
  "To Do",
  "In Progress",
  "In Review",
  "Done",
] as const;

const LEGACY_STATUS_LABELS: Record<string, string> = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  REVIEW: "In Review",
  DONE: "Done",
  CANCELLED: "Cancelled",
};

export function formatTaskStatus(status: string): string {
  return LEGACY_STATUS_LABELS[status] ?? status;
}

export function isCancelledTaskStatus(status: string): boolean {
  const lower = formatTaskStatus(status).trim().toLowerCase();
  return lower === "cancelled" || lower === "canceled";
}

export function isCompletedTaskStatus(
  status: string,
  boardSections?: string[],
): boolean {
  const normalized = formatTaskStatus(status).trim();
  const lower = normalized.toLowerCase();
  if (
    lower === "done" ||
    lower === "completed" ||
    lower === "complete" ||
    lower === "shipped" ||
    lower === "closed"
  ) {
    return true;
  }
  if (boardSections && boardSections.length >= 2) {
    const lastSection = boardSections[boardSections.length - 1];
    if (
      lastSection &&
      !isCancelledTaskStatus(lastSection) &&
      lastSection.toLowerCase() === lower
    ) {
      return true;
    }
  }
  return false;
}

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
