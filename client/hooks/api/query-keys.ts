export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  users: {
    all: ["users"] as const,
    detail: (id: number) => ["users", id] as const,
  },
  roles: {
    all: ["roles"] as const,
    detail: (id: number) => ["roles", id] as const,
  },
  permissions: {
    all: ["permissions"] as const,
  },
  teams: {
    all: ["teams"] as const,
    mine: ["teams", "mine"] as const,
    detail: (id: number) => ["teams", id] as const,
    lookup: (email: string) => ["teams", "lookup", email] as const,
  },
  invitations: {
    mine: ["invitations", "mine"] as const,
  },
  projects: {
    all: ["projects"] as const,
    byTeam: (teamId: number) => ["projects", "team", teamId] as const,
    detail: (id: number) => ["projects", "detail", id] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    byProject: (teamId: number, projectId: number) =>
      ["tasks", "project", teamId, projectId] as const,
    detail: (id: number) => ["tasks", "detail", id] as const,
    comments: (taskId: number) => ["tasks", taskId, "comments"] as const,
    activity: (taskId: number) => ["tasks", taskId, "activity"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: (page: number, limit: number) => ["notifications", "list", page, limit] as const,
    unreadCount: ["notifications", "unread-count"] as const,
  },
};
