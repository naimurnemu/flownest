"use client";

import { useState } from "react";
import { Pencil, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { formatDateTime } from "@/lib/utils/format-date";
import {
  useCreateComment,
  useDeleteComment,
  useTaskComments,
  useUpdateComment,
} from "../hooks/use-comments";

interface TaskCommentsPanelProps {
  taskId: number;
  currentUserId?: number;
  canComment: boolean;
  isTeamManager: boolean;
}

export function TaskCommentsPanel({
  taskId,
  currentUserId,
  canComment,
  isTeamManager,
}: TaskCommentsPanelProps) {
  const commentsQuery = useTaskComments(taskId);
  const createMutation = useCreateComment(taskId);
  const updateMutation = useUpdateComment(taskId);
  const deleteMutation = useDeleteComment(taskId);

  const [newContent, setNewContent] = useState("");
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(
    null,
  );

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newContent.trim()) return;
    try {
      await createMutation.mutateAsync(newContent.trim());
      setNewContent("");
      toast.success("Comment posted");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleUpdate(commentId: number) {
    if (!editingContent.trim()) return;
    try {
      await updateMutation.mutateAsync({
        commentId,
        content: editingContent.trim(),
      });
      setEditingCommentId(null);
      toast.success("Comment updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmDelete() {
    if (deletingCommentId === null) return;
    try {
      await deleteMutation.mutateAsync(deletingCommentId);
      setDeletingCommentId(null);
      toast.success("Comment deleted");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-4">
      {canComment && (
        <form onSubmit={handleCreate} className="space-y-2">
          <Textarea
            placeholder="Write a comment..."
            maxLength={5000}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={createMutation.isPending || !newContent.trim()}
            >
              <Send className="size-3.5" />
              <span>Post Comment</span>
            </Button>
          </div>
        </form>
      )}

      {commentsQuery.isLoading ? (
        <LoadingState variant="feed" count={3} />
      ) : commentsQuery.isError ? (
        <ErrorState
          message={getApiErrorMessage(commentsQuery.error)}
          isNoResponse={isNoResponseError(commentsQuery.error)}
          onRetry={() => commentsQuery.refetch()}
        />
      ) : !commentsQuery.data || commentsQuery.data.length === 0 ? (
        <EmptyState
          title="No comments yet"
          description="Start the discussion on this task."
        />
      ) : (
        <div className="space-y-3">
          {commentsQuery.data.map((comment) => {
            const canModify =
              comment.authorId === currentUserId || isTeamManager;
            const isEditing = editingCommentId === comment.id;

            return (
              <Card key={comment.id}>
                <CardContent className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <UserAvatar
                        fullName={comment.author.fullName}
                        email={comment.author.email}
                        avatarUrl={comment.author.avatarUrl}
                        size="sm"
                      />
                      <span className="font-medium text-foreground">
                        {comment.author.fullName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span>{formatDateTime(comment.createdAt)}</span>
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
                            onClick={() => setDeletingCommentId(comment.id)}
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
                          disabled={updateMutation.isPending}
                          onClick={() => handleUpdate(comment.id)}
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

      <ConfirmDialog
        open={deletingCommentId !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingCommentId(null);
        }}
        title="Delete comment?"
        description="This comment will be removed from the task discussion."
        confirmLabel="Delete Comment"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
