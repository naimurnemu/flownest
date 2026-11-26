"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import { useCreateTeamMutation, useMyTeamsQuery } from "@/hooks/api/use-teams";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { hasPermission, isManagerUser } from "@/lib/permissions";
import { setSelectedTeamId } from "@/store/slices/ui-slice";

export default function TeamsPage() {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const canCreateTeam = isManagerUser(user) && hasPermission(user, "teams:create");

  const teamsQuery = useMyTeamsQuery();
  const createTeamMutation = useCreateTeamMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createTeamMutation.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      toast.success("Team created");
      setName("");
      setDescription("");
      setCreateOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Teams</h1>
          <p className="text-sm text-muted-foreground">
            Collaborate with team members and manage team projects.
          </p>
        </div>

        {canCreateTeam && (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="size-4" />
            New Team
          </Button>
        )}
      </div>

      <QueryBoundary
        isLoading={teamsQuery.isLoading}
        isError={teamsQuery.isError}
        error={teamsQuery.error}
        data={teamsQuery.data}
        isEmpty={(items) => items.length === 0}
        emptyTitle="No teams yet"
        emptyDescription={
          canCreateTeam
            ? "Create your first team to invite members and organize projects."
            : "Accept an invitation from a manager to join a team."
        }
        emptyAction={
          canCreateTeam ? (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="size-4" />
              Create Team
            </Button>
          ) : undefined
        }
        onRetry={() => teamsQuery.refetch()}
      >
        {(teams) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <Card key={team.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{team.name}</CardTitle>
                    {team.managerId === user?.id ? (
                      <Badge>Manager</Badge>
                    ) : (
                      <Badge variant="outline">Member</Badge>
                    )}
                  </div>
                  <CardDescription className="line-clamp-2">
                    {team.description || "No description"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-0">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="size-3.5" />
                      {team._count.members} members
                    </span>
                    <span>&middot;</span>
                    <span>{team._count.projects} projects</span>
                  </div>
                  <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                    <span className="truncate">Lead: {team.manager.fullName}</span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href="/projects"
                        onClick={() => dispatch(setSelectedTeamId(team.id))}
                      >
                        <Button variant="ghost" size="xs">
                          Projects
                        </Button>
                      </Link>
                      <Link
                        href={`/teams/${team.id}`}
                        onClick={() => dispatch(setSelectedTeamId(team.id))}
                      >
                        <Button variant="outline" size="xs">
                          Manage
                          <ArrowRight className="size-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </QueryBoundary>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create a new team</DialogTitle>
            <DialogDescription>
              You will become the manager of this team and can invite members by email.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateTeam} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="team-name">Team name</Label>
              <Input
                id="team-name"
                required
                maxLength={100}
                placeholder="Platform Engineering"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="team-desc">Description</Label>
              <Textarea
                id="team-desc"
                maxLength={500}
                placeholder="Core backend services and infrastructure"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={createTeamMutation.isPending}>
                {createTeamMutation.isPending ? "Creating..." : "Create Team"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
