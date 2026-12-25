"use client";

import { useEffect, useMemo, useState } from "react";
import { Lock, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import {
  useRoles,
  useSystemPermissions,
  useUpdateRolePermissions,
} from "../hooks/use-users";
import {
  extractRolePermissionCodes,
  groupPermissionsByDomain,
} from "./permission-groups";

function sameSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const setB = new Set(b);
  return a.every((code) => setB.has(code));
}

export function PermissionsCatalogView() {
  const permissionsQuery = useSystemPermissions();
  const rolesQuery = useRoles();
  const updateRolePermissionsMutation = useUpdateRolePermissions();

  const roles = rolesQuery.data ?? [];
  const permissions = permissionsQuery.data ?? [];

  const managerRole = useMemo(
    () => roles.find((r) => r.name.toLowerCase() === "manager"),
    [roles],
  );
  const memberRole = useMemo(
    () => roles.find((r) => r.name.toLowerCase() === "member"),
    [roles],
  );

  const serverManagerCodes = useMemo(
    () => extractRolePermissionCodes(managerRole),
    [managerRole],
  );
  const serverMemberCodes = useMemo(
    () => extractRolePermissionCodes(memberRole),
    [memberRole],
  );

  const [managerCodes, setManagerCodes] = useState<string[]>([]);
  const [memberCodes, setMemberCodes] = useState<string[]>([]);

  useEffect(() => {
    setManagerCodes(serverManagerCodes);
  }, [serverManagerCodes]);

  useEffect(() => {
    setMemberCodes(serverMemberCodes);
  }, [serverMemberCodes]);

  const domainBoxes = useMemo(
    () => groupPermissionsByDomain(permissions),
    [permissions],
  );

  if (permissionsQuery.isLoading || rolesQuery.isLoading) {
    return <LoadingState variant="matrix" count={4} />;
  }

  if (permissionsQuery.isError || rolesQuery.isError) {
    const err = permissionsQuery.error ?? rolesQuery.error;
    return (
      <ErrorState
        message={getApiErrorMessage(err)}
        isNoResponse={isNoResponseError(err)}
        onRetry={() => {
          permissionsQuery.refetch();
          rolesQuery.refetch();
        }}
      />
    );
  }

  if (permissions.length === 0) {
    return <EmptyState title="No permissions configured" />;
  }

  const managerDirty = !sameSet(managerCodes, serverManagerCodes);
  const memberDirty = !sameSet(memberCodes, serverMemberCodes);
  const hasUnsavedChanges = managerDirty || memberDirty;

  function toggleRolePermission(
    target: "manager" | "member",
    code: string,
    checked: boolean,
  ) {
    const setter = target === "manager" ? setManagerCodes : setMemberCodes;
    setter((prev) =>
      checked
        ? prev.includes(code)
          ? prev
          : [...prev, code]
        : prev.filter((item) => item !== code),
    );
  }

  function handleResetChanges() {
    setManagerCodes(serverManagerCodes);
    setMemberCodes(serverMemberCodes);
  }

  async function handleSaveMatrix() {
    try {
      const tasks: Promise<unknown>[] = [];

      if (managerDirty && managerRole) {
        tasks.push(
          updateRolePermissionsMutation.mutateAsync({
            roleId: managerRole.id,
            payload: { permissions: managerCodes },
          }),
        );
      }

      if (memberDirty && memberRole) {
        tasks.push(
          updateRolePermissionsMutation.mutateAsync({
            roleId: memberRole.id,
            payload: { permissions: memberCodes },
          }),
        );
      }

      await Promise.all(tasks);
      toast.success("Permission matrix updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      {/* Legend & Save Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-500/25 bg-slate-500/10 px-3 py-1 font-semibold text-slate-700 dark:text-slate-300">
            1. Action Name
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 font-semibold text-violet-700 dark:text-violet-300">
            2. Admin (Full Access)
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 font-semibold text-sky-700 dark:text-sky-300">
            3. Manager ({managerCodes.length})
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
            4. User ({memberCodes.length})
          </span>
        </div>

        <div className="flex items-center gap-2">
          {hasUnsavedChanges && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={updateRolePermissionsMutation.isPending}
              onClick={handleResetChanges}
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            disabled={
              !hasUnsavedChanges || updateRolePermissionsMutation.isPending
            }
            onClick={handleSaveMatrix}
          >
            <Save className="size-3.5" />
            <span>
              {updateRolePermissionsMutation.isPending
                ? "Saving..."
                : "Save Permissions"}
            </span>
          </Button>
        </div>
      </div>

      {/* Resource Permission Table Boxes */}
      <div className="space-y-6">
        {domainBoxes.map((box) => {
          const BoxIcon = box.icon;

          return (
            <section
              key={box.key}
              className="overflow-hidden rounded-3xl border bg-card shadow-xs"
            >
              {/* Box Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/25 px-6 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
                    <BoxIcon className="size-5" />
                  </div>
                  <div>
                    <h2 className="font-heading text-base font-bold tracking-tight">
                      {box.title}
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {box.subtitle}
                    </p>
                  </div>
                </div>
                <Badge variant="outline">{box.items.length} actions</Badge>
              </div>

              {/* 4-Color Column Matrix Table */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b text-xs font-semibold uppercase tracking-wider">
                      {/* Color 1: Action Name (Slate) */}
                      <th className="w-[46%] border-r border-border/70 bg-slate-500/[0.08] px-6 py-3 text-left text-slate-700 dark:bg-slate-400/[0.08] dark:text-slate-200">
                        Action Name
                      </th>
                      {/* Color 2: Admin (Violet) */}
                      <th className="w-[18%] border-r border-border/70 bg-violet-500/[0.11] px-4 py-3 text-center text-violet-700 dark:bg-violet-500/[0.16] dark:text-violet-300">
                        <span className="inline-flex items-center justify-center gap-1">
                          <span>Admin</span>
                          <Lock className="size-3 opacity-70" />
                        </span>
                      </th>
                      {/* Color 3: Manager (Sky) */}
                      <th className="w-[18%] border-r border-border/70 bg-sky-500/[0.11] px-4 py-3 text-center text-sky-700 dark:bg-sky-500/[0.16] dark:text-sky-300">
                        Manager
                      </th>
                      {/* Color 4: User (Emerald) */}
                      <th className="w-[18%] bg-emerald-500/[0.11] px-4 py-3 text-center text-emerald-700 dark:bg-emerald-500/[0.16] dark:text-emerald-300">
                        User
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border/70">
                    {box.items.map((item) => {
                      const managerChecked = managerCodes.includes(item.code);
                      const memberChecked = memberCodes.includes(item.code);

                      return (
                        <tr
                          key={item.id}
                          className="transition-colors hover:bg-muted/20"
                        >
                          {/* Column 1: Action Name */}
                          <td className="border-r border-border/70 bg-slate-500/[0.03] px-6 py-3.5 dark:bg-slate-400/[0.03]">
                            <p className="font-medium text-foreground">
                              {item.label}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {item.summary}
                            </p>
                          </td>

                          {/* Column 2: Admin Checkbox */}
                          <td className="border-r border-border/70 bg-violet-500/[0.05] px-4 py-3.5 text-center dark:bg-violet-500/[0.08]">
                            <div className="inline-flex items-center justify-center">
                              <Checkbox
                                checked={true}
                                disabled
                                aria-label={`${item.label} — Admin enabled`}
                                className="size-4.5 data-checked:border-violet-600 data-checked:bg-violet-600 dark:data-checked:bg-violet-500"
                              />
                            </div>
                          </td>

                          {/* Column 3: Manager Checkbox */}
                          <td className="border-r border-border/70 bg-sky-500/[0.05] px-4 py-3.5 text-center dark:bg-sky-500/[0.08]">
                            <div className="inline-flex items-center justify-center">
                              <Checkbox
                                checked={managerChecked}
                                disabled={!managerRole}
                                onCheckedChange={(val) =>
                                  toggleRolePermission(
                                    "manager",
                                    item.code,
                                    Boolean(val),
                                  )
                                }
                                aria-label={`${item.label} — Manager permission`}
                                className="size-4.5 border-sky-500/40 bg-background data-checked:border-sky-600 data-checked:bg-sky-600 dark:data-checked:bg-sky-500"
                              />
                            </div>
                          </td>

                          {/* Column 4: User Checkbox */}
                          <td className="bg-emerald-500/[0.05] px-4 py-3.5 text-center dark:bg-emerald-500/[0.08]">
                            <div className="inline-flex items-center justify-center">
                              <Checkbox
                                checked={memberChecked}
                                disabled={!memberRole}
                                onCheckedChange={(val) =>
                                  toggleRolePermission(
                                    "member",
                                    item.code,
                                    Boolean(val),
                                  )
                                }
                                aria-label={`${item.label} — User permission`}
                                className="size-4.5 border-emerald-500/40 bg-background data-checked:border-emerald-600 data-checked:bg-emerald-600 dark:data-checked:bg-emerald-500"
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
