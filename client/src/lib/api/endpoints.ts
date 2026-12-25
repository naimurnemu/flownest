export const API_ENDPOINTS = {
  auth: {
    register: "/auth/register",
    login: "/auth/login",
    refresh: "/auth/refresh",
    logout: "/auth/logout",
    forgotPassword: "/auth/forgot-password",
    resetPassword: "/auth/reset-password",
    me: "/auth/me",
    updateProfile: "/auth/profile",
  },
  users: {
    list: "/users",
    create: "/users",
    detail: (userId: number) => `/users/${userId}`,
    assignRole: (userId: number) => `/users/${userId}/role`,
    updateStatus: (userId: number) => `/users/${userId}/status`,
    sendPasswordReset: (userId: number) => `/users/${userId}/send-reset`,
    remove: (userId: number) => `/users/${userId}`,
  },
  roles: {
    list: "/roles",
    detail: (roleId: number) => `/roles/${roleId}`,
    create: "/roles",
    update: (roleId: number) => `/roles/${roleId}`,
    updatePermissions: (roleId: number) => `/roles/${roleId}/permissions`,
    remove: (roleId: number) => `/roles/${roleId}`,
  },
  permissions: {
    list: "/permissions",
  },
  teams: {
    create: "/teams",
    mine: "/teams/mine",
    lookupUser: "/teams/users/lookup",
    detail: (teamId: number) => `/teams/${teamId}`,
    update: (teamId: number) => `/teams/${teamId}`,
    remove: (teamId: number) => `/teams/${teamId}`,
    updateSections: (teamId: number) => `/teams/${teamId}/sections`,
    removeMember: (teamId: number, userId: number) =>
      `/teams/${teamId}/members/${userId}`,
  },
  invitations: {
    byTeam: (teamId: number) => `/teams/${teamId}/invitations`,
    createForTeam: (teamId: number) => `/teams/${teamId}/invitations`,
    revoke: (teamId: number, invitationId: number) =>
      `/teams/${teamId}/invitations/${invitationId}/revoke`,
    mine: "/invitations/mine",
    respond: (invitationId: number) => `/invitations/${invitationId}/respond`,
  },
  projects: {
    list: "/projects",
    byTeam: (teamId: number) => `/projects/teams/${teamId}/projects`,
    createForTeam: (teamId: number) => `/projects/teams/${teamId}/projects`,
    detail: (projectId: number) => `/projects/projects/${projectId}`,
    update: (projectId: number) => `/projects/projects/${projectId}`,
    remove: (projectId: number) => `/projects/projects/${projectId}`,
  },
  tasks: {
    byProject: (teamId: number, projectId: number) =>
      `/teams/${teamId}/projects/${projectId}/tasks`,
    createForProject: (teamId: number, projectId: number) =>
      `/teams/${teamId}/projects/${projectId}/tasks`,
    detail: (taskId: number) => `/tasks/${taskId}`,
    update: (taskId: number) => `/tasks/${taskId}`,
    remove: (taskId: number) => `/tasks/${taskId}`,
  },
  comments: {
    byTask: (taskId: number) => `/tasks/${taskId}/comments`,
    createForTask: (taskId: number) => `/tasks/${taskId}/comments`,
    update: (commentId: number) => `/comments/${commentId}`,
    remove: (commentId: number) => `/comments/${commentId}`,
  },
  activity: {
    global: "/activity",
    byTeam: (teamId: number) => `/teams/${teamId}/activity`,
    byTask: (taskId: number) => `/tasks/${taskId}/activity`,
  },
  notifications: {
    list: "/notifications",
    unreadCount: "/notifications/unread-count",
    markAllRead: "/notifications/read-all",
    markRead: (notificationId: number) =>
      `/notifications/${notificationId}/read`,
  },
} as const;
