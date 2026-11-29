"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  Briefcase,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  Save,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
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
  CardFooter,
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
import { APP_ROUTES } from "@/lib/constants/routes";
import { cn } from "@/lib/utils/cn";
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
import {
  extractRolePermissionCodes,
  groupPermissionsByDomain,
} from "./permission-groups";

const CORE_ROLE_NAMES = ["admin", "manager", "member"] as const;

const CORE_ROLE_DESCRIPTIONS: Record<string, string> = {
  admin:
    "Full organization governance, account management, and role administration.",
  manager:
    "Creates teams and projects, invites members, and oversees task delivery.",
  member:
    "Collaborates inside joined teams, updates tasks, and participates in discussions.",
};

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
  const permissions = permissionsQuery.data ?? [];

  const coreRoles = useMemo(() => {
    return CORE_ROLE_NAMES.map((name) =>
      roles.find((r) => r.name.toLowerCase() === name),
    ).filter((r): r is RoleRecord => Boolean(r));
  }, [roles]);

  const customRoles = useMemo(() => {
    return roles.filter(
      (r) =>
        !CORE_ROLE_NAMES.includes(
          r.name.toLowerCase() as (typeof CORE_ROLE_NAMES)[number],
        ),
    );
  }, [roles]);

  const activeRole =
    roles.find((r) => r.id === selectedRoleId) ??
    coreRoles.find((r) => r.name.toLowerCase() === "manager") ??
    roles[0] ??
    null;

  useEffect(() => {
    if (activeRole) {
      if (activeRole.name.toLowerCase() === "admin") {
        setSelectedCodes(permissions.map((p) => p.code));
      } else {
        setSelectedCodes(extractRolePermissionCodes(activeRole));
      }
    }
  }, [activeRole, permissions]);

  const domainGroups = useMemo(
    () => groupPermissionsByDomain(permissions),
    [permissions],
  );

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

  if (roles.length === 0) {
    return <EmptyState title="No roles configured" />;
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
        toast.success("Custom role created");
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
      toast.success(`Saved capabilities for ${activeRole.name}`);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  function togglePermissionCode(code: string, checked: boolean) {
    setSelectedCodes((prev) =>
      checked
        ? prev.includes(code)
          ? prev
          : [...prev, code]
        : prev.filter((item) => item !== code),
    );
  }

  function toggleGroupCodes(codes: string[], checkAll: boolean) {
    setSelectedCodes((prev) => {
      if (checkAll) {
        return Array.from(new Set([...prev, ...codes]));
      }
      const removeSet = new Set(codes);
      return prev.filter((c) => !removeSet.has(c));
    });
  }

  const isActiveAdmin = activeRole?.name.toLowerCase() === "admin";

  return (
    <div className="space-y-8">
      {/* 1. Core System Roles Overview Cards */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-base font-bold">
              Core Workspace Roles
            </h2>
            <p className="text-xs text-muted-foreground">
              Built-in access tiers mapped to Admins, Managers, and Users.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={APP_ROUTES.admin.permissions}>
              <Button variant="outline" size="sm">
                <KeyRound className="size-3.5" />
                <span>Open 4-Column Matrix</span>
              </Button>
            </Link>
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="size-4" />
              <span>New Custom Role</span>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {coreRoles.map((role) => {
            const lower = role.name.toLowerCase();
            const isSelected = activeRole?.id === role.id;
            const rolePermCount =
              lower === "admin"
                ? permissions.length
                : extractRolePermissionCodes(role).length;

            const directoryHref =
              lower === "admin"
                ? APP_ROUTES.admin.admins
                : lower === "manager"
                  ? APP_ROUTES.admin.managers
                  : APP_ROUTES.admin.users;

            const RoleIcon =
              lower === "admin"
                ? ShieldCheck
                : lower === "manager"
                  ? Briefcase
                  : Users;

            const accentClasses =
              lower === "admin"
                ? "from-violet-500/[0.08] border-violet-500/20 text-violet-600 dark:text-violet-400"
                : lower === "manager"
                  ? "from-sky-500/[0.08] border-sky-500/20 text-sky-600 dark:text-sky-400"
                  : "from-emerald-500/[0.08] border-emerald-500/20 text-emerald-600 dark:text-emerald-400";

            return (
              <Card
                key={role.id}
                onClick={() => setSelectedRoleId(role.id)}
                className={cn(
                  "cursor-pointer border bg-gradient-to-br via-card to-card transition-all hover:shadow-md",
                  accentClasses,
                  isSelected && "ring-2 ring-primary",
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex size-10 items-center justify-center rounded-2xl bg-background/90 shadow-2xs ring-1 ring-border">
                      <RoleIcon className="size-5" />
                    </div>
                    <Badge variant="secondary">
                      {role._count?.users ?? 0} accounts
                    </Badge>
                  </div>
                  <CardTitle className="pt-2 font-heading text-lg font-bold capitalize text-foreground">
                    {lower === "member" ? "User (Member)" : role.name}
                  </CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {role.description || CORE_ROLE_DESCRIPTIONS[lower]}
                  </CardDescription>
                </CardHeader>

                <CardFooter className="mt-auto flex items-center justify-between border-t border-border/50 pt-3 text-xs">
                  <span className="font-medium text-muted-foreground">
                    {rolePermCount} of {permissions.length} capabilities
                  </span>
                  <Link
                    href={directoryHref}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary"
                  >
                    <span>Directory</span>
                    <ArrowRight className="size-3" />
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 2. Custom Roles + Selected Role Capability Inspector */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Custom Roles */}
        <div className="space-y-3 lg:col-span-4">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Custom Roles ({customRoles.length})
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="text-xs font-semibold text-primary hover:underline"
            >
              + Add Custom
            </button>
          </div>

          {customRoles.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-muted/20 p-5 text-center text-xs text-muted-foreground">
              Need specialized access like QA Lead or Viewer? Create a custom
              role above, or select a Core Role card to adjust its capabilities.
            </div>
          ) : (
            <div className="space-y-2">
              {customRoles.map((role) => {
                const isSelected = activeRole?.id === role.id;
                return (
                  <div
                    key={role.id}
                    onClick={() => setSelectedRoleId(role.id)}
                    className={cn(
                      "flex cursor-pointer items-center justify-between rounded-2xl border p-3.5 transition-all",
                      isSelected
                        ? "border-primary bg-primary/[0.06] ring-1 ring-primary"
                        : "bg-card hover:bg-muted/40",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold capitalize">
                          {role.name}
                        </p>
                        <Badge variant="outline" className="text-[10px]">
                          {role._count?.users ?? 0} users
                        </Badge>
                      </div>
                      {role.description && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {role.description}
                        </p>
                      )}
                    </div>

                    <div
                      className="ml-2 flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => openEditModal(role)}
                        aria-label="Edit custom role"
                      >
                        <Pencil className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={(role._count?.users ?? 0) > 0}
                        onClick={() => setDeletingRole(role)}
                        aria-label="Delete custom role"
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Domain-Grouped Capabilities Editor */}
        <div className="lg:col-span-8">
          {activeRole && (
            <Card>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 border-b pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="font-heading text-lg font-bold capitalize">
                      {activeRole.name === "member"
                        ? "User (Member)"
                        : activeRole.name}{" "}
                      Capabilities
                    </CardTitle>
                    {isActiveAdmin && (
                      <Badge variant="secondary" className="gap-1">
                        <Lock className="size-3" />
                        Locked System Role
                      </Badge>
                    )}
                  </div>
                  <CardDescription>
                    {isActiveAdmin
                      ? "Administrators automatically hold every workspace capability."
                      : `Selected ${selectedCodes.length} of ${permissions.length} available capabilities for this role.`}
                  </CardDescription>
                </div>

                {!isActiveAdmin && (
                  <Button
                    size="sm"
                    disabled={updatePermissionsMutation.isPending}
                    onClick={handleSavePermissions}
                  >
                    <Save className="size-4" />
                    <span>
                      {updatePermissionsMutation.isPending
                        ? "Saving..."
                        : "Save Role Capabilities"}
                    </span>
                  </Button>
                )}
              </CardHeader>

              <CardContent className="space-y-5 pt-2">
                {domainGroups.map((group) => {
                  const GroupIcon = group.icon;
                  const groupCodes = group.items.map((i) => i.code);
                  const enabledInGroup = groupCodes.filter((c) =>
                    selectedCodes.includes(c),
                  ).length;
                  const allGroupSelected =
                    groupCodes.length > 0 &&
                    enabledInGroup === groupCodes.length;

                  return (
                    <div
                      key={group.key}
                      className="overflow-hidden rounded-2xl border bg-muted/15"
                    >
                      <div className="flex items-center justify-between border-b bg-muted/30 px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <GroupIcon className="size-4 text-primary" />
                          <span className="text-sm font-semibold">
                            {group.title}
                          </span>
                          <Badge variant="outline" className="text-[10px]">
                            {enabledInGroup}/{groupCodes.length}
                          </Badge>
                        </div>

                        {!isActiveAdmin && (
                          <button
                            type="button"
                            onClick={() =>
                              toggleGroupCodes(groupCodes, !allGroupSelected)
                            }
                            className="text-xs font-medium text-primary hover:underline"
                          >
                            {allGroupSelected ? "Clear group" : "Select all"}
                          </button>
                        )}
                      </div>

                      <div className="grid gap-2 p-3 sm:grid-cols-2">
                        {group.items.map((item) => {
                          const checked = selectedCodes.includes(item.code);
                          return (
                            <label
                              key={item.id}
                              className={cn(
                                "flex items-start gap-3 rounded-xl border bg-background p-3 text-sm transition-colors",
                                !isActiveAdmin &&
                                  "cursor-pointer hover:border-primary/40",
                                checked && "border-primary/30 bg-primary/[0.02]",
                              )}
                            >
                              <Checkbox
                                checked={checked}
                                disabled={isActiveAdmin}
                                onCheckedChange={(val) =>
                                  togglePermissionCode(item.code, Boolean(val))
                                }
                                className="mt-0.5"
                              />
                              <div className="space-y-0.5">
                                <p className="text-xs font-semibold text-foreground">
                                  {item.label}
                                </p>
                                <p className="text-[11px] leading-snug text-muted-foreground">
                                  {item.summary}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Create / Edit Role Modal */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingRole ? "Edit Role" : "Create Custom Role"}
            </DialogTitle>
            <DialogDescription>
              Give this role a clear name and describe who in your organization
              should receive it.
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
                placeholder="project-coordinator"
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
                placeholder="Coordinates schedules and reviews task boards"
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
        title={`Delete custom role "${deletingRole?.name ?? ""}"?`}
        description="This custom role will be permanently removed from your workspace."
        confirmLabel="Delete Role"
        isLoading={deleteRoleMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
