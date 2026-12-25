export const QUERY_KEYS = {
  auth: {
    all: ["auth"] as const,
    me: () => ["auth", "me"] as const,
  },
  users: {
    all: ["users"] as const,
    list: () => ["users", "list"] as const,
    detail: (userId: number) => ["users", "detail", userId] as const,
  },
  roles: {
    all: ["roles"] as const,
    list: () => ["roles", "list"] as const,
    detail: (roleId: number) => ["roles", "detail", roleId] as const,
  },
  permissions: {
    all: ["permissions"] as const,
    list: () => ["permissions", "list"] as const,
  },
  teams: {
    all: ["teams"] as const,
    mine: () => ["teams", "mine"] as const,
    detail: (teamId: number) => ["teams", "detail", teamId] as const,
    lookupUser: (email: string) => ["teams", "lookup", email] as const,
  },
  invitations: {
    all: ["invitations"] as const,
    mine: () => ["invitations", "mine"] as const,
    byTeam: (teamId: number) => ["invitations", "team", teamId] as const,
  },
  projects: {
    all: ["projects"] as const,
    list: () => ["projects", "list"] as const,
    byTeam: (teamId: number) => ["projects", "team", teamId] as const,
    detail: (projectId: number) => ["projects", "detail", projectId] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    byProject: (teamId: number, projectId: number) =>
      ["tasks", "project", teamId, projectId] as const,
    detail: (taskId: number) => ["tasks", "detail", taskId] as const,
  },
  comments: {
    all: ["comments"] as const,
    byTask: (taskId: number) => ["comments", "task", taskId] as const,
  },
  activity: {
    all: ["activity"] as const,
    global: (scope: "all" | "mine" = "all") =>
      ["activity", "global", scope] as const,
    byTeam: (teamId: number, scope: "all" | "mine" = "all") =>
      ["activity", "team", teamId, scope] as const,
    byTask: (taskId: number) => ["activity", "task", taskId] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: (page = 1, limit = 20) =>
      ["notifications", "list", page, limit] as const,
    unreadCount: () => ["notifications", "unread-count"] as const,
  },
} as const;
