"use client";

import { Suspense, use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, GitBranchPlus, Pencil, Send, Trash2 } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DetailSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import { TaskFormDialog } from "@/components/tasks/task-form-dialog";
import {
  useCreateCommentMutation,
  useDeleteCommentMutation,
  useDeleteTaskMutation,
  useTaskActivityQuery,
  useTaskCommentsQuery,
  useTaskQuery,
  useUpdateCommentMutation,
} from "@/hooks/api/use-tasks";
import { useTeamQuery } from "@/hooks/api/use-teams";
import { useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { hasPermission, isManagerUser } from "@/lib/permissions";

function TaskDetailContent({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId: rawTaskId } = use(params);
  const taskId = Number(rawTaskId);

  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);

  const taskQuery = useTaskQuery(taskId);
  const teamId = taskQuery.data?.teamId ?? 0;
  const teamQuery = useTeamQuery(teamId);

  const commentsQuery = useTaskCommentsQuery(taskId);
  const activityQuery = useTaskActivityQuery(taskId);

  const createCommentMutation = useCreateCommentMutation(taskId);
  const updateCommentMutation = useUpdateCommentMutation(taskId);
  const deleteCommentMutation = useDeleteCommentMutation(taskId);
  const deleteTaskMutation = useDeleteTaskMutation();

  const [newComment, setNewComment] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState("");

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [subtaskDialogOpen, setSubtaskDialogOpen] = useState(false);

  const canComment = hasPermission(user, "tasks:comment");
  const canCreateTask = hasPermission(user, "tasks:create");
  const isTeamManager =
    Boolean(teamQuery.data && user && teamQuery.data.managerId === user.id) &&
    isManagerUser(user);

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await createCommentMutation.mutateAsync(newComment.trim());
      setNewComment("");
      toast.success("Comment posted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleUpdateComment(commentId: number) {
    if (!editingContent.trim()) return;
    try {
      await updateCommentMutation.mutateAsync({
        commentId,
        content: editingContent.trim(),
      });
      setEditingCommentId(null);
      toast.success("Comment updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDeleteComment(commentId: number) {
    try {
      await deleteCommentMutation.mutateAsync(commentId);
      toast.success("Comment deleted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDeleteTask() {
    if (!taskQuery.data) return;
    const { teamId: tId, projectId: pId } = taskQuery.data;
    try {
      await deleteTaskMutation.mutateAsync(taskId);
      toast.success("Task deleted");
      router.push(`/teams/${tId}/projects/${pId}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <QueryBoundary
      isLoading={taskQuery.isLoading}
      isError={taskQuery.isError}
      error={taskQuery.error}
      data={taskQuery.data}
      loadingFallback={<DetailSkeleton />}
      onRetry={() => taskQuery.refetch()}
    >
      {(task) => (
        <div className="space-y-6">
          <div className="space-y-2">
            <Link
              href={`/teams/${task.teamId}/projects/${task.projectId}`}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-3.5" />
              Back to Project Tasks
            </Link>

            {task.parentTask && (
              <p className="text-xs text-muted-foreground">
                Parent task:{" "}
                <Link
                  href={`/tasks/${task.parentTask.id}`}
                  className="font-medium text-primary hover:underline"
                >
                  {task.parentTask.title}
                </Link>
              </p>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight">{task.title}</h1>
                  <Badge variant="outline">{task.status}</Badge>
                  <Badge
                    variant={
                      task.priority === "URGENT" || task.priority === "HIGH"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {task.priority}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Created by {task.creator?.fullName ?? "User"} &middot; Assignee:{" "}
                  {task.assignee?.fullName ?? "Unassigned"}
                  {task.lastEditedBy
                    ? ` · Last edited by ${task.lastEditedBy.fullName}`
                    : ""}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {canCreateTask && !task.parentTaskId && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSubtaskDialogOpen(true)}
                  >
                    <GitBranchPlus className="size-4" />
                    Add Subtask
                  </Button>
                )}
                {isTeamManager && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditDialogOpen(true)}
                    >
                      <Pencil className="size-4" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={deleteTaskMutation.isPending}
                      onClick={handleDeleteTask}
                    >
                      <Trash2 className="size-4" />
                      Delete
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
              {task.feature && (
                <CardDescription>Feature: {task.feature}</CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="whitespace-pre-wrap text-sm">
                {task.description || "No description provided."}
              </p>
              {task.labels.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {task.labels.map((label) => (
                    <Badge key={label} variant="secondary">
                      #{label}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {task.subTasks && task.subTasks.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  Subtasks ({task.subTasks.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {task.subTasks.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0"
                  >
                    <Link
                      href={`/tasks/${sub.id}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {sub.title}
                    </Link>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{sub.status}</Badge>
                      <Badge variant="secondary">{sub.priority}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="comments" className="space-y-4">
            <TabsList>
              <TabsTrigger value="comments">
                Comments ({commentsQuery.data?.length ?? 0})
              </TabsTrigger>
              <TabsTrigger value="activity">
                Activity ({activityQuery.data?.length ?? 0})
              </TabsTrigger>
              <TabsTrigger value="edits">
                Edit History ({task.edits?.length ?? 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="comments" className="space-y-4">
              {canComment && (
                <form onSubmit={handleAddComment} className="space-y-2">
                  <Textarea
                    placeholder="Write a comment..."
                    maxLength={5000}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      disabled={createCommentMutation.isPending || !newComment.trim()}
                    >
                      <Send className="size-3.5" />
                      Post Comment
                    </Button>
                  </div>
                </form>
              )}

              <QueryBoundary
                isLoading={commentsQuery.isLoading}
                isError={commentsQuery.isError}
                error={commentsQuery.error}
                data={commentsQuery.data}
                isEmpty={(items) => items.length === 0}
                emptyTitle="No comments yet"
                emptyDescription="Start the discussion on this task."
                onRetry={() => commentsQuery.refetch()}
              >
                {(comments) => (
                  <div className="space-y-3">
                    {comments.map((comment) => {
                      const canModify =
                        comment.authorId === user?.id || isTeamManager;
                      const isEditing = editingCommentId === comment.id;

                      return (
                        <Card key={comment.id}>
                          <CardContent className="space-y-2 p-4">
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <span className="font-medium text-foreground">
                                {comment.author.fullName}
                              </span>
                              <div className="flex items-center gap-2">
                                <span>
                                  {new Date(comment.createdAt).toLocaleString()}
                                </span>
                                {canModify && !isEditing && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="icon-xs"
                                      onClick={() => {
                                        setEditingCommentId(comment.id);
                                        setEditingContent(comment.content);
                                      }}
                                      aria-label="Edit comment"
                                    >
                                      <Pencil className="size-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon-xs"
                                      onClick={() => handleDeleteComment(comment.id)}
                                      aria-label="Delete comment"
                                    >
                                      <Trash2 className="size-3 text-destructive" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>

                            {isEditing ? (
                              <div className="space-y-2">
                                <Textarea
                                  value={editingContent}
                                  onChange={(e) => setEditingContent(e.target.value)}
                                />
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="outline"
                                    size="xs"
                                    onClick={() => setEditingCommentId(null)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    size="xs"
                                    disabled={updateCommentMutation.isPending}
                                    onClick={() => handleUpdateComment(comment.id)}
                                  >
                                    Save
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <p className="whitespace-pre-wrap text-sm">
                                {comment.content}
                              </p>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </QueryBoundary>
            </TabsContent>

            <TabsContent value="activity">
              <QueryBoundary
                isLoading={activityQuery.isLoading}
                isError={activityQuery.isError}
                error={activityQuery.error}
                data={activityQuery.data}
                isEmpty={(items) => items.length === 0}
                emptyTitle="No activity recorded"
                onRetry={() => activityQuery.refetch()}
              >
                {(activities) => (
                  <Card>
                    <CardContent className="divide-y p-4">
                      {activities.map((act) => (
                        <div
                          key={act.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm first:pt-0 last:pb-0"
                        >
                          <div>
                            <span className="font-medium">{act.actor.fullName}</span>{" "}
                            <Badge variant="outline" className="ml-1 text-[11px]">
                              {act.type}
                            </Badge>
                          </div>
                          <span className="text-xs text-muted-foreground">
                            {new Date(act.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </QueryBoundary>
            </TabsContent>

            <TabsContent value="edits">
              {!task.edits || task.edits.length === 0 ? (
                <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted-foreground">
                  No field edits have been made to this task yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {task.edits.map((edit) => (
                    <Card key={edit.id}>
                      <CardContent className="space-y-2 p-4 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            Edited by {edit.editor.fullName}
                          </span>
                          <span>{new Date(edit.createdAt).toLocaleString()}</span>
                        </div>
                        <div className="space-y-1 rounded-xl bg-muted/40 p-3 font-mono">
                          {Object.entries(edit.changes).map(([field, diff]) => (
                            <div key={field}>
                              <span className="font-semibold">{field}:</span>{" "}
                              <span className="text-muted-foreground">
                                {JSON.stringify(diff.old)}
                              </span>{" "}
                              &rarr; <span>{JSON.stringify(diff.new)}</span>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>

          <TaskFormDialog
            open={editDialogOpen}
            onOpenChange={setEditDialogOpen}
            teamId={task.teamId}
            projectId={task.projectId}
            team={teamQuery.data}
            editingTask={task}
          />

          <TaskFormDialog
            open={subtaskDialogOpen}
            onOpenChange={setSubtaskDialogOpen}
            teamId={task.teamId}
            projectId={task.projectId}
            team={teamQuery.data}
            parentTaskId={task.id}
          />
        </div>
      )}
    </QueryBoundary>
  );
}

export default function TaskDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <TaskDetailContent params={params} />
    </Suspense>
  );
}
