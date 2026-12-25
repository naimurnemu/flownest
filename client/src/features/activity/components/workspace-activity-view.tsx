"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Layers,
  MessageSquare,
  PencilLine,
  PlusCircle,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { useMyTeams } from "@/features/teams/hooks/use-teams";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { APP_ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatRelativeTime } from "@/lib/utils/format-date";
import { formatTaskStatus } from "@/types/common";
import { useGlobalActivity, useTeamActivity } from "../hooks/use-activity";
import type {
  ActivityScope,
  TaskActivityRecord,
} from "../types/activity.types";

const ACTIVITY_META: Record<
  string,
  {
    verb: string;
    badge: string;
    badgeClass: string;
    icon: typeof Activity;
  }
> = {
  TASK_CREATED: {
    verb: "created task",
    badge: "Created",
    badgeClass:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    icon: PlusCircle,
  },
  TASK_UPDATED: {
    verb: "updated task",
    badge: "Updated",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-400",
    icon: PencilLine,
  },
  COMMENT_ADDED: {
    verb: "commented on",
    badge: "Comment",
    badgeClass:
      "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-400",
    icon: MessageSquare,
  },
  COMMENT_UPDATED: {
    verb: "edited a comment on",
    badge: "Comment Edit",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    icon: MessageSquare,
  },
  COMMENT_DELETED: {
    verb: "removed a comment on",
    badge: "Comment Removed",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400",
    icon: MessageSquare,
  },
};

function describeActivityDetails(
  details: Record<string, unknown> | null,
): string | null {
  if (!details) return null;

  if (
    typeof details.fromStatus === "string" &&
    typeof details.toStatus === "string"
  ) {
    return `${formatTaskStatus(details.fromStatus)} → ${formatTaskStatus(details.toStatus)}`;
  }

  if (
    typeof details.fromPriority === "string" &&
    typeof details.toPriority === "string"
  ) {
    return `Priority: ${details.fromPriority} → ${details.toPriority}`;
  }

  const fields = details.changedFields;
  if (Array.isArray(fields) && fields.length > 0) {
    return `Changed ${fields.join(", ")}`;
  }

  return null;
}

type PrimaryTab = "all" | "teams";

export function WorkspaceActivityView() {
  const { data: user } = useCurrentUser();
  const { can, isAdmin, isManager } = usePermissions(user);

  // Regular users (non-admin, non-manager) only see their own activity
  const canViewTeamMembersActivity = isAdmin || isManager;

  const canReadTeams = can(PERMISSIONS.TEAMS_READ);
  const canReadActivity = can(PERMISSIONS.TASKS_READ);

  const [primaryTab, setPrimaryTab] = useState<PrimaryTab>("all");
  const [scope, setScope] = useState<ActivityScope>("all");
  const [selectedTeamId, setSelectedTeamId] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");

  const effectiveScope: ActivityScope = canViewTeamMembersActivity
    ? scope
    : "mine";

  const teamsQuery = useMyTeams(canReadTeams);
  const allActivityQuery = useGlobalActivity(canReadActivity, "all");
  const myActivityQuery = useGlobalActivity(
    canReadActivity && canViewTeamMembersActivity && scope === "mine",
    "mine",
  );

  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  const activeTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) ?? teams[0] ?? null,
    [teams, selectedTeamId],
  );

  // Dedicated server query when on Tab 2 (Team Activity)
  const teamActivityQuery = useTeamActivity(
    activeTeam?.id ?? 0,
    canReadActivity && primaryTab === "teams",
    canViewTeamMembersActivity ? "all" : "mine",
  );

  // Horizontal scrollable Team Tab Bar state + hover arrows
  const teamTabScrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const baseAllActivities = useMemo(
    () => allActivityQuery.data ?? [],
    [allActivityQuery.data],
  );

  const activeSourceActivities = useMemo(() => {
    if (primaryTab === "teams") {
      return teamActivityQuery.data ?? [];
    }
    if (effectiveScope === "mine" && canViewTeamMembersActivity) {
      return myActivityQuery.data ?? [];
    }
    return baseAllActivities;
  }, [
    baseAllActivities,
    canViewTeamMembersActivity,
    effectiveScope,
    myActivityQuery.data,
    primaryTab,
    teamActivityQuery.data,
  ]);

  const currentUserId = user?.id;

  const activityCountByTeam = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of baseAllActivities) {
      const tId = item.task?.team?.id;
      if (tId) {
        map.set(tId, (map.get(tId) ?? 0) + 1);
      }
    }
    return map;
  }, [baseAllActivities]);

  const myActivitiesCount = useMemo(() => {
    if (!currentUserId) return 0;
    return baseAllActivities.filter((item) => item.actorId === currentUserId)
      .length;
  }, [baseAllActivities, currentUserId]);

  function measureTeamTabScroll() {
    const el = teamTabScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }

  useEffect(() => {
    if (primaryTab !== "teams") return;
    const el = teamTabScrollRef.current;
    if (!el) return;

    const update = () => {
      setCanScrollLeft(el.scrollLeft > 2);
      setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };

    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) {
      observer.observe(el.firstElementChild);
    }

    const rafId = window.requestAnimationFrame(update);
    window.addEventListener("resize", update);

    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", update);
    };
  }, [primaryTab, teams.length]);

  function scrollTeamTabs(direction: "left" | "right") {
    const el = teamTabScrollRef.current;
    if (!el) return;
    const offset = Math.max(220, Math.round(el.clientWidth * 0.55));
    el.scrollBy({
      left: direction === "left" ? -offset : offset,
      behavior: "smooth",
    });
  }

  const displayedActivities = useMemo<TaskActivityRecord[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeSourceActivities;

    return activeSourceActivities.filter((item) => {
      const taskKey = item.task?.taskNumber
        ? `task-${item.task.taskNumber}`
        : `task-${item.taskId}`;
      const matchesKey = taskKey.includes(q);
      const matchesActor = item.actor.fullName.toLowerCase().includes(q);
      const matchesTask = (item.task?.title ?? "").toLowerCase().includes(q);
      const matchesProject = (item.task?.project?.name ?? "")
        .toLowerCase()
        .includes(q);
      const matchesTeam = (item.task?.team?.name ?? "")
        .toLowerCase()
        .includes(q);
      return (
        matchesKey ||
        matchesActor ||
        matchesTask ||
        matchesProject ||
        matchesTeam
      );
    });
  }, [activeSourceActivities, searchQuery]);

  if (allActivityQuery.isLoading || teamsQuery.isLoading) {
    return <LoadingState variant="feed" count={6} />;
  }

  if (allActivityQuery.isError || teamsQuery.isError) {
    const err = allActivityQuery.error ?? teamsQuery.error;
    return (
      <ErrorState
        message={getApiErrorMessage(err)}
        isNoResponse={isNoResponseError(err)}
        onRetry={() => {
          allActivityQuery.refetch();
          teamsQuery.refetch();
        }}
      />
    );
  }

  const isFeedFetching =
    (primaryTab === "teams" && teamActivityQuery.isLoading) ||
    (primaryTab === "all" &&
      effectiveScope === "mine" &&
      canViewTeamMembersActivity &&
      myActivityQuery.isLoading);

  const tabOneLabel = canViewTeamMembersActivity
    ? "All Activity"
    : "My Activity";

  return (
    <div className="space-y-5">
      {/* Role Visibility Context Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          {isAdmin ? (
            <>
              <ShieldCheck className="size-4 text-primary" />
              <span>
                <strong className="font-semibold text-foreground">
                  Administrator View:
                </strong>{" "}
                Showing entire workspace activity across all teams, managers,
                and members.
              </span>
            </>
          ) : isManager ? (
            <>
              <Users className="size-4 text-primary" />
              <span>
                <strong className="font-semibold text-foreground">
                  Manager View:
                </strong>{" "}
                Showing your own activity and all team activity across teams you
                manage or belong to.
              </span>
            </>
          ) : (
            <>
              <UserCheck className="size-4 text-primary" />
              <span>
                <strong className="font-semibold text-foreground">
                  Personal Activity View:
                </strong>{" "}
                Showing only your own task updates and comments across your
                teams.
              </span>
            </>
          )}
        </div>
      </div>

      {/* Top 2-Tab Navigation + Scope & Search Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border bg-card p-3 shadow-2xs">
        <div
          role="tablist"
          aria-label="Activity view tabs"
          className="inline-flex items-center gap-1 rounded-2xl bg-muted/50 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={primaryTab === "all"}
            onClick={() => setPrimaryTab("all")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all",
              primaryTab === "all"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Activity className="size-3.5" />
            <span>{tabOneLabel}</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                primaryTab === "all"
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-background text-muted-foreground",
              )}
            >
              {baseAllActivities.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={primaryTab === "teams"}
            onClick={() => setPrimaryTab("teams")}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all",
              primaryTab === "teams"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Layers className="size-3.5" />
            <span>Team Activity</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                primaryTab === "teams"
                  ? "bg-primary-foreground/20 text-primary-foreground"
                  : "bg-background text-muted-foreground",
              )}
            >
              {teams.length}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Tab 1 Sub-Scope for Manager & Admin: All/Team Activity vs My Own Activity */}
          {primaryTab === "all" && canViewTeamMembersActivity && (
            <div className="inline-flex items-center gap-1 rounded-2xl border bg-muted/25 p-1">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors",
                  scope === "all"
                    ? "bg-background text-foreground shadow-2xs ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Users className="size-3.5 text-primary" />
                <span>{isAdmin ? "Entire Workspace" : "All & Team"}</span>
              </button>
              <button
                type="button"
                onClick={() => setScope("mine")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors",
                  scope === "mine"
                    ? "bg-background text-foreground shadow-2xs ring-1 ring-border"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <UserCheck className="size-3.5 text-primary" />
                <span>My Activity ({myActivitiesCount})</span>
              </button>
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                canViewTeamMembersActivity
                  ? "Search person, TASK-1, project..."
                  : "Search TASK-1, task, project..."
              }
              className="w-60 pr-8 pl-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tab 2: Horizontal Scrollable Team Tab Bar with Hover Left/Right Arrows */}
      {primaryTab === "teams" &&
        (teams.length === 0 ? (
          <EmptyState
            title="No teams available"
            description="Create or join a team to browse team-specific activity timelines."
          />
        ) : (
          <div
            onMouseEnter={measureTeamTabScroll}
            className="group/tabbar relative rounded-3xl border bg-card p-2 shadow-2xs"
          >
            {/* Left Scroll Arrow (visible on tab bar hover when scrolled right) */}
            {canScrollLeft && (
              <div className="pointer-events-none absolute inset-y-1.5 left-1.5 z-20 flex items-center bg-linear-to-r from-card via-card/95 to-transparent pr-5 pl-1 opacity-0 transition-opacity duration-200 group-hover/tabbar:opacity-100">
                <button
                  type="button"
                  onClick={() => scrollTeamTabs("left")}
                  aria-label="Scroll team tabs left"
                  title="Scroll left"
                  className="pointer-events-auto flex size-8 items-center justify-center rounded-full border bg-background text-foreground shadow-sm transition-all hover:scale-105 hover:border-primary/45 hover:text-primary"
                >
                  <ChevronLeft className="size-4" />
                </button>
              </div>
            )}

            <div
              ref={teamTabScrollRef}
              onScroll={measureTeamTabScroll}
              role="tablist"
              aria-label="Team activity tabs"
              className="flex items-center gap-2 overflow-x-auto scroll-smooth px-1 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex shrink-0 items-center gap-2">
                {teams.map((team) => {
                  const isSelected = activeTeam?.id === team.id;
                  const count = activityCountByTeam.get(team.id) ?? 0;

                  return (
                    <button
                      key={team.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={(e) => {
                        setSelectedTeamId(team.id);
                        e.currentTarget.scrollIntoView({
                          behavior: "smooth",
                          inline: "nearest",
                          block: "nearest",
                        });
                      }}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border px-4 py-2 text-xs font-semibold transition-all",
                        isSelected
                          ? "border-primary bg-primary/[0.08] text-primary ring-1 ring-primary/30"
                          : "border-transparent bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      <Users className="size-3.5 shrink-0" />
                      <span>{team.name} Activity</span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : "bg-background text-muted-foreground",
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Scroll Arrow (visible on tab bar hover when overflowing right) */}
            {canScrollRight && (
              <div className="pointer-events-none absolute inset-y-1.5 right-1.5 z-20 flex items-center bg-linear-to-l from-card via-card/95 to-transparent pr-1 pl-5 opacity-0 transition-opacity duration-200 group-hover/tabbar:opacity-100">
                <button
                  type="button"
                  onClick={() => scrollTeamTabs("right")}
                  aria-label="Scroll team tabs right"
                  title="Scroll right"
                  className="pointer-events-auto flex size-8 items-center justify-center rounded-full border bg-background text-foreground shadow-sm transition-all hover:scale-105 hover:border-primary/45 hover:text-primary"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </div>
        ))}

      {/* Selected Team Summary Banner in Tab 2 */}
      {primaryTab === "teams" && activeTeam && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-muted/20 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-foreground">
              {activeTeam.name}
            </span>
            <span className="text-muted-foreground">&middot;</span>
            <span className="text-muted-foreground">
              Managed by {activeTeam.manager.fullName}
            </span>
            <span className="text-muted-foreground">&middot;</span>
            <span className="text-muted-foreground">
              {canViewTeamMembersActivity
                ? "Team & Manager Activity"
                : "Your Activity in This Team"}
            </span>
          </div>

          <Link href={APP_ROUTES.teams.detail(activeTeam.id)}>
            <Button variant="ghost" size="xs">
              <FolderKanban className="size-3.5" />
              <span>Open Team</span>
              <ArrowRight className="size-3" />
            </Button>
          </Link>
        </div>
      )}

      {/* Activity Feed */}
      {isFeedFetching ? (
        <LoadingState variant="feed" count={5} />
      ) : displayedActivities.length === 0 ? (
        <EmptyState
          title={
            primaryTab === "teams" && activeTeam
              ? canViewTeamMembersActivity
                ? `No activity recorded in ${activeTeam.name}`
                : `You have no recorded activity in ${activeTeam.name}`
              : effectiveScope === "mine"
                ? "No personal activity recorded yet"
                : "No workspace activity found"
          }
          description={
            searchQuery
              ? "Clear or adjust your search filter to see matching events."
              : "Task creations, board movements, edits, and comments will appear here in chronological order."
          }
        />
      ) : (
        <Card>
          <CardContent className="divide-y p-0">
            {displayedActivities.map((item) => {
              const meta = ACTIVITY_META[item.type] ?? {
                verb: "updated",
                badge: "Activity",
                badgeClass: "border-border bg-muted text-muted-foreground",
                icon: Activity,
              };
              const detailSummary = describeActivityDetails(item.details);
              const isOwnEvent = item.actorId === currentUserId;
              const displayTaskNum =
                item.task?.taskNumber ??
                (typeof item.details?.taskNumber === "number"
                  ? item.details.taskNumber
                  : item.taskId);

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-muted/20"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <UserAvatar
                      fullName={item.actor.fullName}
                      avatarUrl={item.actor.avatarUrl}
                      size="default"
                    />

                    <div className="min-w-0 space-y-1">
                      <p className="text-sm leading-snug">
                        <span className="font-semibold text-foreground">
                          {item.actor.fullName}
                        </span>
                        {isOwnEvent && (
                          <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                            You
                          </span>
                        )}{" "}
                        <span className="text-muted-foreground">
                          {meta.verb}
                        </span>{" "}
                        {item.task ? (
                          <Link
                            href={APP_ROUTES.tasks.detail(item.task.id)}
                            className="inline-flex flex-wrap items-center gap-1.5 font-semibold text-primary hover:underline"
                          >
                            <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] font-bold text-primary">
                              TASK-{displayTaskNum}
                            </span>
                            <span>{item.task.title}</span>
                          </Link>
                        ) : (
                          <span className="font-medium">
                            TASK-{displayTaskNum}
                          </span>
                        )}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {item.task?.team && (
                          <Link
                            href={APP_ROUTES.teams.detail(item.task.team.id)}
                            className="font-medium text-foreground/80 hover:text-primary hover:underline"
                          >
                            {item.task.team.name}
                          </Link>
                        )}
                        {item.task?.team && item.task?.project && (
                          <span>&middot;</span>
                        )}
                        {item.task?.project && (
                          <Link
                            href={APP_ROUTES.projects.detail(
                              item.task.project.id,
                            )}
                            className="hover:text-foreground hover:underline"
                          >
                            {item.task.project.name}
                          </Link>
                        )}
                        {item.task?.status && (
                          <>
                            <span>&middot;</span>
                            <Badge variant="outline" className="text-[10px]">
                              {formatTaskStatus(item.task.status)}
                            </Badge>
                          </>
                        )}
                        {detailSummary && (
                          <>
                            <span>&middot;</span>
                            <span className="font-medium text-foreground/75">
                              {detailSummary}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                        meta.badgeClass,
                      )}
                    >
                      {meta.badge}
                    </span>

                    <div className="text-right text-xs text-muted-foreground">
                      <p className="font-medium text-foreground/80">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                      <p className="text-[11px]">
                        {formatDateTime(item.createdAt)}
                      </p>
                    </div>

                    <Link href={APP_ROUTES.tasks.detail(item.taskId)}>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label="Open task"
                        title="Open task"
                      >
                        <ArrowRight className="size-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
