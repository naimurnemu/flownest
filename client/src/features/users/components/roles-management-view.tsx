"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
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
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import {
  useCreateRole,
  useDeleteRole,
  useRoles,
  useSystemPermissions,
  useUpdateRole,
  useUpdateRolePermissions,
} from "../hooks/use-users";
import { roleFormSchema, type RoleFormValues } from "../schemas/users.schema";
import type { RoleRecord } from "../types/users.types";

function extractPermissionCodes(role: RoleRecord): string[] {
  const links = role.roles ?? role.permissions ?? [];
  return links
    .map((item) => item.permission?.code)
    .filter((code): code is string => Boolean(code));
}

export function RolesManagementView() {
  const rolesQuery = useRoles();
  const permissionsQuery = useSystemPermissions();

  const createRoleMutation = useCreateRole();
  const updateRoleMutation = useUpdateRole();
  const updatePermissionsMutation = useUpdateRolePermissions();
  const deleteRoleMutation = useDeleteRole();

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [selectedCodes, setSelectedCodes] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [deletingRole, setDeletingRole] = useState<RoleRecord | null>(null);

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues: { name: "", description: "" },
  });

  const roles = rolesQuery.data ?? [];
  const activeRole =
    roles.find((r) => r.id === selectedRoleId) ?? roles[0] ?? null;

  useEffect(() => {
    if (activeRole) {
      setSelectedCodes(extractPermissionCodes(activeRole));
    }
  }, [activeRole?.id, rolesQuery.data]);

  if (rolesQuery.isLoading || permissionsQuery.isLoading) {
    return <LoadingState variant="cards" count={3} />;
  }

  if (rolesQuery.isError || permissionsQuery.isError) {
    const err = rolesQuery.error ?? permissionsQuery.error;
    return (
      <ErrorState
        message={getApiErrorMessage(err)}
        isNoResponse={isNoResponseError(err)}
        onRetry={() => {
          rolesQuery.refetch();
          permissionsQuery.refetch();
        }}
      />
    );
  }

  function openCreateModal() {
    setEditingRole(null);
    form.reset({ name: "", description: "" });
    setModalOpen(true);
  }

  function openEditModal(role: RoleRecord) {
    setEditingRole(role);
    form.reset({ name: role.name, description: role.description ?? "" });
    setModalOpen(true);
  }

  async function onSubmitRole(values: RoleFormValues) {
    try {
      if (editingRole) {
        await updateRoleMutation.mutateAsync({
          roleId: editingRole.id,
          payload: {
            name: values.name,
            description: values.description || undefined,
          },
        });
        toast.success("Role updated");
      } else {
        const created = await createRoleMutation.mutateAsync({
          name: values.name,
          description: values.description || undefined,
        });
        setSelectedRoleId(created.id);
        toast.success("Role created");
      }
      setModalOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmDelete() {
    if (!deletingRole) return;
    try {
      await deleteRoleMutation.mutateAsync(deletingRole.id);
      if (selectedRoleId === deletingRole.id) setSelectedRoleId(null);
      toast.success("Role deleted");
      setDeletingRole(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleSavePermissions() {
    if (!activeRole) return;
    try {
      await updatePermissionsMutation.mutateAsync({
        roleId: activeRole.id,
        payload: { permissions: selectedCodes },
      });
      toast.success("Role permissions saved");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  function togglePermissionCode(code: string, checked: boolean) {
    setSelectedCodes((prev) =>
      checked ? [...prev, code] : prev.filter((item) => item !== code),
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button size="sm" onClick={openCreateModal}>
          <Plus className="size-4" />
          <span>New Role</span>
        </Button>
      </div>

      {roles.length === 0 ? (
        <EmptyState title="No roles configured" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-2.5">
            {roles.map((role) => {
              const isSelected = activeRole?.id === role.id;
              const isAdmin = role.name === "admin";
              return (
                <Card
                  key={role.id}
                  onClick={() => setSelectedRoleId(role.id)}
                  className={`cursor-pointer transition-colors ${
                    isSelected ? "ring-2 ring-primary bg-primary/[0.03]" : ""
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
                            onClick={() => openEditModal(role)}
                            aria-label="Edit role"
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={(role._count?.users ?? 0) > 0}
                            onClick={() => setDeletingRole(role)}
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
                        ? "The admin role grants all system permissions."
                        : "Select the permission codes assigned to this role."}
                    </CardDescription>
                  </div>

                  {activeRole.name !== "admin" && (
                    <Button
                      size="sm"
                      disabled={updatePermissionsMutation.isPending}
                      onClick={handleSavePermissions}
                    >
                      <Save className="size-4" />
                      <span>Save Permissions</span>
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
                        className="flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-sm"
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

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRole ? "Edit Role" : "Create Role"}
            </DialogTitle>
            <DialogDescription>
              Define a unique role name and optional description.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={form.handleSubmit(onSubmitRole)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="role-name">Role name</Label>
              <Input
                id="role-name"
                placeholder="qa-lead"
                aria-invalid={Boolean(form.formState.errors.name)}
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role-description">Description</Label>
              <Input
                id="role-description"
                placeholder="Quality assurance team lead"
                {...form.register("description")}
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
                {editingRole ? "Save Changes" : "Create Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deletingRole !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingRole(null);
        }}
        title={`Delete role "${deletingRole?.name ?? ""}"?`}
        description="This role will be permanently removed."
        confirmLabel="Delete Role"
        isLoading={deleteRoleMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
