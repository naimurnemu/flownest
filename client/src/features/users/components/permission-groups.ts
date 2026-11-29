import {
  FolderKanban,
  ListTodo,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { PermissionRecord, RoleRecord } from "../types/users.types";

export interface PermissionActionMeta {
  code: string;
  label: string;
  summary: string;
  domain: "projects" | "tasks" | "teams" | "administration" | "other";
}

export interface PermissionDomainBox {
  key: "projects" | "tasks" | "teams" | "administration" | "other";
  title: string;
  subtitle: string;
  icon: LucideIcon;
  items: Array<PermissionActionMeta & { id: number }>;
}

const KNOWN_PERMISSION_META: Record<
  string,
  Omit<PermissionActionMeta, "code">
> = {
  "projects:read": {
    label: "View Projects",
    summary: "Open project boards, timelines, and status summaries",
    domain: "projects",
  },
  "projects:create": {
    label: "Create Projects",
    summary: "Launch new projects inside managed teams",
    domain: "projects",
  },
  "projects:update": {
    label: "Update Project Settings",
    summary: "Rename projects and change active or completed status",
    domain: "projects",
  },
  "projects:delete": {
    label: "Delete Projects",
    summary: "Permanently remove projects and their associated boards",
    domain: "projects",
  },
  "tasks:read": {
    label: "View Tasks & Subtasks",
    summary: "Browse project tasks, subtasks, and activity history",
    domain: "tasks",
  },
  "tasks:create": {
    label: "Create Tasks & Subtasks",
    summary: "Add new tasks or nested subtasks inside projects",
    domain: "tasks",
  },
  "tasks:update": {
    label: "Edit & Move Tasks",
    summary: "Update task status, priority, labels, and assignees",
    domain: "tasks",
  },
  "tasks:delete": {
    label: "Delete Tasks",
    summary: "Remove tasks and nested subtasks from projects",
    domain: "tasks",
  },
  "tasks:comment": {
    label: "Post Task Comments",
    summary: "Collaborate in task discussion threads",
    domain: "tasks",
  },
  "teams:read": {
    label: "View Teams",
    summary: "Access joined teams, member lists, and invitations",
    domain: "teams",
  },
  "teams:create": {
    label: "Create Teams",
    summary: "Establish new workspace teams and lead members",
    domain: "teams",
  },
  "teams:manage": {
    label: "Manage Team Members & Invites",
    summary: "Send team invitations and remove team members",
    domain: "teams",
  },
  "users:search_by_email": {
    label: "Find Registered Members by Email",
    summary: "Look up workspace members when sending team invitations",
    domain: "teams",
  },
  "users:read": {
    label: "View Directory Accounts",
    summary: "Browse Users, Managers, and Administrators directories",
    domain: "administration",
  },
  "users:manage": {
    label: "Manage Users & Admins",
    summary: "Add accounts, change roles, toggle status, and send resets",
    domain: "administration",
  },
  "roles:manage": {
    label: "Configure Roles & Permissions",
    summary: "Create custom roles and update role capability matrices",
    domain: "administration",
  },
};

const DOMAIN_ORDER: Array<{
  key: PermissionDomainBox["key"];
  title: string;
  subtitle: string;
  icon: LucideIcon;
}> = [
  {
    key: "projects",
    title: "Projects",
    subtitle: "Creating, viewing, updating, and removing team projects.",
    icon: FolderKanban,
  },
  {
    key: "tasks",
    title: "Tasks & Discussions",
    subtitle: "Managing project deliverables, subtasks, and comments.",
    icon: ListTodo,
  },
  {
    key: "teams",
    title: "Teams & Invitations",
    subtitle: "Organizing workspace teams and inviting collaborators.",
    icon: Users,
  },
  {
    key: "administration",
    title: "Users & Administration",
    subtitle: "Directory oversight, account provisioning, and role governance.",
    icon: ShieldCheck,
  },
  {
    key: "other",
    title: "Additional Capabilities",
    subtitle: "Extended workspace permissions.",
    icon: ShieldCheck,
  },
];

export function extractRolePermissionCodes(
  role: RoleRecord | undefined | null,
): string[] {
  if (!role) return [];
  const links = role.roles ?? role.permissions ?? [];
  return links
    .map((item) => item.permission?.code)
    .filter((code): code is string => Boolean(code));
}

export function groupPermissionsByDomain(
  permissions: PermissionRecord[],
): PermissionDomainBox[] {
  const buckets = new Map<
    PermissionDomainBox["key"],
    Array<PermissionActionMeta & { id: number }>
  >();

  for (const perm of permissions) {
    const known = KNOWN_PERMISSION_META[perm.code];
    const domain = known?.domain ?? "other";
    const fallbackLabel = perm.code
      .replace(/[:_]/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

    const entry = {
      id: perm.id,
      code: perm.code,
      label: known?.label ?? fallbackLabel,
      summary:
        perm.description || known?.summary || "Workspace capability setting",
      domain,
    };

    const list = buckets.get(domain) ?? [];
    list.push(entry);
    buckets.set(domain, list);
  }

  return DOMAIN_ORDER.map((meta) => ({
    ...meta,
    items: buckets.get(meta.key) ?? [],
  })).filter((group) => group.items.length > 0);
}
