"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, FolderKanban, ListTodo, Search, Settings } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { APP_ROUTES } from "@/lib/constants/routes";
import { formatDate } from "@/lib/utils/format-date";
import type { ProjectStatus } from "@/types/common";
import { useAllProjects } from "../hooks/use-projects";

const STATUS_OPTIONS: Array<{ value: ProjectStatus | "all"; label: string }> = [
  { value: "all", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
];

export function AdminProjectsView() {
  const projectsQuery = useAllProjects();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">(
    "all",
  );

  const projects = projectsQuery.data ?? [];

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesStatus =
        statusFilter === "all" || project.status === statusFilter;
      const matchesSearch =
        !q ||
        project.name.toLowerCase().includes(q) ||
        (project.team?.name ?? "").toLowerCase().includes(q) ||
        (project.team?.manager?.fullName ?? "").toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [projects, searchQuery, statusFilter]);

  if (projectsQuery.isLoading) {
    return <LoadingState variant="table" count={6} />;
  }

  if (projectsQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(projectsQuery.error)}
        isNoResponse={isNoResponseError(projectsQuery.error)}
        onRetry={() => projectsQuery.refetch()}
      />
    );
  }

  const currentStatusLabel =
    STATUS_OPTIONS.find((opt) => opt.value === statusFilter)?.label ??
    "All Statuses";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, teams, or leads..."
            className="w-72 pl-9"
          />
        </div>

        <Select
          value={statusFilter}
          onValueChange={(val) => {
            if (val) setStatusFilter(val as ProjectStatus | "all");
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue>{currentStatusLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredProjects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description="No projects match your current search or status filter."
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>Project</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tasks</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProjects.map((project) => (
                <TableRow key={project.id}>
                  <TableCell>
                    <Link
                      href={APP_ROUTES.projects.detail(project.id)}
                      className="inline-flex items-center gap-2 font-semibold hover:underline"
                    >
                      <FolderKanban className="size-4 text-primary" />
                      <span>{project.name}</span>
                    </Link>
                  </TableCell>

                  <TableCell>
                    {project.team ? (
                      <div>
                        <Link
                          href={APP_ROUTES.teams.detail(project.team.id)}
                          className="text-sm font-medium hover:underline"
                        >
                          {project.team.name}
                        </Link>
                        {project.team.manager && (
                          <p className="text-xs text-muted-foreground">
                            Lead: {project.team.manager.fullName}
                          </p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Team #{project.teamId}
                      </span>
                    )}
                  </TableCell>

                  <TableCell>
                    <Badge
                      variant={
                        project.status === "completed"
                          ? "secondary"
                          : project.status === "active"
                            ? "default"
                            : "outline"
                      }
                      className="capitalize"
                    >
                      {project.status}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <Badge variant="outline">
                      {project._count?.tasks ?? 0} tasks
                    </Badge>
                  </TableCell>

                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(project.createdAt)}
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <Link href={APP_ROUTES.projects.tasks(project.id)}>
                        <Button variant="ghost" size="xs">
                          <ListTodo className="size-3.5" />
                          <span>Tasks</span>
                        </Button>
                      </Link>
                      <Link href={APP_ROUTES.projects.settings(project.id)}>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label="Project settings"
                        >
                          <Settings className="size-3.5" />
                        </Button>
                      </Link>
                      <Link href={APP_ROUTES.projects.detail(project.id)}>
                        <Button variant="outline" size="xs">
                          <span>Open</span>
                          <ArrowRight className="size-3" />
                        </Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
