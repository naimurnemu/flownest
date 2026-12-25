import type {
  InvitationStatus,
  NotificationType,
  PaginationMeta,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
} from "./common";

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
}

export interface ApiErrorEnvelope {
  success: false;
  statusCode: number;
  timestamp?: string;
  path?: string;
  message?: string | string[];
  error?: string;
}

export interface AuthTokenPayload {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  refreshExpiresIn?: number;
  tokenType: "Bearer";
}

export interface SessionUser {
  id: number;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  location?: string | null;
  bio?: string | null;
  role: string;
  permissions: string[];
}

export interface UserDto {
  id: number;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  gender?: string | null;
  dateOfBirth?: string | Date | null;
  phone?: string | null;
  jobTitle?: string | null;
  location?: string | null;
  bio?: string | null;
  isActive: boolean;
  role: {
    id?: number;
    name: string;
  };
  _count?: {
    managedTeams?: number;
    teamMembership?: number;
    assignedTasks?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface PermissionDto {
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

export interface RolePermissionDto {
  roleId?: number;
  permissionId?: number;
  permission: PermissionDto;
}

export interface RoleDto {
  id: number;
  name: string;
  description: string | null;
  roles?: RolePermissionDto[];
  permissions?: RolePermissionDto[];
  _count?: {
    users: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface TeamMemberDto {
  id: number;
  teamId: number;
  userId: number;
  joinedAt: string;
  user: {
    id: number;
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  };
}

export interface TeamDto {
  id: number;
  name: string;
  description: string | null;
  boardSections?: string[];
  managerId: number;
  createdAt: string;
  updatedAt?: string;
  manager: {
    id: number;
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  };
  members?: TeamMemberDto[];
  _count: {
    members?: number;
    projects: number;
  };
}

export interface InvitationDto {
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
  invitee?: {
    id: number;
    fullName: string;
    email: string;
    avatarUrl?: string | null;
  };
}

export interface ProjectDto {
  id: number;
  name: string;
  status: ProjectStatus;
  teamId: number;
  team?: {
    id: number;
    name: string;
    boardSections?: string[];
    manager?: {
      id: number;
      fullName: string;
    };
  };
  _count?: {
    tasks: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface TaskEditDto {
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

export interface TaskDto {
  id: number;
  taskNumber: number;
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
  assignee?: {
    id: number;
    fullName: string;
    email?: string;
    avatarUrl?: string | null;
  } | null;
  creator?: { id: number; fullName: string; email?: string };
  lastEditedBy?: { id: number; fullName: string } | null;
  parentTask?: { id: number; taskNumber?: number; title: string } | null;
  subTasks?: TaskDto[];
  edits?: TaskEditDto[];
}

export interface TaskCommentDto {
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
    avatarUrl?: string | null;
  };
}

export interface TaskActivityDto {
  id: number;
  taskId: number;
  actorId: number;
  type: string;
  details: Record<string, unknown> | null;
  createdAt: string;
  actor: {
    id: number;
    fullName: string;
    avatarUrl?: string | null;
  };
  task?: {
    id: number;
    taskNumber?: number;
    title: string;
    status?: string;
    priority?: TaskPriority;
    project?: {
      id: number;
      name: string;
    };
    team?: {
      id: number;
      name: string;
    };
  };
}

export interface NotificationDto {
  id: number;
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  data: Record<string, unknown> | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationListDto {
  items: NotificationDto[];
  pegination?: PaginationMeta;
  pagination?: PaginationMeta;
  unreadCount: number;
}
