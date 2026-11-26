export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorPayload {
  success: false;
  statusCode: number;
  timestamp?: string;
  path?: string;
  message?: string | string[];
  error?: string;
}

export type ProjectStatus = "pending" | "active" | "completed";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "REVIEW" | "DONE" | "CANCELLED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export type InvitationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "REVOKED" | "EXPIRED";
export type InvitationAction = "ACCEPT" | "REJECT";
export type NotificationType =
  | "TEAM_INVITATION"
  | "TEAM_INVITATION_ACCEPTED"
  | "TEAM_INVITATION_REJECTED"
  | "TEAM_MEMBER_REMOVED";

// Auth
export interface AuthTokenResponse {
  accessToken: string;
  tokenType: "Bearer";
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  fullName: string;
  password: string;
}

export interface CurrentUserProfile {
  id: number;
  email: string;
  fullName: string;
  role: string;
  permissions: Array<string | undefined>;
}

// Users
export interface UserSummary {
  id: number;
  email: string;
  fullName: string;
  isActive: boolean;
  role: {
    id?: number;
    name: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface AssignRolePayload {
  roleId: number;
}

export interface UpdateUserStatusPayload {
  isActive: boolean;
}

// Roles & Permissions
export interface PermissionItem {
  id: number;
  code: string;
  description: string | null;
  roles?: Array<{
    role: {
      id: number;
      name: string;
    };
  }>;
}

export interface RolePermissionLink {
  roleId?: number;
  permissionId?: number;
  permission: PermissionItem;
}

export interface RoleItem {
  id: number;
  name: string;
  description: string | null;
  roles?: RolePermissionLink[];
  permissions?: RolePermissionLink[];
  _count?: {
    users: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRolePayload {
  name: string;
  description?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
}

export interface UpdateRolePermissionsPayload {
  permissions: string[];
}

// Teams
export interface TeamUserRef {
  id: number;
  fullName: string;
  email?: string;
}

export interface TeamSummary {
  id: number;
  name: string;
  description: string | null;
  managerId: number;
  createdAt: string;
  updatedAt?: string;
  manager: {
    id: number;
    fullName: string;
    email: string;
  };
  _count: {
    members: number;
    projects: number;
  };
}

export interface TeamMemberRecord {
  id: number;
  teamId: number;
  userId: number;
  joinedAt: string;
  user: {
    id: number;
    fullName: string;
    email: string;
  };
}

export interface TeamDetail {
  id: number;
  name: string;
  description: string | null;
  managerId: number;
  createdAt: string;
  updatedAt: string;
  manager: {
    id: number;
    fullName: string;
    email: string;
  };
  members: TeamMemberRecord[];
  _count: {
    projects: number;
  };
}

export interface CreateTeamPayload {
  name: string;
  description?: string;
}

export interface LookedUpUser {
  id: number;
  email: string;
  fullName: string;
  isActive: boolean;
}

// Invitations
export interface InvitationItem {
  id: number;
  teamId: number;
  inviterId: number;
  inviteeId: number;
  status: InvitationStatus;
  expiresAt: string;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  team: {
    id: number;
    name: string;
    description?: string | null;
  };
  inviter: {
    id: number;
    fullName: string;
    email: string;
  };
}

export interface InviteUserPayload {
  email: string;
}

export interface RespondInvitationPayload {
  action: InvitationAction;
}

// Projects
export interface ProjectItem {
  id: number;
  name: string;
  status: ProjectStatus;
  teamId: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectPayload {
  name: string;
  status: ProjectStatus;
}

export interface UpdateProjectPayload {
  name?: string;
  status?: ProjectStatus;
}

// Tasks & Discussions
export interface TaskEditRecord {
  id: number;
  taskId: number;
  editorId: number;
  changes: Record<string, { old: unknown; new: unknown }>;
  createdAt: string;
  editor: {
    id: number;
    fullName: string;
  };
}

export interface TaskItem {
  id: number;
  title: string;
  description: string | null;
  feature: string | null;
  labels: string[];
  status: TaskStatus;
  priority: TaskPriority;
  teamId: number;
  projectId: number;
  parentTaskId: number | null;
  assigneeId: number | null;
  creatorId: number;
  lastEditedById: number | null;
  createdAt: string;
  updatedAt: string;
  assignee?: TeamUserRef | null;
  creator?: TeamUserRef;
  lastEditedBy?: TeamUserRef | null;
  parentTask?: {
    id: number;
    title: string;
  } | null;
  subTasks?: TaskItem[];
  edits?: TaskEditRecord[];
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  feature?: string;
  labels?: string[];
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: number;
  parentTaskId?: number;
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  feature?: string;
  labels?: string[];
  status?: TaskStatus;
  priority?: TaskPriority;
  assigneeId?: number | null;
}

export interface TaskCommentItem {
  id: number;
  taskId: number;
  authorId: number;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: {
    id: number;
    fullName: string;
    email?: string;
  };
}

export interface TaskActivityItem {
  id: number;
  taskId: number;
  actorId: number;
  type: string;
  details: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: number;
    fullName: string;
  };
}

// Notifications
export interface NotificationItem {
  id: number;
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  pegination?: NotificationPagination;
  pagination?: NotificationPagination;
  unreadCount: number;
}
