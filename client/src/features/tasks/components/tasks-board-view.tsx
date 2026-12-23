"use client";

import {
  useMemo,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import {
  Check,
  CheckSquare,
  FolderKanban,
  GripVertical,
  MoreHorizontal,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/layouts/page-container";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { useTeamProjects } from "@/features/projects/hooks/use-projects";
import {
  useMyTeams,
  useTeamDetail,
  useUpdateTeamSections,
} from "@/features/teams/hooks/use-teams";
import { useDebounce } from "@/hooks/use-debounce";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { APP_ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
import {
  DEFAULT_BOARD_SECTIONS,
  formatTaskStatus,
  isCancelledTaskStatus,
  isCompletedTaskStatus,
  type TaskPriority,
} from "@/types/common";
import { tasksApi } from "../api/tasks.api";
import { useUpdateTask } from "../hooks/use-tasks";
import type { TaskRecord } from "../types/tasks.types";
import { TaskFormDialog } from "./task-form-dialog";

const COLUMN_PALETTE = [
  { dotClass: "bg-slate-400", headerBgClass: "border-t-slate-400" },
  { dotClass: "bg-sky-500", headerBgClass: "border-t-sky-500" },
  { dotClass: "bg-amber-500", headerBgClass: "border-t-amber-500" },
  { dotClass: "bg-violet-500", headerBgClass: "border-t-violet-500" },
  { dotClass: "bg-indigo-500", headerBgClass: "border-t-indigo-500" },
  { dotClass: "bg-teal-500", headerBgClass: "border-t-teal-500" },
] as const;

function getSectionAccent(section: string, index: number, allSections: string[]) {
  if (isCancelledTaskStatus(section)) {
    return { dotClass: "bg-rose-400", headerBgClass: "border-t-rose-400" };
  }
  if (isCompletedTaskStatus(section, allSections)) {
    return {
      dotClass: "bg-emerald-500",
      headerBgClass: "border-t-emerald-500",
    };
  }
  return COLUMN_PALETTE[index % COLUMN_PALETTE.length];
}

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

const PRIORITY_OPTIONS: Array<{ value: TaskPriority | "ALL"; label: string }> = [
  { value: "ALL", label: "All Priorities" },
  { value: "URGENT", label: "Urgent" },
  { value: "HIGH", label: "High" },
  { value: "MEDIUM", label: "Medium" },
  { value: "LOW", label: "Low" },
];

export function TasksBoardView() {
  const { data: user } = useCurrentUser();
  const { can, isAdmin, isManager } = usePermissions(user);

  const canReadTeams = can(PERMISSIONS.TEAMS_READ);
  const canReadTasks = can(PERMISSIONS.TASKS_READ);
  const canCreateTask = can(PERMISSIONS.TASKS_CREATE);

  const teamsQuery = useMyTeams(canReadTeams);
  const updateTaskMutation = useUpdateTask();
  const updateSectionsMutation = useUpdateTeamSections();

  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);

  const [selectedTeamId, setSelectedTeamId] = useState<number>(0);
  const [selectedProjectValue, setSelectedProjectValue] =
    useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "ALL">(
    "ALL",
  );
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 200);

  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newSectionInput, setNewSectionInput] = useState("");
  const [addingSection, setAddingSection] = useState(false);

  const activeTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) ?? teams[0] ?? null,
    [teams, selectedTeamId],
  );

  const activeTeamId = activeTeam?.id ?? 0;
  const teamDetailQuery = useTeamDetail(activeTeamId);
  const projectsQuery = useTeamProjects(activeTeamId);
  const projects = useMemo(
    () => projectsQuery.data ?? [],
    [projectsQuery.data],
  );

  const scopedProjects = useMemo(() => {
    if (selectedProjectValue === "ALL") return projects;
    const pid = Number(selectedProjectValue);
    return projects.filter((p) => p.id === pid);
  }, [projects, selectedProjectValue]);

  const taskQueries = useQueries({
    queries: scopedProjects.map((project) => ({
      queryKey: QUERY_KEYS.tasks.byProject(activeTeamId, project.id),
      queryFn: () => tasksApi.listByProject(activeTeamId, project.id),
      enabled: activeTeamId > 0 && canReadTasks,
    })),
  });

  const allTasks = useMemo(
    () => taskQueries.flatMap((q) => q.data ?? []),
    [taskQueries],
  );

  const configuredSections = useMemo(() => {
    const raw =
      teamDetailQuery.data?.boardSections ?? activeTeam?.boardSections ?? [];
    return raw.length > 0 ? raw : [...DEFAULT_BOARD_SECTIONS];
  }, [teamDetailQuery.data?.boardSections, activeTeam?.boardSections]);

  // Dynamic sections defined by the team manager (+ any orphan status if old tasks exist)
  const boardSections = useMemo(() => {
    const list = [...configuredSections];
    const lowerSet = new Set(list.map((s) => s.toLowerCase()));
    for (const task of allTasks) {
      const display = formatTaskStatus(task.status);
      if (!lowerSet.has(display.toLowerCase())) {
        lowerSet.add(display.toLowerCase());
        list.push(display);
      }
    }
    return list;
  }, [configuredSections, allTasks]);

  const isTeamManager =
    isAdmin || Boolean(isManager && activeTeam && activeTeam.managerId === user?.id);

  const projectNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const project of projects) {
      map.set(project.id, project.name);
    }
    return map;
  }, [projects]);

  const currentUserId = user?.id;

  const boardMembers = useMemo(() => {
    const map = new Map<
      number,
      {
        id: number;
        fullName: string;
        email?: string;
        avatarUrl?: string | null;
        isManager?: boolean;
      }
    >();

    const managerSource = teamDetailQuery.data?.manager ?? activeTeam?.manager;
    if (managerSource) {
      map.set(managerSource.id, {
        id: managerSource.id,
        fullName: managerSource.fullName,
        email: managerSource.email,
        avatarUrl: managerSource.avatarUrl,
        isManager: true,
      });
    }

    for (const member of teamDetailQuery.data?.members ?? []) {
      const existing = map.get(member.user.id);
      map.set(member.user.id, {
        id: member.user.id,
        fullName: member.user.fullName,
        email: member.user.email,
        avatarUrl: member.user.avatarUrl ?? existing?.avatarUrl,
        isManager: existing?.isManager ?? false,
      });
    }

    for (const task of allTasks) {
      if (task.assignee && !map.has(task.assignee.id)) {
        map.set(task.assignee.id, {
          id: task.assignee.id,
          fullName: task.assignee.fullName,
          email: task.assignee.email,
          avatarUrl: task.assignee.avatarUrl,
          isManager: false,
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (currentUserId) {
        if (a.id === currentUserId) return -1;
        if (b.id === currentUserId) return 1;
      }
      if (a.isManager && !b.isManager) return -1;
      if (!a.isManager && b.isManager) return 1;
      return a.fullName.localeCompare(b.fullName);
    });

    return list;
  }, [
    activeTeam?.manager,
    allTasks,
    currentUserId,
    teamDetailQuery.data?.manager,
    teamDetailQuery.data?.members,
  ]);

  const memberTaskCountMap = useMemo(() => {
    const counts = new Map<number, number>();
    for (const task of allTasks) {
      if (task.assigneeId) {
        counts.set(task.assigneeId, (counts.get(task.assigneeId) ?? 0) + 1);
      }
    }
    return counts;
  }, [allTasks]);

  const filteredTasks = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return allTasks.filter((task) => {
      if (
        selectedAssigneeIds.length > 0 &&
        (!task.assigneeId || !selectedAssigneeIds.includes(task.assigneeId))
      ) {
        return false;
      }
      if (priorityFilter !== "ALL" && task.priority !== priorityFilter) {
        return false;
      }
      if (q) {
        const matchesTitle = task.title.toLowerCase().includes(q);
        const matchesKey = `task-${task.id}`.includes(q);
        const matchesFeature = (task.feature ?? "").toLowerCase().includes(q);
        const matchesLabel = task.labels.some((lbl) =>
          lbl.toLowerCase().includes(q),
        );
        if (!matchesTitle && !matchesKey && !matchesFeature && !matchesLabel) {
          return false;
        }
      }
      return true;
    });
  }, [allTasks, debouncedSearch, priorityFilter, selectedAssigneeIds]);

  const tasksBySection = useMemo(() => {
    const grouped = new Map<string, TaskRecord[]>();
    for (const section of boardSections) {
      grouped.set(section, []);
    }

    for (const task of filteredTasks) {
      const display = formatTaskStatus(task.status);
      const matchedSection =
        boardSections.find(
          (sec) => sec.toLowerCase() === display.toLowerCase(),
        ) ?? boardSections[0];
      if (matchedSection) {
        grouped.get(matchedSection)?.push(task);
      }
    }
    return grouped;
  }, [boardSections, filteredTasks]);

  if (teamsQuery.isLoading) {
    return (
      <PageContainer
        title="Board"
        description="Organize, track, and move tasks across workflow stages."
      >
        <LoadingState variant="cards" count={4} />
      </PageContainer>
    );
  }

  if (teamsQuery.isError) {
    return (
      <PageContainer
        title="Board"
        description="Organize, track, and move tasks across workflow stages."
      >
        <ErrorState
          message={getApiErrorMessage(teamsQuery.error)}
          isNoResponse={isNoResponseError(teamsQuery.error)}
          onRetry={() => teamsQuery.refetch()}
        />
      </PageContainer>
    );
  }

  if (teams.length === 0 || !activeTeam) {
    const canCreateTeam =
      (isAdmin || isManager) && can(PERMISSIONS.TEAMS_CREATE);
    return (
      <PageContainer
        title="Board"
        description="Organize, track, and move tasks across workflow stages."
      >
        <EmptyState
          title="No team boards yet"
          description={
            canCreateTeam
              ? "Create a team and define its custom board sections to start organizing tasks."
              : "Join a team to view and collaborate on its Kanban board."
          }
          action={
            canCreateTeam ? (
              <Link href={APP_ROUTES.teams.create}>
                <Button size="sm">
                  <Plus className="size-4" />
                  <span>Create Team &amp; Sections</span>
                </Button>
              </Link>
            ) : undefined
          }
        />
      </PageContainer>
    );
  }

  const targetCreateProject =
    selectedProjectValue !== "ALL"
      ? (projects.find((p) => p.id === Number(selectedProjectValue)) ??
        projects[0])
      : (projects.find((p) => p.status === "active") ?? projects[0]);

  async function handleStatusChange(task: TaskRecord, targetSection: string) {
    if (
      formatTaskStatus(task.status).toLowerCase() ===
      targetSection.toLowerCase()
    ) {
      return;
    }
    if (!isTeamManager) {
      toast.error("Only the team manager or an administrator can move tasks");
      return;
    }

    try {
      await updateTaskMutation.mutateAsync({
        taskId: task.id,
        payload: { status: targetSection },
      });
      toast.success(`Moved "${task.title}" to ${targetSection}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleAddNewSection() {
    const trimmed = newSectionInput.trim();
    if (!trimmed || !activeTeam) return;
    if (
      configuredSections.some(
        (sec) => sec.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      toast.error(`"${trimmed}" already exists on this board`);
      return;
    }

    try {
      await updateSectionsMutation.mutateAsync({
        teamId: activeTeam.id,
        payload: { boardSections: [...configuredSections, trimmed] },
      });
      setNewSectionInput("");
      setAddingSection(false);
      toast.success(`Added "${trimmed}" section`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  function onSectionInputKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      void handleAddNewSection();
    } else if (e.key === "Escape") {
      setAddingSection(false);
      setNewSectionInput("");
    }
  }

  function onCardDragStart(e: DragEvent<HTMLDivElement>, task: TaskRecord) {
    setDraggingTaskId(task.id);
    e.dataTransfer.setData("text/plain", String(task.id));
    e.dataTransfer.effectAllowed = "move";
  }

  function onCardDragEnd() {
    setDraggingTaskId(null);
    setDragOverSection(null);
  }

  function onColumnDragOver(e: DragEvent<HTMLDivElement>, section: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverSection !== section) {
      setDragOverSection(section);
    }
  }

  function onColumnDrop(e: DragEvent<HTMLDivElement>, targetSection: string) {
    e.preventDefault();
    const rawId = e.dataTransfer.getData("text/plain");
    const taskId = Number(rawId || draggingTaskId);
    setDraggingTaskId(null);
    setDragOverSection(null);

    if (!taskId) return;
    const task = allTasks.find((t) => t.id === taskId);
    if (task) {
      void handleStatusChange(task, targetSection);
    }
  }

  const selectedProjectLabel =
    selectedProjectValue === "ALL"
      ? `All Team Projects (${projects.length})`
      : (projects.find((p) => String(p.id) === selectedProjectValue)?.name ??
        "Select Project");

  const selectedPriorityLabel =
    PRIORITY_OPTIONS.find((opt) => opt.value === priorityFilter)?.label ??
    "All Priorities";

  function toggleAssigneeFilter(memberId: number) {
    setSelectedAssigneeIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  }

  const hasMemberOverflow = boardMembers.length > 4;
  const visibleMembers = hasMemberOverflow
    ? boardMembers.slice(0, 3)
    : boardMembers;
  const overflowMembers = hasMemberOverflow ? boardMembers.slice(3) : [];
  const selectedOverflowCount = overflowMembers.filter((m) =>
    selectedAssigneeIds.includes(m.id),
  ).length;

  const headerAction =
    projects.length === 0 ? (
      <Link href={APP_ROUTES.teams.detail(activeTeam.id)}>
        <Button size="sm" variant="outline">
          <FolderKanban className="size-4" />
          <span>Add Project</span>
        </Button>
      </Link>
    ) : canCreateTask && targetCreateProject ? (
      <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
        <Plus className="size-4" />
        <span>New Task</span>
      </Button>
    ) : undefined;

  return (
    <PageContainer
      title="Board"
      description="Organize, track, and move tasks across workflow stages."
      actions={headerAction}
    >
      <div className="space-y-5">
        {/* Board Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Team Selector (determines dynamic board sections) */}
            <Select
              value={String(activeTeam.id)}
              onValueChange={(val) => {
                if (val) {
                  setSelectedTeamId(Number(val));
                  setSelectedProjectValue("ALL");
                  setSelectedAssigneeIds([]);
                }
              }}
            >
              <SelectTrigger className="w-48">
                <Users className="size-3.5 text-primary" />
                <SelectValue>{activeTeam.name}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {teams.map((team) => (
                  <SelectItem key={team.id} value={String(team.id)}>
                    {team.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Project Filter within Team */}
            <Select
              value={selectedProjectValue}
              onValueChange={(val) => {
                if (val) setSelectedProjectValue(val);
              }}
            >
              <SelectTrigger className="w-52">
                <SelectValue>{selectedProjectLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  All Team Projects ({projects.length})
                </SelectItem>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={String(project.id)}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                className="w-48 pl-9"
              />
            </div>

            <Select
              value={priorityFilter}
              onValueChange={(val) => {
                if (val) setPriorityFilter(val as TaskPriority | "ALL");
              }}
            >
              <SelectTrigger className="w-36">
                <SelectValue>{selectedPriorityLabel}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {PRIORITY_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Jira-style Member Head Avatar Filter */}
            {boardMembers.length > 0 && (
              <div className="flex items-center gap-2 pl-1">
                <div
                  className="flex items-center -space-x-2"
                  role="group"
                  aria-label="Filter tasks by project member"
                >
                  {visibleMembers.map((member) => {
                    const isSelected = selectedAssigneeIds.includes(member.id);
                    const isDimmed =
                      selectedAssigneeIds.length > 0 && !isSelected;
                    const label = `${member.fullName}${
                      member.id === currentUserId ? " (You)" : ""
                    }`;

                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => toggleAssigneeFilter(member.id)}
                        title={label}
                        aria-label={`Filter by ${label}`}
                        aria-pressed={isSelected}
                        className={cn(
                          "group/head relative rounded-full ring-2 ring-card transition-all duration-150 hover:z-20 hover:-translate-y-0.5 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                          isSelected &&
                            "z-10 scale-105 ring-2 ring-primary ring-offset-2 ring-offset-card",
                          isDimmed && "opacity-55 hover:opacity-100",
                        )}
                      >
                        <UserAvatar
                          fullName={member.fullName}
                          email={member.email}
                          avatarUrl={member.avatarUrl}
                          size="default"
                        />
                        <span className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2 py-0.5 text-[11px] font-medium text-background opacity-0 shadow-sm transition-opacity group-hover/head:opacity-100">
                          {label}
                        </span>
                        {isSelected && (
                          <span className="absolute -right-0.5 -bottom-0.5 flex size-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                            <Check className="size-2.5 stroke-[3]" />
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {hasMemberOverflow && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <button
                            type="button"
                            aria-label={`View all ${boardMembers.length} project members`}
                            title={`All project members (${boardMembers.length})`}
                            className={cn(
                              "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground ring-2 ring-card transition-all duration-150 hover:z-20 hover:-translate-y-0.5 hover:bg-accent focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                              selectedOverflowCount > 0 &&
                                "z-10 bg-primary text-primary-foreground ring-2 ring-primary ring-offset-2 ring-offset-card hover:bg-primary/90",
                            )}
                          />
                        }
                      >
                        +{overflowMembers.length}
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start" className="w-68">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className="flex items-center justify-between">
                            <span>
                              Project Members ({boardMembers.length})
                            </span>
                            {selectedAssigneeIds.length > 0 && (
                              <span className="text-[11px] font-semibold text-primary">
                                {selectedAssigneeIds.length} selected
                              </span>
                            )}
                          </DropdownMenuLabel>
                          {boardMembers.map((member) => {
                            const isChecked = selectedAssigneeIds.includes(
                              member.id,
                            );
                            const taskCount =
                              memberTaskCountMap.get(member.id) ?? 0;

                            return (
                              <DropdownMenuCheckboxItem
                                key={member.id}
                                checked={isChecked}
                                closeOnClick={false}
                                onCheckedChange={() =>
                                  toggleAssigneeFilter(member.id)
                                }
                              >
                                <UserAvatar
                                  fullName={member.fullName}
                                  email={member.email}
                                  avatarUrl={member.avatarUrl}
                                  size="sm"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-xs font-semibold text-foreground">
                                    {member.fullName}
                                    {member.id === currentUserId ? " (You)" : ""}
                                  </p>
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {member.isManager
                                      ? "Team Manager"
                                      : (member.email ?? "Member")}
                                  </p>
                                </div>
                                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                  {taskCount}
                                </span>
                              </DropdownMenuCheckboxItem>
                            );
                          })}
                        </DropdownMenuGroup>
                        {selectedAssigneeIds.length > 0 && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setSelectedAssigneeIds([])}
                              className="justify-center text-xs font-semibold text-muted-foreground"
                            >
                              Clear member filter
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>

                {selectedAssigneeIds.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setSelectedAssigneeIds([])}
                    className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                    <span>Clear</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>

      {projects.length === 0 ? (
        <EmptyState
          title={`No projects in ${activeTeam.name} yet`}
          description="This team's dynamic board sections are ready. Create a project in this team to start adding tasks to the board."
          action={
            <Link href={APP_ROUTES.teams.detail(activeTeam.id)}>
              <Button size="sm">
                <FolderKanban className="size-4" />
                <span>Open {activeTeam.name}</span>
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="flex items-start gap-4 overflow-x-auto pb-4">
          {boardSections.map((section, index) => {
            const columnTasks = tasksBySection.get(section) ?? [];
            const isDropTarget = dragOverSection === section;
            const accent = getSectionAccent(section, index, boardSections);

            return (
              <div
                key={section}
                onDragOver={(e) => onColumnDragOver(e, section)}
                onDragLeave={() => {
                  if (dragOverSection === section) setDragOverSection(null);
                }}
                onDrop={(e) => onColumnDrop(e, section)}
                className={cn(
                  "flex min-h-[520px] w-72 shrink-0 flex-col rounded-3xl border border-t-4 bg-muted/25 transition-colors",
                  accent.headerBgClass,
                  isDropTarget && "bg-primary/[0.06] ring-2 ring-primary/35",
                )}
              >
                {/* Dynamic Section Header */}
                <div className="flex items-center justify-between px-4 py-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={cn(
                        "size-2.5 shrink-0 rounded-full",
                        accent.dotClass,
                      )}
                    />
                    <h2 className="truncate text-xs font-bold tracking-wider uppercase text-foreground">
                      {section}
                    </h2>
                    <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-semibold text-muted-foreground ring-1 ring-border">
                      {columnTasks.length}
                    </span>
                  </div>
                </div>

                {/* Section Task Cards */}
                <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-3">
                  {columnTasks.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-2xl border border-dashed border-border/70 p-4 text-center text-xs text-muted-foreground">
                      No tasks in {section}
                    </div>
                  ) : (
                    columnTasks.map((task) => {
                      const subTotal = task.subTasks?.length ?? 0;
                      const subDone =
                        task.subTasks?.filter((s) =>
                          isCompletedTaskStatus(s.status, boardSections),
                        ).length ?? 0;
                      const projectName = projectNameMap.get(task.projectId);

                      return (
                        <div
                          key={task.id}
                          draggable={isTeamManager}
                          onDragStart={(e) => onCardDragStart(e, task)}
                          onDragEnd={onCardDragEnd}
                          className={cn(
                            "group rounded-2xl border bg-card p-3.5 shadow-2xs transition-all hover:border-primary/35 hover:shadow-sm",
                            isTeamManager &&
                              "cursor-grab active:cursor-grabbing",
                            draggingTaskId === task.id && "opacity-45",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isTeamManager && (
                                <GripVertical className="size-3.5 shrink-0 text-muted-foreground/50 group-hover:text-muted-foreground" />
                              )}
                              <span className="text-[11px] font-semibold text-muted-foreground">
                                TASK-{task.id}
                              </span>
                              {selectedProjectValue === "ALL" &&
                                projectName && (
                                  <span className="truncate rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    {projectName}
                                  </span>
                                )}
                            </div>

                            {isTeamManager && (
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      variant="ghost"
                                      size="icon-xs"
                                      aria-label="Move task section"
                                    />
                                  }
                                >
                                  <MoreHorizontal className="size-3.5" />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  {boardSections
                                    .filter(
                                      (sec) =>
                                        sec.toLowerCase() !==
                                        section.toLowerCase(),
                                    )
                                    .map((targetSec, targetIdx) => {
                                      const targetAccent = getSectionAccent(
                                        targetSec,
                                        targetIdx,
                                        boardSections,
                                      );
                                      return (
                                        <DropdownMenuItem
                                          key={targetSec}
                                          onClick={() =>
                                            void handleStatusChange(
                                              task,
                                              targetSec,
                                            )
                                          }
                                        >
                                          <span
                                            className={cn(
                                              "size-2 rounded-full",
                                              targetAccent.dotClass,
                                            )}
                                          />
                                          <span>Move to {targetSec}</span>
                                        </DropdownMenuItem>
                                      );
                                    })}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>

                          <Link
                            href={APP_ROUTES.tasks.detail(task.id)}
                            className="mt-2 block text-sm font-semibold leading-snug hover:text-primary hover:underline"
                          >
                            {task.title}
                          </Link>

                          {(task.feature || task.labels.length > 0) && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {task.feature && (
                                <span className="rounded-md border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium">
                                  {task.feature}
                                </span>
                              )}
                              {task.labels.slice(0, 2).map((lbl) => (
                                <span
                                  key={lbl}
                                  className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                                >
                                  #{lbl}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-2.5">
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  task.priority === "URGENT" ||
                                  task.priority === "HIGH"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="text-[10px]"
                              >
                                {PRIORITY_LABELS[task.priority]}
                              </Badge>

                              {subTotal > 0 && (
                                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                  <CheckSquare className="size-3" />
                                  {subDone}/{subTotal}
                                </span>
                              )}
                            </div>

                            {task.assignee ? (
                              <div
                                className="flex items-center gap-1.5"
                                title={task.assignee.fullName}
                              >
                                <UserAvatar
                                  fullName={task.assignee.fullName}
                                  email={task.assignee.email}
                                  avatarUrl={task.assignee.avatarUrl}
                                  size="sm"
                                />
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">
                                Unassigned
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}

          {/* Inline "+ Add Section" Column for Team Manager / Admin */}
          {isTeamManager && (
            <div className="w-72 shrink-0">
              {addingSection ? (
                <div className="space-y-2.5 rounded-3xl border bg-card p-3.5 shadow-xs">
                  <Input
                    autoFocus
                    value={newSectionInput}
                    onChange={(e) => setNewSectionInput(e.target.value)}
                    onKeyDown={onSectionInputKeyDown}
                    placeholder="Section title (e.g. QA Review)"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="xs"
                      disabled={
                        !newSectionInput.trim() ||
                        updateSectionsMutation.isPending
                      }
                      onClick={() => void handleAddNewSection()}
                    >
                      Add Section
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setAddingSection(false);
                        setNewSectionInput("");
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingSection(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-3xl border border-dashed bg-muted/20 px-4 py-3.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/[0.04] hover:text-primary"
                >
                  <Plus className="size-4" />
                  <span>Add Section</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {targetCreateProject && (
        <TaskFormDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          teamId={activeTeam.id}
          projectId={targetCreateProject.id}
          team={teamDetailQuery.data}
        />
      )}
      </div>
    </PageContainer>
  );
}
