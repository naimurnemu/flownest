"use client";

import { useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { QueryBoundary } from "@/components/feedback/query-boundary";
import {
  useCreateRoleMutation,
  useDeleteRoleMutation,
  usePermissionsQuery,
  useRolesQuery,
  useUpdateRoleMutation,
  useUpdateRolePermissionsMutation,
} from "@/hooks/api/use-roles";
import { getErrorMessage } from "@/lib/api-client";
import type { RoleItem } from "@/types/api";

function extractPermissionCodes(role: RoleItem): string[] {
  const links = role.roles ?? role.permissions ?? [];
  return links
    .map((item) => item.permission?.code)
    .filter((code): code is string => Boolean(code));
}

export default function AdminRolesPage() {
  const rolesQuery = useRolesQuery();
  const permissionsQuery = usePermissionsQuery();

  const createRoleMutation = useCreateRoleMutation();
  const updateRoleMutation = useUpdateRoleMutation();
  const updatePermissionsMutation = useUpdateRolePermissionsMutation();
  const deleteRoleMutation = useDeleteRoleMutation();

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleItem | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDesc, setRoleDesc] = useState("");

  const roles = rolesQuery.data ?? [];
  const activeRole =
    roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null;

  useEffect(() => {
    if (activeRole) {
      setSelectedCodes(extractPermissionCodes(activeRole));
    }
  }, [activeRole?.id, rolesQuery.data]);

  function openCreateRole() {
    setEditingRole(null);
    setRoleName("");
    setRoleDesc("");
    setModalOpen(true);
  }

  function openEditRole(role: RoleItem) {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleDesc(role.description ?? "");
    setModalOpen(true);
  }

  async function handleSaveRole(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingRole) {
        await updateRoleMutation.mutateAsync({
          roleId: editingRole.id,
          payload: {
            name: roleName.trim(),
            description: roleDesc.trim() || undefined,
          },
        });
        toast.success("Role updated");
      } else {
        const created = await createRoleMutation.mutateAsync({
          name: roleName.trim(),
          description: roleDesc.trim() || undefined,
        });
        setSelectedRoleId(created.id);
        toast.success("Role created");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  async function handleDeleteRole(roleId: number) {
    try {
      await deleteRoleMutation.mutateAsync(roleId);
      if (selectedRoleId === roleId) setSelectedRoleId(null);
      toast.success("Role deleted");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  function togglePermissionCode(code: string, checked: boolean) {
    setSelectedCodes((prev) =>
      checked ? [...prev, code] : prev.filter((item) => item !== code),
    );
  }

  async function handleSavePermissions() {
    if (!activeRole) return;
    try {
      await updatePermissionsMutation.mutateAsync({
        roleId: activeRole.id,
        payload: { permissions: selectedCodes },
      });
      toast.success("Permissions updated");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Roles &amp; Permissions
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage RBAC roles and assign fine-grained system permissions.
          </p>
        </div>

        <Button size="sm" onClick={openCreateRole}>
          <Plus className="size-4" />
          New Role
        </Button>
      </div>

      <QueryBoundary
        isLoading={rolesQuery.isLoading || permissionsQuery.isLoading}
        isError={rolesQuery.isError || permissionsQuery.isError}
        error={rolesQuery.error ?? permissionsQuery.error}
        data={rolesQuery.data}
        isEmpty={(items) => items.length === 0}
        emptyTitle="No roles configured"
        onRetry={() => {
          rolesQuery.refetch();
          permissionsQuery.refetch();
        }}
      >
        {(roleList) => (
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="space-y-2.5">
              {roleList.map((role) => {
                const selected = activeRole?.id === role.id;
                const isAdmin = role.name === "admin";
                return (
                  <Card
                    key={role.id}
                    onClick={() => setSelectedRoleId(role.id)}
                    className={`cursor-pointer transition-colors ${
                      selected ? "border-primary bg-primary/[0.03]" : ""
                    }`}
                  >
                    <CardHeader className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base capitalize">
                            {role.name}
                          </CardTitle>
                          <Badge variant="outline">
                            {role._count?.users ?? 0} users
                          </Badge>
                        </div>

                        {!isAdmin && (
                          <div
                            className="flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => openEditRole(role)}
                              aria-label="Edit role"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              disabled={(role._count?.users ?? 0) > 0}
                              onClick={() => handleDeleteRole(role.id)}
                              aria-label="Delete role"
                            >
                              <Trash2 className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        )}
                      </div>
                      {role.description && (
                        <CardDescription>{role.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                );
              })}
            </div>

            <div className="lg:col-span-2">
              {activeRole && (
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
                    <div>
                      <CardTitle className="text-base capitalize">
                        Permissions for {activeRole.name}
                      </CardTitle>
                      <CardDescription>
                        {activeRole.name === "admin"
                          ? "Admin permissions are locked and cannot be modified."
                          : "Select the permissions granted to users with this role."}
                      </CardDescription>
                    </div>
                    {activeRole.name !== "admin" && (
                      <Button
                        size="sm"
                        disabled={updatePermissionsMutation.isPending}
                        onClick={handleSavePermissions}
                      >
                        <Save className="size-4" />
                        Save Permissions
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="grid gap-3 sm:grid-cols-2">
                    {(permissionsQuery.data ?? []).map((perm) => {
                      const checked = selectedCodes.includes(perm.code);
                      const disabled = activeRole.name === "admin";
                      return (
                        <label
                          key={perm.id}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm"
                        >
                          <Checkbox
                            checked={checked}
                            disabled={disabled}
                            onCheckedChange={(val) =>
                              togglePermissionCode(perm.code, val)
                            }
                          />
                          <div className="space-y-0.5">
                            <div className="font-mono text-xs font-semibold">
                              {perm.code}
                            </div>
                            {perm.description && (
                              <div className="text-xs text-muted-foreground">
                                {perm.description}
                              </div>
                            )}
                          </div>
                        </label>
                      );
                    })}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </QueryBoundary>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRole ? "Edit role" : "Create new role"}
            </DialogTitle>
            <DialogDescription>
              Define a role name and optional summary description.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveRole} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="role-name">Role name</Label>
              <Input
                id="role-name"
                required
                maxLength={50}
                placeholder="qa-lead"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role-desc">Description</Label>
              <Input
                id="role-desc"
                maxLength={255}
                placeholder="Quality assurance team lead"
                value={roleDesc}
                onChange={(e) => setRoleDesc(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createRoleMutation.isPending || updateRoleMutation.isPending
                }
              >
                {editingRole ? "Save Role" : "Create Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
