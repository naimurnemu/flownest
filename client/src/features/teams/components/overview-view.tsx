'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useQueries } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  FolderCheck,
  KeyRound,
  ListTodo,
  Plus,
  Shield,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useCurrentUser } from '@/features/auth/hooks/use-auth';
import {
  useMyInvitations,
  useRespondInvitation,
} from '@/features/invitations/hooks/use-invitations';
import { projectsApi } from '@/features/projects/api/projects.api';
import { tasksApi } from '@/features/tasks/api/tasks.api';
import { usePermissions } from '@/hooks/use-permissions';
import { getApiErrorMessage } from '@/lib/api/api-error';
import { PERMISSIONS } from '@/lib/auth/permissions';
import { QUERY_KEYS } from '@/lib/constants/query-keys';
import { APP_ROUTES } from '@/lib/constants/routes';
import { cn } from '@/lib/utils/cn';
import {
  isCancelledTaskStatus,
  isCompletedTaskStatus,
  type InvitationAction,
} from '@/types/common';
import { useMyTeams } from '../hooks/use-teams';
import { TeamsListView } from './teams-list-view';

interface StatusActionButtonProps {
  href: string;
  children: ReactNode;
  strokeClassName: string;
  hoverTextClassName: string;
}

function StatusActionButton({
  href,
  children,
  strokeClassName,
  hoverTextClassName,
}: StatusActionButtonProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group/btn relative inline-flex h-9 items-center gap-2 rounded-xl border-0 border-foreground/10 bg-background/85 px-4 text-xs font-semibold text-foreground backdrop-blur-sm transition-all duration-300 hover:bg-background dark:border-white/10 dark:bg-background/55 dark:hover:bg-background/85',
        hoverTextClassName,
      )}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px size-[calc(100%+2px)] overflow-visible"
      >
        <rect
          x="0.75"
          y="0.75"
          rx="11.5"
          pathLength={100}
          fill="none"
          strokeWidth="1.75"
          strokeLinecap="round"
          className={cn(
            'w-[calc(100%-1.5px)] h-[calc(100%-1.5px)] opacity-0 [stroke-dasharray:0_100] [stroke-dashoffset:-37] transition-[stroke-dasharray,opacity] duration-900 ease-in-out group-hover/btn:opacity-100 group-hover/btn:[stroke-dasharray:100_0]',
            strokeClassName,
          )}
        />
      </svg>
      <span className="relative z-10">{children}</span>
      <ArrowRight className="relative z-10 size-3.5 shrink-0 transition-transform duration-300 ease-out group-hover/btn:translate-x-1" />
    </Link>
  );
}

export function OverviewView() {
  const { data: user } = useCurrentUser();
  const { can, isAdmin, isManager } = usePermissions(user);

  const canReadTeams = can(PERMISSIONS.TEAMS_READ);
  const canReadProjects = can(PERMISSIONS.PROJECTS_READ);
  const canReadTasks = can(PERMISSIONS.TASKS_READ);
  const canReadUsers = can(PERMISSIONS.USERS_READ);
  const canManageRoles = can(PERMISSIONS.ROLES_MANAGE);
  const canCreateTeam = (isAdmin || isManager) && can(PERMISSIONS.TEAMS_CREATE);

  const teamsQuery = useMyTeams(canReadTeams);
  const invitationsQuery = useMyInvitations(canReadTeams);
  const respondMutation = useRespondInvitation();

  const teams = teamsQuery.data ?? [];

  const projectQueries = useQueries({
    queries: teams.map((team) => ({
      queryKey: QUERY_KEYS.projects.byTeam(team.id),
      queryFn: () => projectsApi.listByTeam(team.id),
      enabled: canReadTeams && canReadProjects,
    })),
  });

  const allProjects = projectQueries.flatMap((q) => q.data ?? []);
  const completedProjects = allProjects.filter((p) => p.status === 'completed');
  const activeProjects = allProjects.filter((p) => p.status === 'active');

  const taskQueries = useQueries({
    queries: allProjects.map((project) => ({
      queryKey: QUERY_KEYS.tasks.byProject(project.teamId, project.id),
      queryFn: () => tasksApi.listByProject(project.teamId, project.id),
      enabled: canReadTeams && canReadTasks,
    })),
  });

  const allTasks = taskQueries.flatMap((q) =>
    (q.data ?? []).flatMap((task) => [task, ...(task.subTasks ?? [])]),
  );

  const myScopedTasks = allTasks.filter((task) => {
    if (!user?.id || isAdmin || isManager) return true;
    return task.assigneeId === user.id || task.creatorId === user.id;
  });

  const teamSectionsMap = new Map(
    teams.map((t) => [t.id, t.boardSections ?? []]),
  );

  const runningTasks = myScopedTasks.filter((task) => {
    const sections = teamSectionsMap.get(task.teamId);
    return (
      !isCancelledTaskStatus(task.status) &&
      !isCompletedTaskStatus(task.status, sections)
    );
  });
  const completedTasksCount = myScopedTasks.filter((task) =>
    isCompletedTaskStatus(task.status, teamSectionsMap.get(task.teamId)),
  ).length;

  const isProjectsLoading =
    teamsQuery.isLoading || projectQueries.some((q) => q.isLoading);
  const isTasksLoading =
    isProjectsLoading || taskQueries.some((q) => q.isLoading);

  const pendingInvitations =
    invitationsQuery.data?.filter((inv) => inv.status === 'PENDING') ?? [];

  const targetTaskProject =
    (runningTasks[0]
      ? allProjects.find((p) => p.id === runningTasks[0].projectId)
      : undefined) ??
    activeProjects[0] ??
    allProjects[0];

  const runningTasksHref = targetTaskProject
    ? APP_ROUTES.projects.tasks(targetTaskProject.id)
    : APP_ROUTES.teams.list;

  const targetCompletedProject = completedProjects[0] ?? allProjects[0];
  const completedProjectsHref = targetCompletedProject
    ? APP_ROUTES.projects.detail(targetCompletedProject.id)
    : teams[0]
      ? APP_ROUTES.teams.detail(teams[0].id)
      : APP_ROUTES.teams.list;

  async function handleRespond(invitationId: number, action: InvitationAction) {
    try {
      const res = await respondMutation.mutateAsync({ invitationId, action });
      toast.success(res.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-8">
      {canReadTeams && (
        <div className="grid gap-5 sm:grid-cols-3">
          {/* 1. My Teams */}
          <Card className="relative overflow-hidden border border-primary/15 bg-linear-to-br from-primary/9 via-card to-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md dark:from-primary/16">
            {/* <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-primary/15 blur-2xl" /> */}
            <Users className="pointer-events-none absolute right-4 bottom-12 size-20 text-primary/5 transition-transform duration-500 group-hover/card:scale-110" />

            <CardHeader className="relative flex flex-row items-start justify-between gap-4 pb-1">
              <div className="space-y-1">
                <CardDescription className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                  My Teams
                </CardDescription>
                <CardTitle className="font-heading text-4xl font-bold tracking-tight">
                  {teamsQuery.isLoading ? (
                    <Skeleton className="h-10 w-14" />
                  ) : (
                    teams.length
                  )}
                </CardTitle>
              </div>
            </CardHeader>

            <CardContent className="relative pt-0">
              <p className="text-xs text-muted-foreground">
                {teams.length === 1
                  ? '1 active workspace team joined'
                  : `${teams.length} active workspace teams joined`}
              </p>
            </CardContent>

            <CardFooter className="relative mt-auto pt-1">
              <StatusActionButton
                href={APP_ROUTES.teams.list}
                strokeClassName="stroke-primary"
                hoverTextClassName="hover:text-primary"
              >
                View all teams
              </StatusActionButton>
            </CardFooter>
          </Card>

          {/* 2. My Running Tasks */}
          <Card className="relative overflow-hidden border border-sky-500/15 bg-linear-to-br from-sky-500/9 via-card to-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-500/35 hover:shadow-md dark:from-sky-500/16">
            <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-sky-500/15 blur-2xl" />
            <ListTodo className="pointer-events-none absolute right-4 bottom-12 size-20 text-sky-500/5 transition-transform duration-500 group-hover/card:scale-110" />

            <CardHeader className="relative flex flex-row items-start justify-between gap-4 pb-1">
              <div className="space-y-1">
                <CardDescription className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                  My Running Tasks
                </CardDescription>
                <CardTitle className="font-heading text-4xl font-bold tracking-tight">
                  {isTasksLoading ? (
                    <Skeleton className="h-10 w-14" />
                  ) : (
                    runningTasks.length
                  )}
                </CardTitle>
              </div>
            </CardHeader>

            <CardContent className="relative pt-0">
              <p className="text-xs text-muted-foreground">
                {runningTasks.length === 0
                  ? 'No active tasks in your queue right now'
                  : `${runningTasks.length} active across board sections · ${completedTasksCount} completed`}
              </p>
            </CardContent>

            <CardFooter className="relative mt-auto pt-1">
              <StatusActionButton
                href={runningTasksHref}
                strokeClassName="stroke-sky-500"
                hoverTextClassName="hover:text-sky-600 dark:hover:text-sky-400"
              >
                View running tasks
              </StatusActionButton>
            </CardFooter>
          </Card>

          {/* 3. My Completed Projects */}
          <Card className="relative overflow-hidden border border-emerald-500/15 bg-linear-to-br from-emerald-500/9 via-card to-card shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-emerald-500/35 hover:shadow-md dark:from-emerald-500/16">
            <div className="pointer-events-none absolute -top-10 -right-10 size-36 rounded-full bg-emerald-500/15 blur-2xl" />
            <FolderCheck className="pointer-events-none absolute right-4 bottom-12 size-20 text-emerald-500/5 transition-transform duration-500 group-hover/card:scale-110" />

            <CardHeader className="relative flex flex-row items-start justify-between gap-4 pb-1">
              <div className="space-y-1">
                <CardDescription className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
                  Completed Projects
                </CardDescription>
                <CardTitle className="font-heading text-4xl font-bold tracking-tight">
                  {isProjectsLoading ? (
                    <Skeleton className="h-10 w-14" />
                  ) : (
                    completedProjects.length
                  )}
                </CardTitle>
              </div>
            </CardHeader>

            <CardContent className="relative pt-0">
              <p className="text-xs text-muted-foreground">
                {allProjects.length === 0
                  ? 'Start your first project inside a team'
                  : `${completedProjects.length} of ${allProjects.length} total projects delivered`}
              </p>
            </CardContent>

            <CardFooter className="relative mt-auto pt-1">
              <StatusActionButton
                href={completedProjectsHref}
                strokeClassName="stroke-emerald-500"
                hoverTextClassName="hover:text-emerald-600 dark:hover:text-emerald-400"
              >
                View projects
              </StatusActionButton>
            </CardFooter>
          </Card>
        </div>
      )}

      {(canReadUsers || canManageRoles) && (
        <div className="grid gap-4 sm:grid-cols-3">
          {canReadUsers && (
            <Card>
              <CardHeader>
                <UserCog className="size-16 text-primary" />
              </CardHeader>
              <CardContent>
                <CardTitle className="flex items-center gap-2 text-base">
                  <span>Users Directory</span>
                </CardTitle>
                <CardDescription>
                  Inspect accounts, assign roles, and toggle active status.
                </CardDescription>
              </CardContent>
              <CardAction className="w-full flex justify-end pr-6">
                <Link href={APP_ROUTES.admin.users}>
                  <Button variant="outline" size="sm">
                    <span>Manage Users</span>
                    <ArrowRight className="size-3.5" />
                  </Button>
                </Link>
              </CardAction>
            </Card>
          )}

          {canManageRoles && (
            <>
              <Card>
                <CardHeader>
                  <Shield className="size-16 text-primary" />
                </CardHeader>
                <CardContent>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span>Workspace Roles</span>
                  </CardTitle>
                  <CardDescription>
                    Create custom roles and tailor access for your organization.
                  </CardDescription>
                </CardContent>
                <CardAction className="w-full flex justify-end pr-6">
                  <Link href={APP_ROUTES.admin.roles}>
                    <Button variant="outline" size="sm">
                      <span>Configure Roles</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </CardAction>
              </Card>

              <Card>
                <CardHeader>
                  <KeyRound className="size-16 text-primary" />
                </CardHeader>
                <CardContent>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span>Access Overview</span>
                  </CardTitle>
                  <CardDescription>
                    See every workspace capability and which roles include it.
                  </CardDescription>
                </CardContent>
                <CardAction className="w-full flex justify-end pr-6">
                  <Link href={APP_ROUTES.admin.permissions}>
                    <Button variant="outline" size="sm">
                      <span>View Access</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </Link>
                </CardAction>
              </Card>
            </>
          )}
        </div>
      )}

      {canReadTeams && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Teams</h2>
            <div className="flex items-center gap-2">
              {canCreateTeam && (
                <Link href={APP_ROUTES.teams.create}>
                  <Button size="sm">
                    <Plus className="size-4" />
                    <span>New Team</span>
                  </Button>
                </Link>
              )}
              <Link href={APP_ROUTES.teams.list}>
                <Button variant="outline" size="sm">
                  <span>All Teams</span>
                </Button>
              </Link>
            </div>
          </div>

          <TeamsListView />
        </section>
      )}

      {pendingInvitations.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Pending Team Invitations</h2>
            <Badge>{pendingInvitations.length}</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {pendingInvitations.map((inv) => (
              <Card key={inv.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{inv.team.name}</CardTitle>
                  <CardDescription>
                    Invited by {inv.inviter.fullName} ({inv.inviter.email})
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center gap-2">
                  <Button
                    size="sm"
                    disabled={respondMutation.isPending}
                    onClick={() => handleRespond(inv.id, 'ACCEPT')}
                  >
                    <Check className="size-3.5" />
                    <span>Accept</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={respondMutation.isPending}
                    onClick={() => handleRespond(inv.id, 'REJECT')}
                  >
                    <X className="size-3.5" />
                    <span>Decline</span>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
