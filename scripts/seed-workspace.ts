import 'dotenv/config';

import * as bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type {
  InvitationStatus,
  NotificationType,
  TaskPriority,
} from '../src/generated/prisma/enums.js';

const adapter = new PrismaPg({
  connectionString: process.env.PRISMA_DB_CONNECTION_STRING,
});

const prisma = new PrismaClient({ adapter });

function buildSvgAvatar(initials: string, bgHex: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bgHex}"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="128" height="128" rx="64" fill="url(#g)"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="46" font-weight="700">${initials}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

const PERMISSION_DEFINITIONS: Array<{ code: string; description: string }> = [
  { code: 'teams:create', description: 'Create new teams and workflow boards' },
  {
    code: 'teams:manage',
    description: 'Manage team settings, sections, members, and invitations',
  },
  { code: 'teams:read', description: 'View teams, boards, and member rosters' },
  {
    code: 'users:search_by_email',
    description: 'Verify registered workspace users by exact email',
  },
  { code: 'projects:create', description: 'Create new projects within teams' },
  { code: 'projects:read', description: 'View projects and project overviews' },
  {
    code: 'projects:update',
    description: 'Update project configuration and lifecycle status',
  },
  { code: 'projects:delete', description: 'Delete projects from a team' },
  {
    code: 'tasks:create',
    description: 'Create top-level tasks and nested subtasks',
  },
  {
    code: 'tasks:read',
    description: 'View tasks, comments, edit history, and activity timelines',
  },
  {
    code: 'tasks:update',
    description: 'Move tasks across board sections and edit task details',
  },
  { code: 'tasks:delete', description: 'Delete tasks and subtasks' },
  {
    code: 'tasks:comment',
    description: 'Post, edit, and manage task comments',
  },
  { code: 'users:read', description: 'Browse workspace user directories' },
  {
    code: 'users:manage',
    description: 'Provision users, assign roles, and toggle account status',
  },
  {
    code: 'roles:manage',
    description: 'Create custom roles and configure permission matrices',
  },
];

const ROLE_DEFINITIONS: Array<{
  name: string;
  description: string;
  permissions: string[];
}> = [
  {
    name: 'admin',
    description:
      'Full organization governance, account management, and role administration.',
    permissions: PERMISSION_DEFINITIONS.map((p) => p.code),
  },
  {
    name: 'manager',
    description:
      'Creates teams and projects, invites members, and oversees task delivery.',
    permissions: [
      'teams:create',
      'teams:manage',
      'teams:read',
      'users:search_by_email',
      'projects:create',
      'projects:read',
      'projects:update',
      'projects:delete',
      'tasks:create',
      'tasks:read',
      'tasks:update',
      'tasks:delete',
      'tasks:comment',
    ],
  },
  {
    name: 'member',
    description:
      'Collaborates inside joined teams, updates tasks, and participates in discussions.',
    permissions: [
      'teams:read',
      'projects:read',
      'tasks:create',
      'tasks:read',
      'tasks:update',
      'tasks:comment',
    ],
  },
  {
    name: 'qa-lead',
    description:
      'Verifies release quality, moves tasks across QA stages, and documents findings.',
    permissions: [
      'teams:read',
      'projects:read',
      'tasks:read',
      'tasks:update',
      'tasks:comment',
    ],
  },
];

interface SeedUserSpec {
  key: string;
  roleName: string;
  fullName: string;
  email: string;
  password: string;
  initials: string;
  color: string;
  gender: string;
  dateOfBirth: string;
  phone: string;
  jobTitle: string;
  location: string;
  bio: string;
  isActive: boolean;
}

const USER_SPECS: SeedUserSpec[] = [
  {
    key: 'admin',
    roleName: 'admin',
    fullName: 'Aarav Rahman',
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@flownest.com',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345',
    initials: 'AR',
    color: '#6366f1',
    gender: 'male',
    dateOfBirth: '1991-04-14',
    phone: '+880 1711-240101',
    jobTitle: 'Principal Workspace Administrator',
    location: 'Dhaka, Bangladesh',
    bio: 'Oversees platform security, RBAC governance, and cross-team engineering operations.',
    isActive: true,
  },
  {
    key: 'opsAdmin',
    roleName: 'admin',
    fullName: 'Nadia Karim',
    email: 'ops.admin@flownest.com',
    password: process.env.SEED_ADMIN_PASSWORD ?? 'Admin@12345',
    initials: 'NK',
    color: '#8b5cf6',
    gender: 'female',
    dateOfBirth: '1993-09-22',
    phone: '+880 1711-240102',
    jobTitle: 'Security & Compliance Lead',
    location: 'Singapore',
    bio: 'Manages identity lifecycle, audit logs, and enterprise workspace reliability.',
    isActive: true,
  },
  {
    key: 'engManager',
    roleName: 'manager',
    fullName: 'Tariq Hasan',
    email: process.env.SEED_MANAGER_EMAIL ?? 'manager@flownest.com',
    password: process.env.SEED_MANAGER_PASSWORD ?? 'Manager@12345',
    initials: 'TH',
    color: '#0ea5e9',
    gender: 'male',
    dateOfBirth: '1990-11-08',
    phone: '+880 1711-240201',
    jobTitle: 'Engineering Manager',
    location: 'Dhaka, Bangladesh',
    bio: 'Leads Core Platform Engineering and Cloud Reliability teams.',
    isActive: true,
  },
  {
    key: 'designManager',
    roleName: 'manager',
    fullName: 'Maya Lin',
    email: 'design.lead@flownest.com',
    password: process.env.SEED_MANAGER_PASSWORD ?? 'Manager@12345',
    initials: 'ML',
    color: '#ec4899',
    gender: 'female',
    dateOfBirth: '1992-06-19',
    phone: '+1 415-555-0148',
    jobTitle: 'Head of Product Design',
    location: 'San Francisco, USA',
    bio: 'Shapes product experience, design systems, and customer onboarding flows.',
    isActive: true,
  },
  {
    key: 'primaryMember',
    roleName: 'member',
    fullName: 'Samiul Islam',
    email: process.env.SEED_USER_EMAIL ?? 'user@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    initials: 'SI',
    color: '#10b981',
    gender: 'male',
    dateOfBirth: '1996-02-11',
    phone: '+880 1711-240301',
    jobTitle: 'Senior Full-Stack Engineer',
    location: 'Dhaka, Bangladesh',
    bio: 'Builds real-time NestJS & Next.js product features across core workspace modules.',
    isActive: true,
  },
  {
    key: 'sara',
    roleName: 'member',
    fullName: 'Sara Chen',
    email: 'sara.chen@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    initials: 'SC',
    color: '#f59e0b',
    gender: 'female',
    dateOfBirth: '1995-08-03',
    phone: '+1 206-555-0192',
    jobTitle: 'Frontend Staff Engineer',
    location: 'Seattle, USA',
    bio: 'Specializes in interactive Kanban boards, accessibility, and design system primitives.',
    isActive: true,
  },
  {
    key: 'omar',
    roleName: 'member',
    fullName: 'Omar Faruk',
    email: 'omar.faruk@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    initials: 'OF',
    color: '#0284c7',
    gender: 'male',
    dateOfBirth: '1994-12-27',
    phone: '+880 1711-240303',
    jobTitle: 'Distributed Systems Engineer',
    location: 'Chattogram, Bangladesh',
    bio: 'Focuses on PostgreSQL query performance, WebSockets, and token security.',
    isActive: true,
  },
  {
    key: 'elena',
    roleName: 'member',
    fullName: 'Elena Rossi',
    email: 'elena.rossi@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    initials: 'ER',
    color: '#e11d48',
    gender: 'female',
    dateOfBirth: '1997-05-15',
    phone: '+39 02 5550 1829',
    jobTitle: 'Senior Product Designer',
    location: 'Milan, Italy',
    bio: 'Crafts interaction patterns, responsive layouts, and visual identity systems.',
    isActive: true,
  },
  {
    key: 'devon',
    roleName: 'qa-lead',
    fullName: 'Devon Brooks',
    email: 'devon.brooks@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    initials: 'DB',
    color: '#14b8a6',
    gender: 'non-binary',
    dateOfBirth: '1995-01-30',
    phone: '+44 20 7946 0821',
    jobTitle: 'QA Automation Lead',
    location: 'London, UK',
    bio: 'Owns end-to-end Vitest suites, release regression checks, and API contract testing.',
    isActive: true,
  },
  {
    key: 'liamInactive',
    roleName: 'member',
    fullName: 'Liam Patel',
    email: 'inactive.contractor@flownest.com',
    password: process.env.SEED_USER_PASSWORD ?? 'User@12345',
    initials: 'LP',
    color: '#64748b',
    gender: 'male',
    dateOfBirth: '1992-10-09',
    phone: '+1 646-555-0174',
    jobTitle: 'External Security Auditor (Alumni)',
    location: 'Toronto, Canada',
    bio: 'Completed Q4 penetration testing engagement; account archived for audit trail.',
    isActive: false,
  },
];

async function clearWorkspaceDataIfRequested() {
  if (!process.argv.includes('--reset')) return;
  console.log('Resetting existing workspace data (--reset)...');
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.taskActivity.deleteMany(),
    prisma.taskComment.deleteMany(),
    prisma.taskEdit.deleteMany(),
    prisma.task.deleteMany(),
    prisma.project.deleteMany(),
    prisma.teamInvitation.deleteMany(),
    prisma.teamMember.deleteMany(),
    prisma.team.deleteMany(),
  ]);
}

async function seedRolesAndPermissions() {
  for (const perm of PERMISSION_DEFINITIONS) {
    await prisma.permission.upsert({
      where: { code: perm.code },
      update: { description: perm.description },
      create: { code: perm.code, description: perm.description },
    });
  }

  const allPermissions = await prisma.permission.findMany({
    select: { id: true, code: true },
  });
  const permIdByCode = new Map(allPermissions.map((p) => [p.code, p.id]));
  const roleIdByName = new Map<string, number>();

  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { name: roleDef.name },
      update: { description: roleDef.description },
      create: { name: roleDef.name, description: roleDef.description },
    });
    roleIdByName.set(role.name, role.id);

    const permissionIds = roleDef.permissions
      .map((code) => permIdByCode.get(code))
      .filter((id): id is number => id !== undefined);

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
      ...(permissionIds.length > 0
        ? [
            prisma.rolePermission.createMany({
              data: permissionIds.map((permissionId) => ({
                roleId: role.id,
                permissionId,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);
  }

  return roleIdByName;
}

async function seedUsers(roleIdByName: Map<string, number>) {
  const usersByKey = new Map<
    string,
    { id: number; email: string; fullName: string; role: string; password: string }
  >();

  // Cache password hashes by plain password so bcrypt doesn't hash duplicates 10 times
  const hashCache = new Map<string, string>();
  for (const spec of USER_SPECS) {
    if (!hashCache.has(spec.password)) {
      hashCache.set(spec.password, await bcrypt.hash(spec.password, 12));
    }
  }

  for (const spec of USER_SPECS) {
    const roleId = roleIdByName.get(spec.roleName)!;
    const passwordHash = hashCache.get(spec.password)!;
    const avatarUrl = buildSvgAvatar(spec.initials, spec.color);

    const user = await prisma.user.upsert({
      where: { email: spec.email.toLowerCase() },
      update: {
        fullName: spec.fullName,
        passwordHash,
        roleId,
        avatarUrl,
        gender: spec.gender,
        dateOfBirth: new Date(spec.dateOfBirth),
        phone: spec.phone,
        jobTitle: spec.jobTitle,
        location: spec.location,
        bio: spec.bio,
        isActive: spec.isActive,
      },
      create: {
        email: spec.email.toLowerCase(),
        fullName: spec.fullName,
        passwordHash,
        roleId,
        avatarUrl,
        gender: spec.gender,
        dateOfBirth: new Date(spec.dateOfBirth),
        phone: spec.phone,
        jobTitle: spec.jobTitle,
        location: spec.location,
        bio: spec.bio,
        isActive: spec.isActive,
      },
    });

    usersByKey.set(spec.key, {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: spec.roleName,
      password: spec.password,
    });
  }

  return usersByKey;
}

async function ensureTeam(params: {
  name: string;
  description: string;
  managerId: number;
  boardSections: string[];
  memberIds: number[];
}) {
  const existing = await prisma.team.findFirst({
    where: { name: params.name },
  });

  const team = existing
    ? await prisma.team.update({
        where: { id: existing.id },
        data: {
          description: params.description,
          managerId: params.managerId,
          boardSections: params.boardSections,
        },
      })
    : await prisma.team.create({
        data: {
          name: params.name,
          description: params.description,
          managerId: params.managerId,
          boardSections: params.boardSections,
        },
      });

  for (const userId of params.memberIds) {
    if (userId === params.managerId) continue;
    await prisma.teamMember.upsert({
      where: { teamId_userId: { teamId: team.id, userId } },
      update: {},
      create: { teamId: team.id, userId },
    });
  }

  return team;
}

async function ensureProject(params: {
  teamId: number;
  name: string;
  status: 'pending' | 'active' | 'completed';
}) {
  const existing = await prisma.project.findFirst({
    where: { teamId: params.teamId, name: params.name },
  });

  if (existing) {
    return prisma.project.update({
      where: { id: existing.id },
      data: { status: params.status },
    });
  }

  return prisma.project.create({
    data: {
      teamId: params.teamId,
      name: params.name,
      status: params.status,
    },
  });
}

async function ensureTaskWithDetails(params: {
  teamId: number;
  projectId: number;
  title: string;
  description: string;
  feature?: string;
  labels?: string[];
  status: string;
  priority: TaskPriority;
  creatorId: number;
  assigneeId?: number;
  lastEditedById?: number;
  parentTaskId?: number;
  comments?: Array<{ authorId: number; content: string }>;
  edits?: Array<{
    editorId: number;
    changes: Record<string, { old: unknown; new: unknown }>;
  }>;
}) {
  const existing = await prisma.task.findFirst({
    where: {
      teamId: params.teamId,
      projectId: params.projectId,
      title: params.title,
    },
  });

  if (existing) {
    return existing;
  }

  const task = await prisma.$transaction(async (tx) => {
    const updatedProj = await tx.project.update({
      where: { id: params.projectId },
      data: { nextTaskNumber: { increment: 1 } },
      select: { nextTaskNumber: true },
    });
    const taskNumber = updatedProj.nextTaskNumber - 1;

    return tx.task.create({
      data: {
        taskNumber,
        teamId: params.teamId,
        projectId: params.projectId,
        title: params.title,
        description: params.description,
        feature: params.feature,
        labels: params.labels ?? [],
        status: params.status,
        priority: params.priority,
        creatorId: params.creatorId,
        assigneeId: params.assigneeId ?? null,
        lastEditedById: params.lastEditedById ?? null,
        parentTaskId: params.parentTaskId ?? null,
      },
    });
  });

  await prisma.taskActivity.create({
    data: {
      taskId: task.id,
      actorId: params.creatorId,
      type: 'TASK_CREATED',
      details: {
        title: task.title,
        taskNumber: task.taskNumber,
        projectId: task.projectId,
      },
    },
  });

  for (const edit of params.edits ?? []) {
    await prisma.taskEdit.create({
      data: {
        taskId: task.id,
        editorId: edit.editorId,
        changes: edit.changes as object,
      },
    });
    await prisma.taskActivity.create({
      data: {
        taskId: task.id,
        actorId: edit.editorId,
        type: 'TASK_UPDATED',
        details: { changedFields: Object.keys(edit.changes) },
      },
    });
  }

  for (const comment of params.comments ?? []) {
    const createdComment = await prisma.taskComment.create({
      data: {
        taskId: task.id,
        authorId: comment.authorId,
        content: comment.content,
      },
    });
    await prisma.taskActivity.create({
      data: {
        taskId: task.id,
        actorId: comment.authorId,
        type: 'COMMENT_ADDED',
        details: { commentId: createdComment.id },
      },
    });
  }

  return task;
}

async function ensureInvitation(params: {
  teamId: number;
  inviterId: number;
  inviteeId: number;
  status: InvitationStatus;
  expiresInDays: number;
  responded?: boolean;
}) {
  const existing = await prisma.teamInvitation.findFirst({
    where: {
      teamId: params.teamId,
      inviteeId: params.inviteeId,
      status: params.status,
    },
  });
  if (existing) return existing;

  return prisma.teamInvitation.create({
    data: {
      teamId: params.teamId,
      inviterId: params.inviterId,
      inviteeId: params.inviteeId,
      status: params.status,
      expiresAt: daysFromNow(params.expiresInDays),
      respondedAt: params.responded ? daysFromNow(-1) : null,
    },
  });
}

async function ensureNotification(params: {
  userId: number;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  data?: object;
}) {
  const existing = await prisma.notification.findFirst({
    where: {
      userId: params.userId,
      title: params.title,
      message: params.message,
    },
  });
  if (existing) return existing;

  return prisma.notification.create({
    data: {
      userId: params.userId,
      type: params.type,
      title: params.title,
      message: params.message,
      data: params.data ?? {},
      readAt: params.read ? daysFromNow(-1) : null,
    },
  });
}

async function main() {
  await clearWorkspaceDataIfRequested();

  const roleIdByName = await seedRolesAndPermissions();
  const u = await seedUsers(roleIdByName);

  const admin = u.get('admin')!;
  const engManager = u.get('engManager')!;
  const designManager = u.get('designManager')!;
  const primaryMember = u.get('primaryMember')!;
  const sara = u.get('sara')!;
  const omar = u.get('omar')!;
  const elena = u.get('elena')!;
  const devon = u.get('devon')!;

  // 1. Seed 3 Teams with custom dynamic Board Sections
  // Team 1 has 6 participants (1 manager + 5 members) to demonstrate Jira 3 + "+3" member dropdown!
  const platformTeam = await ensureTeam({
    name: 'Core Platform Engineering',
    description:
      'Builds core workspace APIs, real-time Kanban collaboration, authentication, and RBAC services.',
    managerId: engManager.id,
    boardSections: [
      'Backlog',
      'In Progress',
      'Code Review',
      'QA Verification',
      'Done',
    ],
    memberIds: [
      primaryMember.id,
      sara.id,
      omar.id,
      devon.id,
      designManager.id,
    ],
  });

  const designTeam = await ensureTeam({
    name: 'Product Design & Growth',
    description:
      'Owns customer onboarding, brand landing experience, and the FlowNest component design system.',
    managerId: designManager.id,
    boardSections: [
      'Discovery',
      'Wireframing',
      'Design Critique',
      'Shipped',
    ],
    memberIds: [elena.id, sara.id, primaryMember.id],
  });

  const cloudOpsTeam = await ensureTeam({
    name: 'Cloud & Reliability Ops',
    description:
      'Maintains PostgreSQL high availability, observability pipelines, and zero-downtime deployments.',
    managerId: engManager.id,
    boardSections: ['Queued', 'Investigating', 'Mitigating', 'Resolved'],
    memberIds: [omar.id, devon.id],
  });

  // 2. Seed 6 Projects across active, completed, and pending lifecycle states
  const projWorkspaceV2 = await ensureProject({
    teamId: platformTeam.id,
    name: 'FlowNest v2 Workspace',
    status: 'active',
  });
  const projAuthHardening = await ensureProject({
    teamId: platformTeam.id,
    name: 'JWT Refresh & RBAC Hardening',
    status: 'completed',
  });
  const projWebhooks = await ensureProject({
    teamId: platformTeam.id,
    name: 'Public Webhook & SDK Gateway',
    status: 'pending',
  });

  const projDesignSystem = await ensureProject({
    teamId: designTeam.id,
    name: 'Design System Tokens 2.0',
    status: 'active',
  });
  const projBrandRefresh = await ensureProject({
    teamId: designTeam.id,
    name: 'Brand Landing & Auth Experience',
    status: 'completed',
  });

  const projPgObservability = await ensureProject({
    teamId: cloudOpsTeam.id,
    name: 'PostgreSQL Read-Replica & Observability',
    status: 'active',
  });

  // 3. Seed Rich Tasks, Subtasks, Edit History, Comments & Activity Timelines
  const tDynamicBoard = await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    title: 'Implement dynamic team-configured Kanban board sections',
    description:
      'Allow managers to define custom workflow columns per team and support drag-and-drop transitions across dynamic sections.',
    feature: 'Kanban Engine',
    labels: ['board', 'frontend', 'prisma'],
    status: 'Done',
    priority: 'HIGH',
    creatorId: engManager.id,
    assigneeId: primaryMember.id,
    lastEditedById: primaryMember.id,
    edits: [
      {
        editorId: primaryMember.id,
        changes: {
          status: { old: 'In Progress', new: 'Code Review' },
        },
      },
      {
        editorId: devon.id,
        changes: {
          status: { old: 'QA Verification', new: 'Done' },
        },
      },
    ],
    comments: [
      {
        authorId: engManager.id,
        content:
          'Make sure existing tasks preserve their status strings cleanly during schema migration.',
      },
      {
        authorId: primaryMember.id,
        content:
          'Verified zero-data-loss migration and added inline "+ Add Section" column for team managers.',
      },
    ],
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    parentTaskId: tDynamicBoard.id,
    title: 'Add boardSections array validation in CreateTeamDto',
    description: 'Enforce 1-15 trimmed deduplicated section titles on team creation.',
    feature: 'Kanban Engine',
    labels: ['backend', 'validation'],
    status: 'Done',
    priority: 'MEDIUM',
    creatorId: primaryMember.id,
    assigneeId: primaryMember.id,
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    parentTaskId: tDynamicBoard.id,
    title: 'Build Jira-style member avatar filter with +N overflow menu',
    description:
      'Show up to 4 inline member avatars or 3 + overflow dropdown when more than 4 members collaborate in a project.',
    feature: 'Kanban Engine',
    labels: ['ui', 'filter'],
    status: 'Done',
    priority: 'HIGH',
    creatorId: sara.id,
    assigneeId: sara.id,
  });

  const tRealtimeSocket = await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    title: 'Optimize WebSocket room reconnection on proactive token refresh',
    description:
      'Ensure Socket.IO handshake auth updates seamlessly whenever the 15-minute access token rotates at T-2m.',
    feature: 'Realtime Notifications',
    labels: ['websocket', 'auth'],
    status: 'In Progress',
    priority: 'URGENT',
    creatorId: engManager.id,
    assigneeId: omar.id,
    lastEditedById: omar.id,
    edits: [
      {
        editorId: engManager.id,
        changes: {
          priority: { old: 'HIGH', new: 'URGENT' },
          status: { old: 'Backlog', new: 'In Progress' },
        },
      },
    ],
    comments: [
      {
        authorId: omar.id,
        content:
          'Bound subscribeToSessionChanges in socket-client.ts so rotated access tokens sync automatically without duplicate sockets.',
      },
    ],
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    parentTaskId: tRealtimeSocket.id,
    title: 'Write reconnect stress test for 50 concurrent room subscribers',
    description: 'Simulate rapid token rotation during active notification bursts.',
    feature: 'Realtime Notifications',
    labels: ['testing', 'vitest'],
    status: 'In Progress',
    priority: 'MEDIUM',
    creatorId: devon.id,
    assigneeId: devon.id,
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    title: 'Keyboard shortcuts for quick task creation and column jumping',
    description:
      'Support pressing "C" on the Board to open New Task dialog and "/" to focus task search.',
    feature: 'Productivity UX',
    labels: ['accessibility', 'ux'],
    status: 'Backlog',
    priority: 'LOW',
    creatorId: sara.id,
    assigneeId: sara.id,
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    title: 'Audit 4-column permission matrix synchronization with custom roles',
    description:
      'Verify saving capabilities on /admin/permissions and /admin/roles immediately invalidates role caches.',
    feature: 'Access Control',
    labels: ['rbac', 'security'],
    status: 'QA Verification',
    priority: 'HIGH',
    creatorId: admin.id,
    assigneeId: devon.id,
    comments: [
      {
        authorId: devon.id,
        content:
          'Tested manager, member, and qa-lead role switches — permission guards reflect changes on next request.',
      },
    ],
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWorkspaceV2.id,
    title: 'Add batch CSV export for filtered project task lists',
    description:
      'Allow managers to download current filtered project tasks with status, priority, assignee, and timestamps.',
    feature: 'Reporting',
    labels: ['export', 'csv'],
    status: 'Code Review',
    priority: 'MEDIUM',
    creatorId: engManager.id,
    assigneeId: primaryMember.id,
  });

  // Completed Project Tasks (JWT Refresh & RBAC Hardening)
  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projAuthHardening.id,
    title: 'Implement SHA-256 hashed refresh token rotation & reuse detection',
    description:
      'Issue 15m access tokens + 7d HttpOnly refresh cookies and revoke session hash immediately on replay.',
    feature: 'Authentication',
    labels: ['security', 'jwt'],
    status: 'Done',
    priority: 'URGENT',
    creatorId: admin.id,
    assigneeId: omar.id,
  });

  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projAuthHardening.id,
    title: 'Enforce strict database email existence check before password reset mail',
    description:
      'Verify active registered account before dispatching SMTP reset email and return accurate delivery status.',
    feature: 'Mail Service',
    labels: ['smtp', 'security'],
    status: 'Done',
    priority: 'HIGH',
    creatorId: engManager.id,
    assigneeId: primaryMember.id,
  });

  // Pending Project Task (Public Webhook & SDK Gateway)
  await ensureTaskWithDetails({
    teamId: platformTeam.id,
    projectId: projWebhooks.id,
    title: 'Draft HMAC-SHA256 webhook signature specification',
    description:
      'Define retry backoff schedule and payload envelope for outbound task.updated and project.completed events.',
    feature: 'Webhooks',
    labels: ['architecture', 'api'],
    status: 'Backlog',
    priority: 'MEDIUM',
    creatorId: engManager.id,
    assigneeId: omar.id,
  });

  // Team 2 Tasks (Product Design & Growth)
  const tSidebarRail = await ensureTaskWithDetails({
    teamId: designTeam.id,
    projectId: projDesignSystem.id,
    title: 'Refine collapsed icon-only sidebar rail and section divider',
    description:
      'Display clean centered navigation icons with tooltips and replace section headings with a subtle divider when collapsed.',
    feature: 'Navigation Shell',
    labels: ['design-system', 'sidebar'],
    status: 'Shipped',
    priority: 'MEDIUM',
    creatorId: designManager.id,
    assigneeId: elena.id,
    comments: [
      {
        authorId: designManager.id,
        content: 'Love how clean the collapsed 64px rail feels alongside wide Kanban boards!',
      },
    ],
  });

  await ensureTaskWithDetails({
    teamId: designTeam.id,
    projectId: projDesignSystem.id,
    parentTaskId: tSidebarRail.id,
    title: 'Verify unread notification dot contrast in dark theme',
    description: 'Ensure red unread dot maintains AA contrast on collapsed Bell icon.',
    feature: 'Navigation Shell',
    labels: ['dark-mode', 'a11y'],
    status: 'Shipped',
    priority: 'LOW',
    creatorId: elena.id,
    assigneeId: sara.id,
  });

  await ensureTaskWithDetails({
    teamId: designTeam.id,
    projectId: projDesignSystem.id,
    title: 'Interactive card border sweep animation for Overview KPI metrics',
    description:
      'Animate directional top-right to left-to-right border highlight on My Teams, Running Tasks, and Completed Projects cards.',
    feature: 'Overview Dashboard',
    labels: ['motion', 'svg'],
    status: 'Design Critique',
    priority: 'MEDIUM',
    creatorId: designManager.id,
    assigneeId: primaryMember.id,
  });

  await ensureTaskWithDetails({
    teamId: designTeam.id,
    projectId: projDesignSystem.id,
    title: ' standardize empty-state illustrations across workspace directories',
    description: 'Provide consistent iconography and actionable CTAs for empty filters.',
    feature: 'Component Library',
    labels: ['ui', 'polish'],
    status: 'Wireframing',
    priority: 'LOW',
    creatorId: elena.id,
    assigneeId: elena.id,
  });

  await ensureTaskWithDetails({
    teamId: designTeam.id,
    projectId: projBrandRefresh.id,
    title: 'Launch 8/4 split floating auth card layout with human-centered copy',
    description:
      'Craft realistic product storytelling across landing, login, register, forgot-password, and reset-password screens.',
    feature: 'Public Auth Flow',
    labels: ['copywriting', 'landing'],
    status: 'Shipped',
    priority: 'HIGH',
    creatorId: designManager.id,
    assigneeId: sara.id,
  });

  // Team 3 Tasks (Cloud & Reliability Ops)
  await ensureTaskWithDetails({
    teamId: cloudOpsTeam.id,
    projectId: projPgObservability.id,
    title: 'Configure NestJS Observe trace sampling and slow-query alerts',
    description:
      'Alert when p95 latency on task board aggregation exceeds 180ms in production.',
    feature: 'Observability',
    labels: ['observe', 'postgres'],
    status: 'Investigating',
    priority: 'HIGH',
    creatorId: engManager.id,
    assigneeId: omar.id,
  });

  await ensureTaskWithDetails({
    teamId: cloudOpsTeam.id,
    projectId: projPgObservability.id,
    title: 'Automate nightly logical backups with 30-day point-in-time retention',
    description: 'Verify automated restore drill into isolated staging branch.',
    feature: 'Disaster Recovery',
    labels: ['ops', 'backup'],
    status: 'Resolved',
    priority: 'URGENT',
    creatorId: engManager.id,
    assigneeId: devon.id,
  });

  // 4. Seed Team Invitations (Pending, Accepted, Rejected, Revoked)
  const pendingInviteForMember = await ensureInvitation({
    teamId: cloudOpsTeam.id,
    inviterId: engManager.id,
    inviteeId: primaryMember.id,
    status: 'PENDING',
    expiresInDays: 7,
  });

  await ensureInvitation({
    teamId: platformTeam.id,
    inviterId: engManager.id,
    inviteeId: elena.id,
    status: 'PENDING',
    expiresInDays: 6,
  });

  await ensureInvitation({
    teamId: platformTeam.id,
    inviterId: engManager.id,
    inviteeId: primaryMember.id,
    status: 'ACCEPTED',
    expiresInDays: 5,
    responded: true,
  });

  await ensureInvitation({
    teamId: designTeam.id,
    inviterId: designManager.id,
    inviteeId: omar.id,
    status: 'REJECTED',
    expiresInDays: 4,
    responded: true,
  });

  await ensureInvitation({
    teamId: cloudOpsTeam.id,
    inviterId: engManager.id,
    inviteeId: sara.id,
    status: 'REVOKED',
    expiresInDays: 3,
    responded: true,
  });

  // 5. Seed Notifications (Unread & Read) for primary test accounts
  await ensureNotification({
    userId: primaryMember.id,
    type: 'TEAM_INVITATION',
    title: 'Team invitation',
    message: `Tariq Hasan invited you to join ${cloudOpsTeam.name}.`,
    read: false,
    data: { invitationId: pendingInviteForMember.id, teamId: cloudOpsTeam.id },
  });

  await ensureNotification({
    userId: primaryMember.id,
    type: 'TEAM_INVITATION_ACCEPTED',
    title: 'Welcome to Product Design & Growth',
    message: 'Your membership in Product Design & Growth is active.',
    read: true,
    data: { teamId: designTeam.id },
  });

  await ensureNotification({
    userId: engManager.id,
    type: 'TEAM_INVITATION_ACCEPTED',
    title: 'Invitation accepted',
    message: `${primaryMember.fullName} accepted your invitation to ${platformTeam.name}.`,
    read: false,
    data: { teamId: platformTeam.id, userId: primaryMember.id },
  });

  await ensureNotification({
    userId: engManager.id,
    type: 'TEAM_INVITATION_ACCEPTED',
    title: 'Invitation accepted',
    message: `${sara.fullName} accepted your invitation to ${platformTeam.name}.`,
    read: false,
    data: { teamId: platformTeam.id, userId: sara.id },
  });

  await ensureNotification({
    userId: designManager.id,
    type: 'TEAM_INVITATION_REJECTED',
    title: 'Invitation declined',
    message: `${omar.fullName} declined the invitation to ${designTeam.name}.`,
    read: false,
    data: { teamId: designTeam.id, userId: omar.id },
  });

  await ensureNotification({
    userId: admin.id,
    type: 'TEAM_INVITATION_ACCEPTED',
    title: 'Workspace health & onboarding ready',
    message:
      'All core engineering, design, and cloud reliability teams have been provisioned.',
    read: false,
    data: { teamId: platformTeam.id },
  });

  // Summary counts
  const [
    rolesCount,
    permsCount,
    usersCount,
    teamsCount,
    projectsCount,
    tasksCount,
    commentsCount,
    activitiesCount,
    invitationsCount,
    notificationsCount,
  ] = await Promise.all([
    prisma.role.count(),
    prisma.permission.count(),
    prisma.user.count(),
    prisma.team.count(),
    prisma.project.count(),
    prisma.task.count(),
    prisma.taskComment.count(),
    prisma.taskActivity.count(),
    prisma.teamInvitation.count(),
    prisma.notification.count(),
  ]);

  console.log('\nFlowNest workspace seeded successfully!\n');
  console.table({
    Roles: rolesCount,
    Permissions: permsCount,
    Users: usersCount,
    Teams: teamsCount,
    Projects: projectsCount,
    TasksAndSubtasks: tasksCount,
    TaskComments: commentsCount,
    TaskActivities: activitiesCount,
    TeamInvitations: invitationsCount,
    Notifications: notificationsCount,
  });

  console.log('\nTest Accounts (ready to sign in):');
  console.table(
    USER_SPECS.map((s) => ({
      Role: s.roleName,
      Name: s.fullName,
      Email: s.email,
      Password: s.password,
      Status: s.isActive ? 'Active' : 'Inactive',
    })),
  );
}

main()
  .catch((error) => {
    console.error('Workspace seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
