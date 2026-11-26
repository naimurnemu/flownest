"use client";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { useSystemPermissions } from "../hooks/use-users";

export function PermissionsCatalogView() {
  const permissionsQuery = useSystemPermissions();

  if (permissionsQuery.isLoading) {
    return <LoadingState variant="table" count={6} />;
  }

  if (permissionsQuery.isError) {
    return (
      <ErrorState
        message={getApiErrorMessage(permissionsQuery.error)}
        isNoResponse={isNoResponseError(permissionsQuery.error)}
        onRetry={() => permissionsQuery.refetch()}
      />
    );
  }

  const permissions = permissionsQuery.data ?? [];
  if (permissions.length === 0) {
    return <EmptyState title="No permissions found" />;
  }

  return (
    <div className="overflow-hidden rounded-3xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Permission Code</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Assigned Roles</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {permissions.map((perm) => {
            const grantedRoles = perm.roles?.map((r) => r.role) ?? [];
            return (
              <TableRow key={perm.id}>
                <TableCell className="font-mono text-xs font-semibold">
                  {perm.code}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {perm.description || "System capability permission"}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    {grantedRoles.length > 0 ? (
                      grantedRoles.map((role) => (
                        <Badge
                          key={role.id}
                          variant="secondary"
                          className="capitalize"
                        >
                          {role.name}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Unassigned
                      </span>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
