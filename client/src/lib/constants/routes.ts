export const APP_ROUTES = {
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  teams: {
    list: "/teams",
    create: "/teams/create",
    detail: (teamId: number | string) => `/teams/${teamId}`,
    members: (teamId: number | string) => `/teams/${teamId}/members`,
    settings: (teamId: number | string) => `/teams/${teamId}/settings`,
  },
  projects: {
    detail: (projectId: number | string) => `/projects/${projectId}`,
    tasks: (projectId: number | string) => `/projects/${projectId}/tasks`,
    settings: (projectId: number | string) => `/projects/${projectId}/settings`,
  },
  tasks: {
    detail: (taskId: number | string) => `/tasks/${taskId}`,
  },
  invitations: "/invitations",
  notifications: "/notifications",
  settings: "/settings",
  admin: {
    users: "/admin/users",
    roles: "/admin/roles",
    permissions: "/admin/permissions",
  },
} as const;
