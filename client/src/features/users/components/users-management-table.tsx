"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { formatDate, formatDateTime } from "@/lib/utils/format-date";
import {
  useAssignUserRole,
  useRoles,
  useUpdateUserStatus,
  useUser,
  useUsers,
} from "../hooks/use-users";

export function UsersManagementTable() {
  const { data: currentUser } = useCurrentUser();
  const { can } = usePermissions(currentUser);
  const canManageUsers = can(PERMISSIONS.USERS_MANAGE);
  const canManageRoles = can(PERMISSIONS.ROLES_MANAGE);

  const usersQuery = useUsers();
  const rolesQuery = useRoles(canManageRoles);
  const assignRoleMutation = useAssignUserRole();
  const updateStatusMutation = useUpdateUserStatus();

  const [inspectUserId, setInspectUserId] = useState<number | null>(null);
  const inspectedUserQuery = useUser(inspectUserId);

  if (usersQuery.isLoading) {
    return <LoadingState variant="table" count={6} />;
  }

  if (usersQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(usersQuery.error)}
        isNoResponse={isNoResponseError(usersQuery.error)}
        onRetry={() => usersQuery.refetch()}
      />
    );
  }

  const users = usersQuery.data ?? [];
  if (users.length === 0) {
    return <EmptyState title="No registered users found" />;
  }

  async function handleRoleChange(userId: number, roleId: number) {
    try {
      await assignRoleMutation.mutateAsync({ userId, payload: { roleId } });
      toast.success("User role updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleStatusChange(userId: number, isActive: boolean) {
    try {
      await updateStatusMutation.mutateAsync({ userId, payload: { isActive } });
      toast.success(isActive ? "User activated" : "User deactivated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <>
      <div className="overflow-hidden rounded-3xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Active</TableHead>
              <TableHead>Joined</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const isSelf = user.id === currentUser?.id;
              return (
                <TableRow key={user.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5 font-medium">
                      <UserAvatar
                        fullName={user.fullName}
                        email={user.email}
                        size="sm"
                      />
                      <span>{user.fullName}</span>
                      {isSelf && (
                        <Badge variant="outline" className="text-[10px]">
                          You
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell>
                    {canManageUsers &&
                    canManageRoles &&
                    rolesQuery.data &&
                    !isSelf ? (
                      <Select
                        value={user.role.id ? String(user.role.id) : ""}
                        onValueChange={(val) => {
                          if (val) handleRoleChange(user.id, Number(val));
                        }}
                      >
                        <SelectTrigger size="sm" className="w-36 capitalize">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {rolesQuery.data.map((role) => (
                            <SelectItem
                              key={role.id}
                              value={String(role.id)}
                              className="capitalize"
                            >
                              {role.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Badge variant="secondary" className="capitalize">
                        {user.role.name}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {canManageUsers ? (
                      <Switch
                        checked={user.isActive}
                        disabled={isSelf || updateStatusMutation.isPending}
                        onCheckedChange={(checked) =>
                          handleStatusChange(user.id, checked)
                        }
                      />
                    ) : (
                      <Badge variant={user.isActive ? "default" : "outline"}>
                        {user.isActive ? "Active" : "Inactive"}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatDate(user.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => setInspectUserId(user.id)}
                      aria-label="Inspect user details"
                    >
                      <Eye className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={inspectUserId !== null}
        onOpenChange={(open) => {
          if (!open) setInspectUserId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>User Profile Details</DialogTitle>
            <DialogDescription>
              Full account record fetched from <code>/api/v1/users/:id</code>.
            </DialogDescription>
          </DialogHeader>
          {inspectedUserQuery.data ? (
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-3 pb-2">
                <UserAvatar
                  fullName={inspectedUserQuery.data.fullName}
                  email={inspectedUserQuery.data.email}
                  size="lg"
                />
                <div>
                  <p className="font-semibold">
                    {inspectedUserQuery.data.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {inspectedUserQuery.data.email}
                  </p>
                </div>
              </div>
              <div>
                <span className="text-muted-foreground">User ID:</span>{" "}
                {inspectedUserQuery.data.id}
              </div>
              <div>
                <span className="text-muted-foreground">Role:</span>{" "}
                <Badge variant="secondary" className="capitalize">
                  {inspectedUserQuery.data.role.name}
                </Badge>
              </div>
              <div>
                <span className="text-muted-foreground">Status:</span>{" "}
                {inspectedUserQuery.data.isActive ? "Active" : "Inactive"}
              </div>
              <div>
                <span className="text-muted-foreground">Created:</span>{" "}
                {formatDateTime(inspectedUserQuery.data.createdAt)}
              </div>
              <div>
                <span className="text-muted-foreground">Updated:</span>{" "}
                {formatDateTime(inspectedUserQuery.data.updatedAt)}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Loading user...</p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
