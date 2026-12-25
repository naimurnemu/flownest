"use client";

import {
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useQueries } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  Circle,
  Eye,
  Flame,
  FolderKanban,
  GripVertical,
  LayoutList,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Rows3,
  Search,
  Sparkles,
  UserPlus,
  UserX,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PageContainer } from "@/components/layouts/page-container";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import {
  BoardColumnsSkeleton,
  LoadingState,
} from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { TaskCommentsPanel } from "@/features/comments/components/task-comments-panel";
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
import { formatRelativeTime } from "@/lib/utils/format-date";
import {
  DEFAULT_BOARD_SECTIONS,
  formatTaskStatus,
  isCancelledTaskStatus,
  isCompletedTaskStatus,
  type TaskPriority,
} from "@/types/common";
import { tasksApi } from "../api/tasks.api";
import { useQuickCreateTask, useUpdateTask } from "../hooks/use-tasks";
import type { TaskRecord } from "../types/tasks.types";
import { TaskFormDialog } from "./task-form-dialog";

interface BoardMember {
  id: number;
  fullName: string;
  email?: string;
  avatarUrl?: string | null;
  isManager?: boolean;
}

const COLUMN_PALETTE = [
  {
    dotClass: "bg-slate-400",
    headerBgClass: "border-t-slate-400",
    tintClass: "from-slate-500/[0.05]",
  },
  {
    dotClass: "bg-sky-500",
    headerBgClass: "border-t-sky-500",
    tintClass: "from-sky-500/[0.06]",
  },
  {
    dotClass: "bg-amber-500",
    headerBgClass: "border-t-amber-500",
    tintClass: "from-amber-500/[0.06]",
  },
  {
    dotClass: "bg-violet-500",
    headerBgClass: "border-t-violet-500",
    tintClass: "from-violet-500/[0.06]",
  },
  {
    dotClass: "bg-indigo-500",
    headerBgClass: "border-t-indigo-500",
    tintClass: "from-indigo-500/[0.06]",
  },
  {
    dotClass: "bg-teal-500",
    headerBgClass: "border-t-teal-500",
    tintClass: "from-teal-500/[0.06]",
  },
] as const;

function getSectionAccent(
  section: string,
  index: number,
  allSections: string[],
) {
  if (isCancelledTaskStatus(section)) {
    return {
      dotClass: "bg-rose-400",
      headerBgClass: "border-t-rose-400",
      tintClass: "from-rose-500/[0.06]",
    };
  }
  if (isCompletedTaskStatus(section, allSections)) {
    return {
      dotClass: "bg-emerald-500",
      headerBgClass: "border-t-emerald-500",
      tintClass: "from-emerald-500/[0.06]",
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

const PRIORITY_STYLES: Record<
  TaskPriority,
  { pillClass: string; dotClass: string }
> = {
  URGENT: {
    pillClass:
      "border-rose-500/30 bg-rose-500/12 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400",
    dotClass: "bg-rose-500",
  },
  HIGH: {
    pillClass:
      "border-amber-500/30 bg-amber-500/12 text-amber-700 hover:bg-amber-500/20 dark:text-amber-400",
    dotClass: "bg-amber-500",
  },
  MEDIUM: {
    pillClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 hover:bg-sky-500/18 dark:text-sky-400",
    dotClass: "bg-sky-500",
  },
  LOW: {
    pillClass:
      "border-border bg-muted/60 text-muted-foreground hover:bg-muted",
    dotClass: "bg-slate-400",
  },
};

const PRIORITY_LIST: TaskPriority[] = ["URGENT", "HIGH", "MEDIUM", "LOW"];

const PRIORITY_OPTIONS: Array<{ value: TaskPriority | "ALL"; label: string }> =
  [
    { value: "ALL", label: "All Priorities" },
    { value: "URGENT", label: "Urgent" },
    { value: "HIGH", label: "High" },
    { value: "MEDIUM", label: "Medium" },
    { value: "LOW", label: "Low" },
  ];

interface BoardTaskCardProps {
  task: TaskRecord;
  section: string;
  boardSections: string[];
  boardMembers: BoardMember[];
  projectName?: string;
  showProjectBadge: boolean;
  canUpdateTask: boolean;
  compact: boolean;
  isDragging: boolean;
  onDragStart: (e: DragEvent<HTMLDivElement>, task: TaskRecord) => void;
  onDragEnd: () => void;
  onMoveSection: (task: TaskRecord, targetSection: string) => void;
  onChangePriority: (task: TaskRecord, priority: TaskPriority) => void;
  onChangeAssignee: (task: TaskRecord, member: BoardMember | null) => void;
  onLabelClick: (label: string) => void;
  onQuickPeek: (task: TaskRecord) => void;
  onEditFull: (task: TaskRecord) => void;
}

const BoardTaskCard = memo(function BoardTaskCard({
  task,
  section,
  boardSections,
  boardMembers,
  projectName,
  showProjectBadge,
  canUpdateTask,
  compact,
  isDragging,
  onDragStart,
  onDragEnd,
  onMoveSection,
  onChangePriority,
  onChangeAssignee,
  onLabelClick,
  onQuickPeek,
  onEditFull,
}: BoardTaskCardProps) {
  const subTotal = task.subTasks?.length ?? 0;
  const subDone =
    task.subTasks?.filter((s) =>
      isCompletedTaskStatus(s.status, boardSections),
    ).length ?? 0;
  const subPercent = subTotal > 0 ? Math.round((subDone / subTotal) * 100) : 0;
  const pStyle = PRIORITY_STYLES[task.priority] ?? PRIORITY_STYLES.MEDIUM;
  const isDone = isCompletedTaskStatus(task.status, boardSections);
  const isOptimisticTemp = task.id < 0;

  return (
    <div
      draggable={canUpdateTask && !isOptimisticTemp}
      onDragStart={(e) => onDragStart(e, task)}
      onDragEnd={onDragEnd}
      className={cn(
        "group relative rounded-2xl border bg-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
        compact ? "p-2.5" : "p-3.5",
        canUpdateTask && !isOptimisticTemp && "cursor-grab active:cursor-grabbing",
        isDragging && "scale-[0.98] opacity-40 ring-2 ring-primary/40",
        isOptimisticTemp && "opacity-75 ring-1 ring-primary/30",
      )}
    >
      {/* Top Meta Row: Key + Project + Quick Actions */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-1.5">
          {canUpdateTask && (
            <GripVertical className="size-3.5 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-muted-foreground" />
          )}
          <span className="font-mono text-[11px] font-semibold text-muted-foreground">
            {isOptimisticTemp
              ? `TASK-${task.taskNumber}`
              : `TASK-${task.taskNumber ?? task.id}`}
          </span>
          {showProjectBadge && projectName && (
            <span className="truncate rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {projectName}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!isOptimisticTemp && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => onQuickPeek(task)}
              title="Quick peek & subtasks"
              aria-label="Quick peek task"
              className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Eye className="size-3.5 text-muted-foreground" />
            </Button>
          )}

          {canUpdateTask && !isOptimisticTemp && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Task actions"
                  />
                }
              >
                <MoreHorizontal className="size-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => onQuickPeek(task)}>
                  <Eye className="size-3.5" />
                  <span>Quick Peek</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEditFull(task)}>
                  <Pencil className="size-3.5" />
                  <span>Edit Details</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[11px]">
                    Move to Section
                  </DropdownMenuLabel>
                  {boardSections
                    .filter(
                      (sec) => sec.toLowerCase() !== section.toLowerCase(),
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
                          onClick={() => onMoveSection(task, targetSec)}
                        >
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              targetAccent.dotClass,
                            )}
                          />
                          <span className="truncate">{targetSec}</span>
                        </DropdownMenuItem>
                      );
                    })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Task Title */}
      {isOptimisticTemp ? (
        <p className="mt-1.5 text-sm font-semibold leading-snug">{task.title}</p>
      ) : (
        <button
          type="button"
          onClick={() => onQuickPeek(task)}
          className={cn(
            "mt-1.5 block w-full text-left text-sm font-semibold leading-snug transition-colors hover:text-primary",
            isDone && "text-muted-foreground line-through decoration-border",
          )}
        >
          {task.title}
        </button>
      )}

      {/* Description snippet in Detailed density */}
      {!compact && task.description && (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
          {task.description}
        </p>
      )}

      {/* Feature & Interactive Label Chips */}
      {!compact && (task.feature || task.labels.length > 0) && (
        <div className="mt-2 flex flex-wrap gap-1">
          {task.feature && (
            <span className="rounded-md border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-foreground/85">
              {task.feature}
            </span>
          )}
          {task.labels.slice(0, 3).map((lbl) => (
            <button
              key={lbl}
              type="button"
              onClick={() => onLabelClick(lbl)}
              title={`Filter by #${lbl}`}
              className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary transition-colors hover:bg-primary/20"
            >
              #{lbl}
            </button>
          ))}
        </div>
      )}

      {/* Subtask Mini Progress Bar */}
      {subTotal > 0 && (
        <div className="mt-2.5 space-y-1">
          <div className="flex items-center justify-between text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium">
              <CheckSquare className="size-3 text-primary" />
              Subtasks
            </span>
            <span className="font-semibold">
              {subDone}/{subTotal} ({subPercent}%)
            </span>
          </div>
          <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${subPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Footer: 1-Click Priority Picker + Timestamp + 1-Click Assignee Picker */}
      <div
        className={cn(
          "flex items-center justify-between border-t border-border/60",
          compact ? "mt-2 pt-2" : "mt-3 pt-2.5",
        )}
      >
        <div className="flex items-center gap-1.5">
          {canUpdateTask && !isOptimisticTemp ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <button
                    type="button"
                    aria-label="Change priority"
                    title="Click to change priority"
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors",
                      pStyle.pillClass,
                    )}
                  />
                }
              >
                {task.priority === "URGENT" ? (
                  <Flame className="size-2.5 fill-current" />
                ) : (
                  <span
                    className={cn("size-1.5 rounded-full", pStyle.dotClass)}
                  />
                )}
                <span>{PRIORITY_LABELS[task.priority]}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-36">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-[11px]">
                    Set Priority
                  </DropdownMenuLabel>
                  {PRIORITY_LIST.map((pr) => (
                    <DropdownMenuItem
                      key={pr}
                      onClick={() => onChangePriority(task, pr)}
                      className="justify-between text-xs"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "size-2 rounded-full",
                            PRIORITY_STYLES[pr].dotClass,
                          )}
                        />
                        {PRIORITY_LABELS[pr]}
                      </span>
                      {task.priority === pr && <Check className="size-3.5" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                pStyle.pillClass,
              )}
            >
              <span className={cn("size-1.5 rounded-full", pStyle.dotClass)} />
              {PRIORITY_LABELS[task.priority]}
            </span>
          )}

          {!compact && (
            <span className="text-[10px] text-muted-foreground">
              {formatRelativeTime(task.updatedAt || task.createdAt)}
            </span>
          )}
        </div>

        {/* 1-Click Assignee Picker */}
        {canUpdateTask && !isOptimisticTemp ? (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  title={
                    task.assignee
                      ? `Assigned to ${task.assignee.fullName} (click to reassign)`
                      : "Unassigned (click to assign)"
                  }
                  aria-label="Change assignee"
                  className="rounded-full transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                />
              }
            >
              {task.assignee ? (
                <UserAvatar
                  fullName={task.assignee.fullName}
                  email={task.assignee.email}
                  avatarUrl={task.assignee.avatarUrl}
                  size="sm"
                />
              ) : (
                <span className="flex size-6 items-center justify-center rounded-full border border-dashed border-muted-foreground/45 bg-muted/30 text-muted-foreground transition-colors hover:border-primary hover:text-primary">
                  <UserPlus className="size-3" />
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="text-[11px]">
                  Assign Member
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => onChangeAssignee(task, null)}
                  className="justify-between text-xs"
                >
                  <span className="flex items-center gap-2 text-muted-foreground">
                    <UserX className="size-3.5" />
                    Unassigned
                  </span>
                  {!task.assigneeId && <Check className="size-3.5" />}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {boardMembers.map((member) => (
                  <DropdownMenuItem
                    key={member.id}
                    onClick={() => onChangeAssignee(task, member)}
                    className="justify-between text-xs"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <UserAvatar
                        fullName={member.fullName}
                        email={member.email}
                        avatarUrl={member.avatarUrl}
                        size="sm"
                      />
                      <span className="truncate font-medium">
                        {member.fullName}
                      </span>
                    </span>
                    {task.assigneeId === member.id && (
                      <Check className="size-3.5 shrink-0 text-primary" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : task.assignee ? (
          <div title={task.assignee.fullName}>
            <UserAvatar
              fullName={task.assignee.fullName}
              email={task.assignee.email}
              avatarUrl={task.assignee.avatarUrl}
              size="sm"
            />
          </div>
        ) : (
          <span className="text-[10px] text-muted-foreground">Unassigned</span>
        )}
      </div>
    </div>
  );
});

export function TasksBoardView() {
  const { data: user } = useCurrentUser();
  const { can, isAdmin, isManager } = usePermissions(user);

  const canReadTeams = can(PERMISSIONS.TEAMS_READ);
  const canReadTasks = can(PERMISSIONS.TASKS_READ);
  const canCreateTask = can(PERMISSIONS.TASKS_CREATE);
  const canUpdateTask = isAdmin || can(PERMISSIONS.TASKS_UPDATE);
  const canComment = can(PERMISSIONS.TASKS_COMMENT);

  const teamsQuery = useMyTeams(canReadTeams);
  const updateTaskMutation = useUpdateTask();
  const quickCreateMutation = useQuickCreateTask();
  const updateSectionsMutation = useUpdateTeamSections();

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);

  const [selectedTeamId, setSelectedTeamId] = useState<number>(0);
  const [selectedProjectValue, setSelectedProjectValue] =
    useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "ALL">(
    "ALL",
  );
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<number[]>([]);
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [compactCards, setCompactCards] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 150);

  const [draggingTaskId, setDraggingTaskId] = useState<number | null>(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);

  // Full Create / Edit Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDefaultSection, setDialogDefaultSection] = useState<
    string | undefined
  >(undefined);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);

  // Quick-Peek Modal state (stores task ID so live optimistic cache updates reflect immediately!)
  const [peekTaskId, setPeekTaskId] = useState<number | null>(null);

  // Inline Quick-Add Task per column
  const [quickAddSection, setQuickAddSection] = useState<string | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState("");

  // Inline Add Section state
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

  const isBoardColumnsLoading =
    projectsQuery.isLoading ||
    (scopedProjects.length > 0 &&
      taskQueries.some((q) => q.isLoading && !q.data));

  const isBackgroundSyncing =
    !isBoardColumnsLoading &&
    (projectsQuery.isFetching || taskQueries.some((q) => q.isFetching));

  const allTasks = useMemo(
    () => taskQueries.flatMap((q) => q.data ?? []),
    [taskQueries],
  );

  const configuredSections = useMemo(() => {
    const raw =
      teamDetailQuery.data?.boardSections ?? activeTeam?.boardSections ?? [];
    return raw.length > 0 ? raw : [...DEFAULT_BOARD_SECTIONS];
  }, [teamDetailQuery.data?.boardSections, activeTeam?.boardSections]);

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
    isAdmin ||
    Boolean(isManager && activeTeam && activeTeam.managerId === user?.id);

  const projectNameMap = useMemo(() => {
    const map = new Map<number, string>();
    for (const project of projects) {
      map.set(project.id, project.name);
    }
    return map;
  }, [projects]);

  const currentUserId = user?.id;

  // Keyboard shortcuts: `/` search, `n` new task, `m` my tasks
  useEffect(() => {
    function handleKeyDown(e: globalThis.KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (isEditable) {
        if (e.key === "Escape" && target === searchInputRef.current) {
          setSearchQuery("");
          searchInputRef.current?.blur();
        }
        return;
      }

      if (e.key === "/" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (
        (e.key === "n" || e.key === "N") &&
        !e.metaKey &&
        !e.ctrlKey &&
        canCreateTask &&
        projects.length > 0
      ) {
        e.preventDefault();
        setEditingTask(null);
        setDialogDefaultSection(undefined);
        setDialogOpen(true);
      } else if (
        (e.key === "m" || e.key === "M") &&
        !e.metaKey &&
        !e.ctrlKey &&
        currentUserId
      ) {
        e.preventDefault();
        setUnassignedOnly(false);
        setSelectedAssigneeIds((prev) =>
          prev.includes(currentUserId)
            ? prev.filter((id) => id !== currentUserId)
            : [...prev, currentUserId],
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [canCreateTask, currentUserId, projects.length]);

  const boardMembers = useMemo<BoardMember[]>(() => {
    const map = new Map<number, BoardMember>();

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

  const { memberTaskCountMap, unassignedTaskCount } = useMemo(() => {
    const counts = new Map<number, number>();
    let unassigned = 0;
    for (const task of allTasks) {
      if (task.assigneeId) {
        counts.set(task.assigneeId, (counts.get(task.assigneeId) ?? 0) + 1);
      } else {
        unassigned += 1;
      }
    }
    return { memberTaskCountMap: counts, unassignedTaskCount: unassigned };
  }, [allTasks]);

  const filteredTasks = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase().replace(/^#/, "");
    return allTasks.filter((task) => {
      if (unassignedOnly && task.assigneeId !== null) {
        return false;
      }
      if (
        !unassignedOnly &&
        selectedAssigneeIds.length > 0 &&
        (!task.assigneeId || !selectedAssigneeIds.includes(task.assigneeId))
      ) {
        return false;
      }
      if (priorityFilter !== "ALL" && task.priority !== priorityFilter) {
        return false;
      }
      if (q) {
        const displayNum = task.taskNumber ?? task.id;
        const matchesTitle = task.title.toLowerCase().includes(q);
        const matchesKey =
          `task-${displayNum}`.includes(q) || String(displayNum) === q;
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
  }, [
    allTasks,
    debouncedSearch,
    priorityFilter,
    selectedAssigneeIds,
    unassignedOnly,
  ]);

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

  const boardStats = useMemo(() => {
    const total = allTasks.length;
    const completed = allTasks.filter((t) =>
      isCompletedTaskStatus(t.status, boardSections),
    ).length;
    const urgentCount = allTasks.filter((t) => t.priority === "URGENT").length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, urgentCount, percent };
  }, [allTasks, boardSections]);

  const peekTask = useMemo(
    () =>
      peekTaskId !== null
        ? (allTasks.find((t) => t.id === peekTaskId) ?? null)
        : null,
    [allTasks, peekTaskId],
  );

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
    if (!canUpdateTask) {
      toast.error("You do not have permission to move tasks");
      return;
    }

    try {
      await updateTaskMutation.mutateAsync({
        taskId: task.id,
        payload: { status: targetSection },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handlePriorityChange(
    task: TaskRecord,
    priority: TaskPriority,
  ) {
    if (task.priority === priority || !canUpdateTask) return;
    try {
      await updateTaskMutation.mutateAsync({
        taskId: task.id,
        payload: { priority },
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleAssigneeChange(
    task: TaskRecord,
    member: BoardMember | null,
  ) {
    const nextId = member?.id ?? null;
    if ((task.assigneeId ?? null) === nextId || !canUpdateTask) return;
    try {
      await updateTaskMutation.mutateAsync({
        taskId: task.id,
        payload: { assigneeId: nextId },
        optimisticAssignee: member
          ? {
              id: member.id,
              fullName: member.fullName,
              email: member.email,
              avatarUrl: member.avatarUrl,
            }
          : null,
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  function handleCardDragStart(e: DragEvent<HTMLDivElement>, task: TaskRecord) {
    setDraggingTaskId(task.id);
    e.dataTransfer.setData("text/plain", String(task.id));
    e.dataTransfer.effectAllowed = "move";
  }

  function handleCardDragEnd() {
    setDraggingTaskId(null);
    setDragOverSection(null);
  }

  function handleLabelClick(label: string) {
    setSearchQuery((prev) => (prev === `#${label}` ? "" : `#${label}`));
  }

  function handleOpenQuickPeek(task: TaskRecord) {
    setPeekTaskId(task.id);
  }

  function handleOpenEditFull(task: TaskRecord) {
    setEditingTask(task);
    setDialogDefaultSection(undefined);
    setDialogOpen(true);
  }

  if (teamsQuery.isLoading) {
    return (
      <PageContainer
        title="Board"
        description="Organize, track, and move tasks across workflow stages."
      >
        <LoadingState variant="board" count={4} />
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

  async function handleQuickAddSubmit(targetSection: string) {
    const trimmed = quickAddTitle.trim();
    if (!trimmed || !targetCreateProject || !activeTeam) return;

    setQuickAddTitle("");
    setQuickAddSection(null);

    try {
      await quickCreateMutation.mutateAsync({
        teamId: activeTeam.id,
        projectId: targetCreateProject.id,
        payload: {
          title: trimmed,
          status: targetSection,
          priority: "MEDIUM",
        },
        optimisticCreator: user
          ? { id: user.id, fullName: user.fullName, email: user.email }
          : undefined,
      });
      toast.success(`Added to ${targetSection}`);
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

    setNewSectionInput("");
    setAddingSection(false);

    try {
      await updateSectionsMutation.mutateAsync({
        teamId: activeTeam.id,
        payload: { boardSections: [...configuredSections, trimmed] },
      });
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

  function onColumnDragOver(e: DragEvent<HTMLElement>, section: string) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragOverSection !== section) {
      setDragOverSection(section);
    }
  }

  function onColumnDrop(e: DragEvent<HTMLElement>, targetSection: string) {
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

  function toggleAssigneeFilter(memberId: number) {
    setUnassignedOnly(false);
    setSelectedAssigneeIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId],
    );
  }

  function toggleCollapseSection(section: string) {
    setCollapsedSections((prev) =>
      prev.includes(section)
        ? prev.filter((s) => s !== section)
        : [...prev, section],
    );
  }

  function clearAllFilters() {
    setSelectedAssigneeIds([]);
    setUnassignedOnly(false);
    setPriorityFilter("ALL");
    setSearchQuery("");
  }

  const hasActiveFilters =
    selectedAssigneeIds.length > 0 ||
    unassignedOnly ||
    priorityFilter !== "ALL" ||
    searchQuery.trim().length > 0;

  const hasMemberOverflow = boardMembers.length > 4;
  const visibleMembers = hasMemberOverflow
    ? boardMembers.slice(0, 3)
    : boardMembers;
  const overflowMembers = hasMemberOverflow ? boardMembers.slice(3) : [];
  const selectedOverflowCount = overflowMembers.filter((m) =>
    selectedAssigneeIds.includes(m.id),
  ).length;

  const selectedProjectLabel =
    selectedProjectValue === "ALL"
      ? `All Team Projects (${projects.length})`
      : (projects.find((p) => String(p.id) === selectedProjectValue)?.name ??
        "Select Project");

  const selectedPriorityLabel =
    PRIORITY_OPTIONS.find((opt) => opt.value === priorityFilter)?.label ??
    "All Priorities";

  const headerAction =
    !projectsQuery.isLoading && projects.length === 0 ? (
      <Link href={APP_ROUTES.teams.detail(activeTeam.id)}>
        <Button size="sm" variant="outline">
          <FolderKanban className="size-4" />
          <span>Add Project</span>
        </Button>
      </Link>
    ) : canCreateTask && targetCreateProject ? (
      <Button
        size="sm"
        onClick={() => {
          setEditingTask(null);
          setDialogDefaultSection(undefined);
          setDialogOpen(true);
        }}
      >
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
      <div className="space-y-4">
        {/* Board Control Bar */}
        <div className="space-y-3 rounded-3xl border bg-card p-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Team Selector */}
              <Select
                value={String(activeTeam.id)}
                onValueChange={(val) => {
                  if (val) {
                    setSelectedTeamId(Number(val));
                    setSelectedProjectValue("ALL");
                    setSelectedAssigneeIds([]);
                    setUnassignedOnly(false);
                    setCollapsedSections([]);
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

              {/* Project Selector */}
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

              {/* Search with `/` shortcut hint */}
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={searchInputRef}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-52 pr-8 pl-9"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute top-1/2 right-2.5 hidden -translate-y-1/2 rounded border bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                    /
                  </kbd>
                )}
              </div>

              {/* Priority Filter */}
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

              {/* Jira-style Member Head Avatar Filter (<=4 inline, >4 shows 3 + +N dropdown) */}
              {boardMembers.length > 0 && (
                <div className="flex items-center gap-1.5 pl-1">
                  <div
                    className="flex items-center -space-x-2"
                    role="group"
                    aria-label="Filter tasks by project member"
                  >
                    {visibleMembers.map((member) => {
                      const isSelected = selectedAssigneeIds.includes(
                        member.id,
                      );
                      const isDimmed =
                        (selectedAssigneeIds.length > 0 || unassignedOnly) &&
                        !isSelected;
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
                            isDimmed && "opacity-50 hover:opacity-100",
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
                                      {member.id === currentUserId
                                        ? " (You)"
                                        : ""}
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

                    {/* Unassigned Head Filter */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAssigneeIds([]);
                        setUnassignedOnly((prev) => !prev);
                      }}
                      title={`Unassigned tasks (${unassignedTaskCount})`}
                      aria-label="Filter unassigned tasks"
                      aria-pressed={unassignedOnly}
                      className={cn(
                        "group/head relative flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed border-muted-foreground/40 bg-background text-muted-foreground ring-2 ring-card transition-all duration-150 hover:z-20 hover:-translate-y-0.5 hover:border-primary hover:text-primary",
                        unassignedOnly &&
                          "z-10 border-solid border-primary bg-primary/10 text-primary ring-2 ring-primary ring-offset-2 ring-offset-card",
                      )}
                    >
                      <UserX className="size-3.5" />
                      <span className="pointer-events-none absolute -top-8 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg bg-foreground px-2 py-0.5 text-[11px] font-medium text-background opacity-0 shadow-sm transition-opacity group-hover/head:opacity-100">
                        Unassigned ({unassignedTaskCount})
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Density Toggle & Reset Filters */}
            <div className="flex items-center gap-1.5">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={clearAllFilters}
                  className="gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                  <span>Reset</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => setCompactCards((prev) => !prev)}
                title={
                  compactCards
                    ? "Switch to detailed cards"
                    : "Switch to compact cards"
                }
                className="gap-1.5"
              >
                {compactCards ? (
                  <>
                    <LayoutList className="size-3.5" />
                    <span>Detailed</span>
                  </>
                ) : (
                  <>
                    <Rows3 className="size-3.5" />
                    <span>Compact</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Live Workflow Progress & Telemetry Strip */}
          {!isBoardColumnsLoading && projects.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-muted-foreground">
                    Progress
                  </span>
                  <div className="h-1.5 w-28 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                      style={{ width: `${boardStats.percent}%` }}
                    />
                  </div>
                  <span className="font-semibold text-foreground">
                    {boardStats.percent}%
                  </span>
                  <span className="text-muted-foreground">
                    ({boardStats.completed}/{boardStats.total} done)
                  </span>
                </div>

                {hasActiveFilters && (
                  <Badge variant="secondary" className="text-[11px]">
                    Showing {filteredTasks.length} of {allTasks.length}
                  </Badge>
                )}

                {boardStats.urgentCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPriorityFilter((prev) =>
                        prev === "URGENT" ? "ALL" : "URGENT",
                      )
                    }
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors",
                      priorityFilter === "URGENT"
                        ? "bg-rose-500 text-white"
                        : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400",
                    )}
                  >
                    <Flame className="size-3 fill-current" />
                    <span>{boardStats.urgentCount} Urgent</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                {isBackgroundSyncing && (
                  <span className="inline-flex items-center gap-1 text-primary">
                    <RefreshCw className="size-3 animate-spin" />
                    <span>Syncing</span>
                  </span>
                )}
                <span className="hidden items-center gap-2 md:inline-flex">
                  <span>
                    <kbd className="rounded border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">
                      N
                    </kbd>{" "}
                    New
                  </span>
                  <span>
                    <kbd className="rounded border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">
                      M
                    </kbd>{" "}
                    Mine
                  </span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Columns Skeleton when Projects / Tasks are loading */}
        {isBoardColumnsLoading ? (
          <BoardColumnsSkeleton columns={configuredSections.length || 4} />
        ) : projects.length === 0 ? (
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
              const isCollapsed = collapsedSections.includes(section);
              const isQuickAddingHere = quickAddSection === section;

              if (isCollapsed) {
                return (
                  <button
                    key={section}
                    type="button"
                    onClick={() => toggleCollapseSection(section)}
                    onDragOver={(e) => onColumnDragOver(e, section)}
                    onDrop={(e) => onColumnDrop(e, section)}
                    title={`Expand ${section} (${columnTasks.length} tasks)`}
                    className={cn(
                      "flex min-h-[520px] w-11 shrink-0 flex-col items-center gap-3 rounded-3xl border border-t-4 bg-muted/25 py-3.5 transition-colors hover:bg-muted/45",
                      accent.headerBgClass,
                      isDropTarget && "bg-primary/10 ring-2 ring-primary/40",
                    )}
                  >
                    <span className="rounded-full bg-background px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground ring-1 ring-border">
                      {columnTasks.length}
                    </span>
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        accent.dotClass,
                      )}
                    />
                    <span className="mt-2 text-xs font-bold tracking-wider uppercase text-muted-foreground [writing-mode:vertical-rl]">
                      {section}
                    </span>
                  </button>
                );
              }

              return (
                <div
                  key={section}
                  onDragOver={(e) => onColumnDragOver(e, section)}
                  onDragLeave={() => {
                    if (dragOverSection === section) setDragOverSection(null);
                  }}
                  onDrop={(e) => onColumnDrop(e, section)}
                  className={cn(
                    "flex min-h-[520px] w-76 shrink-0 flex-col rounded-3xl border border-t-4 bg-linear-to-b to-muted/20 transition-all duration-150",
                    accent.headerBgClass,
                    accent.tintClass,
                    isDropTarget &&
                      "border-primary/50 bg-primary/[0.06] ring-2 ring-primary/35",
                  )}
                >
                  {/* Dynamic Section Header */}
                  <div className="flex items-center justify-between gap-1 px-3.5 py-3">
                    <div className="flex min-w-0 items-center gap-2">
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

                    <div className="flex shrink-0 items-center gap-0.5">
                      {canCreateTask && targetCreateProject && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          title={`Quick-add task in ${section}`}
                          aria-label={`Add task in ${section}`}
                          onClick={() => {
                            setQuickAddSection(
                              isQuickAddingHere ? null : section,
                            );
                            setQuickAddTitle("");
                          }}
                        >
                          <Plus className="size-3.5" />
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title={`Collapse ${section}`}
                        aria-label={`Collapse ${section}`}
                        onClick={() => toggleCollapseSection(section)}
                      >
                        <ChevronLeft className="size-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>

                  {/* Inline Quick-Add Card */}
                  {isQuickAddingHere && (
                    <div className="mx-2.5 mb-2.5 space-y-2 rounded-2xl border border-primary/35 bg-card p-3 shadow-sm">
                      <Input
                        autoFocus
                        value={quickAddTitle}
                        onChange={(e) => setQuickAddTitle(e.target.value)}
                        placeholder={`What needs to be done in ${section}?`}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleQuickAddSubmit(section);
                          } else if (e.key === "Escape") {
                            setQuickAddSection(null);
                            setQuickAddTitle("");
                          }
                        }}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="xs"
                            disabled={!quickAddTitle.trim()}
                            onClick={() => void handleQuickAddSubmit(section)}
                          >
                            Add
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                              setQuickAddSection(null);
                              setQuickAddTitle("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setQuickAddSection(null);
                            setEditingTask(null);
                            setDialogDefaultSection(section);
                            setDialogOpen(true);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                        >
                          <Sparkles className="size-3" />
                          <span>Full form</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Section Task Cards */}
                  <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-2.5">
                    {columnTasks.length === 0 ? (
                      <div
                        className={cn(
                          "flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border/70 p-5 text-center text-xs text-muted-foreground transition-colors",
                          isDropTarget &&
                            "border-primary bg-primary/[0.05] text-primary",
                        )}
                      >
                        <span>
                          {isDropTarget
                            ? `Drop to move into ${section}`
                            : `No tasks in ${section}`}
                        </span>
                      </div>
                    ) : (
                      columnTasks.map((task) => (
                        <BoardTaskCard
                          key={task.id}
                          task={task}
                          section={section}
                          boardSections={boardSections}
                          boardMembers={boardMembers}
                          projectName={projectNameMap.get(task.projectId)}
                          showProjectBadge={selectedProjectValue === "ALL"}
                          canUpdateTask={canUpdateTask}
                          compact={compactCards}
                          isDragging={draggingTaskId === task.id}
                          onDragStart={handleCardDragStart}
                          onDragEnd={handleCardDragEnd}
                          onMoveSection={handleStatusChange}
                          onChangePriority={handlePriorityChange}
                          onChangeAssignee={handleAssigneeChange}
                          onLabelClick={handleLabelClick}
                          onQuickPeek={handleOpenQuickPeek}
                          onEditFull={handleOpenEditFull}
                        />
                      ))
                    )}

                    {/* Bottom Quick-Add Trigger */}
                    {canCreateTask &&
                      targetCreateProject &&
                      !isQuickAddingHere && (
                        <button
                          type="button"
                          onClick={() => {
                            setQuickAddSection(section);
                            setQuickAddTitle("");
                          }}
                          className="mt-0.5 flex w-full items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground"
                        >
                          <Plus className="size-3.5" />
                          <span>Add task</span>
                        </button>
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

        {/* Interactive Task Quick-Peek Modal */}
        <Dialog
          open={peekTask !== null}
          onOpenChange={(open) => {
            if (!open) setPeekTaskId(null);
          }}
        >
          <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
            {peekTask && (
              <>
                <DialogHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-mono font-semibold text-foreground">
                        TASK-{peekTask.taskNumber ?? peekTask.id}
                      </span>
                      {projectNameMap.get(peekTask.projectId) && (
                        <>
                          <span>&middot;</span>
                          <span>{projectNameMap.get(peekTask.projectId)}</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {canUpdateTask && (
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          onClick={() => {
                            const target = peekTask;
                            setPeekTaskId(null);
                            handleOpenEditFull(target);
                          }}
                        >
                          <Pencil className="size-3" />
                          <span>Edit</span>
                        </Button>
                      )}
                      <Link
                        href={APP_ROUTES.tasks.detail(peekTask.id)}
                        onClick={() => setPeekTaskId(null)}
                      >
                        <Button type="button" variant="outline" size="xs">
                          <span>Full Page</span>
                          <ArrowUpRight className="size-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>

                  <DialogTitle className="pt-1 text-lg leading-snug font-bold">
                    {peekTask.title}
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Created by {peekTask.creator?.fullName ?? "Team Member"}{" "}
                    &middot; Updated{" "}
                    {formatRelativeTime(
                      peekTask.updatedAt || peekTask.createdAt,
                    )}
                  </DialogDescription>
                </DialogHeader>

                {/* Instant Inline Controls inside Quick-Peek */}
                <div className="grid gap-3 rounded-2xl border bg-muted/25 p-3.5 sm:grid-cols-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Section
                    </p>
                    <Select
                      value={formatTaskStatus(peekTask.status)}
                      disabled={!canUpdateTask}
                      onValueChange={(val) => {
                        if (val) void handleStatusChange(peekTask, val);
                      }}
                    >
                      <SelectTrigger className="h-8 w-full text-xs">
                        <SelectValue>
                          {formatTaskStatus(peekTask.status)}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {boardSections.map((sec) => (
                          <SelectItem key={sec} value={sec}>
                            {sec}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Priority
                    </p>
                    <Select
                      value={peekTask.priority}
                      disabled={!canUpdateTask}
                      onValueChange={(val) => {
                        if (val)
                          void handlePriorityChange(
                            peekTask,
                            val as TaskPriority,
                          );
                      }}
                    >
                      <SelectTrigger className="h-8 w-full text-xs">
                        <SelectValue>
                          {PRIORITY_LABELS[peekTask.priority]}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {PRIORITY_LIST.map((pr) => (
                          <SelectItem key={pr} value={pr}>
                            {PRIORITY_LABELS[pr]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Assignee
                    </p>
                    <Select
                      value={
                        peekTask.assigneeId
                          ? String(peekTask.assigneeId)
                          : "unassigned"
                      }
                      disabled={!canUpdateTask}
                      onValueChange={(val) => {
                        if (!val) return;
                        if (val === "unassigned") {
                          void handleAssigneeChange(peekTask, null);
                        } else {
                          const found =
                            boardMembers.find((m) => String(m.id) === val) ??
                            null;
                          void handleAssigneeChange(peekTask, found);
                        }
                      }}
                    >
                      <SelectTrigger className="h-8 w-full text-xs">
                        <SelectValue>
                          {peekTask.assignee?.fullName ?? "Unassigned"}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                        {boardMembers.map((m) => (
                          <SelectItem key={m.id} value={String(m.id)}>
                            {m.fullName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Description & Tags */}
                <div className="space-y-2.5">
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                    {peekTask.description || "No description provided."}
                  </p>

                  {(peekTask.feature || peekTask.labels.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {peekTask.feature && (
                        <Badge variant="outline">{peekTask.feature}</Badge>
                      )}
                      {peekTask.labels.map((lbl) => (
                        <Badge key={lbl} variant="secondary">
                          #{lbl}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Interactive Subtasks Checklist */}
                {peekTask.subTasks && peekTask.subTasks.length > 0 && (
                  <div className="space-y-2 rounded-2xl border p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Subtasks ({peekTask.subTasks.length})
                    </p>
                    <div className="divide-y">
                      {peekTask.subTasks.map((sub) => {
                        const subCompleted = isCompletedTaskStatus(
                          sub.status,
                          boardSections,
                        );
                        const completedSection =
                          boardSections[boardSections.length - 1] ?? "Done";
                        const firstSection = boardSections[0] ?? "To Do";

                        return (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                          >
                            <button
                              type="button"
                              disabled={!canUpdateTask}
                              onClick={() =>
                                void handleStatusChange(
                                  sub,
                                  subCompleted
                                    ? firstSection
                                    : completedSection,
                                )
                              }
                              className="flex min-w-0 items-center gap-2 text-left text-xs font-medium hover:text-primary disabled:pointer-events-none"
                            >
                              {subCompleted ? (
                                <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                              ) : (
                                <Circle className="size-4 shrink-0 text-muted-foreground" />
                              )}
                              <span
                                className={cn(
                                  "truncate",
                                  subCompleted &&
                                    "text-muted-foreground line-through",
                                )}
                              >
                                <span className="mr-1.5 font-mono text-[11px] text-muted-foreground">
                                  TASK-{sub.taskNumber ?? sub.id}
                                </span>
                                {sub.title}
                              </span>
                            </button>
                            <Badge variant="outline" className="text-[10px]">
                              {formatTaskStatus(sub.status)}
                            </Badge>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Live Task Discussion inside Quick-Peek */}
                <div className="space-y-2 border-t pt-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Discussion
                  </p>
                  <TaskCommentsPanel
                    taskId={peekTask.id}
                    currentUserId={currentUserId}
                    canComment={canComment}
                    isTeamManager={isTeamManager}
                  />
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Full Create / Edit Task Dialog */}
        {(editingTask || targetCreateProject) && (
          <TaskFormDialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) {
                setEditingTask(null);
                setDialogDefaultSection(undefined);
              }
            }}
            teamId={activeTeam.id}
            projectId={editingTask?.projectId ?? targetCreateProject!.id}
            team={teamDetailQuery.data}
            editingTask={editingTask}
            defaultStatus={dialogDefaultSection}
          />
        )}
      </div>
    </PageContainer>
  );
}
