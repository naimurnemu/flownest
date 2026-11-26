"use client";

import { useState } from "react";
import { Eye } from "lucide-react";
import { toast } from "sonner";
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
import { TableSkeleton } from "@/components/feedback/page-skeleton";
import { QueryBoundary } from "@/components/feedback/query-boundary";
import { useRolesQuery } from "@/hooks/api/use-roles";
import {
  useAssignRoleMutation,
  useUpdateUserStatusMutation,
  useUserQuery,
  useUsersQuery,
} from "@/hooks/api/use-users";
import { useAppSelector } from "@/hooks/use-store";
import { getErrorMessage } from "@/lib/api-client";
import { hasPermission } from "@/lib/permissions";

export default function AdminUsersPage() {
  const currentUser = useAppSelector((state) => state.auth.user);
  const canManageUsers = hasPermission(currentUser, "users:manage");
  const canManageRoles = hasPermission(currentUser, "roles:manage");

  const usersQuery = useUsersQuery();
  const rolesQuery = useRolesQuery(canManageRoles);
  const assignRoleMutation = useAssignRoleMutation();
  const updateStatusMutation = useUpdateUserStatusMutation();

  const [inspectUserId, setInspectUserId] = useState<number | null>(null);
  const inspectedUserQuery = useUserQuery(inspectUserId);

  async function handleRoleChange(userId: number, roleId: number) {
    try {
      await assignRoleMutation.mutateAsync({ userId, payload: { roleId } });
      toast.success("User role updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleStatusToggle(userId: number, isActive: boolean) {
    try {
      await updateStatusMutation.mutateAsync({ userId, payload: { isActive } });
      toast.success(isActive ? "User activated" : "User deactivated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Users Management</h1>
        <p className="text-sm text-muted-foreground">
          Inspect user accounts, assign roles, and control active access.
        </p>
      </div>

      <QueryBoundary
        isLoading={usersQuery.isLoading}
        isError={usersQuery.isError}
        error={usersQuery.error}
        data={usersQuery.data}
        loadingFallback={<TableSkeleton rows={6} />}
        isEmpty={(items) => items.length === 0}
        emptyTitle="No users found"
        onRetry={() => usersQuery.refetch()}
      >
        {(users) => (
          <div className="rounded-2xl border bg-card overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">
                        {u.fullName}{" "}
                        {isSelf && (
                          <Badge variant="outline" className="ml-1 text-[10px]">
                            You
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {u.email}
                      </TableCell>
                      <TableCell>
                        {canManageUsers &&
                        canManageRoles &&
                        rolesQuery.data &&
                        !isSelf ? (
                          <Select
                            value={u.role.id ? String(u.role.id) : ""}
                            onValueChange={(val) => {
                              if (val) handleRoleChange(u.id, Number(val));
                            }}
                          >
                            <SelectTrigger size="sm" className="w-36 capitalize">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {rolesQuery.data.map((r) => (
                                <SelectItem
                                  key={r.id}
                                  value={String(r.id)}
                                  className="capitalize"
                                >
                                  {r.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        ) : (
                          <Badge variant="secondary" className="capitalize">
                            {u.role.name}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {canManageUsers ? (
                          <Switch
                            checked={u.isActive}
                            disabled={isSelf || updateStatusMutation.isPending}
                            onCheckedChange={(checked) =>
                              handleStatusToggle(u.id, checked)
                            }
                          />
                        ) : (
                          <Badge variant={u.isActive ? "default" : "outline"}>
                            {u.isActive ? "Active" : "Inactive"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setInspectUserId(u.id)}
                          aria-label="Inspect user"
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
        )}
      </QueryBoundary>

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
              Detailed record fetched from <code>/api/v1/users/:id</code>
            </DialogDescription>
          </DialogHeader>
          {inspectedUserQuery.data ? (
            <div className="space-y-2 text-sm">
              <div>
                <span className="text-muted-foreground">ID:</span>{" "}
                {inspectedUserQuery.data.id}
              </div>
              <div>
                <span className="text-muted-foreground">Full Name:</span>{" "}
                {inspectedUserQuery.data.fullName}
              </div>
              <div>
                <span className="text-muted-foreground">Email:</span>{" "}
                {inspectedUserQuery.data.email}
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
              {inspectedUserQuery.data.createdAt && (
                <div>
                  <span className="text-muted-foreground">Joined:</span>{" "}
                  {new Date(inspectedUserQuery.data.createdAt).toLocaleString()}
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Loading user...</p>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
