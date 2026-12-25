"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Briefcase,
  CheckCircle2,
  Eye,
  KeyRound,
  Mail,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingState } from "@/components/shared/loading-state";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentUser } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { getApiErrorMessage, isNoResponseError } from "@/lib/api/api-error";
import { PERMISSIONS } from "@/lib/auth/permissions";
import { formatDate, formatDateTime } from "@/lib/utils/format-date";
import {
  useAssignUserRole,
  useCreateUser,
  useRemoveUser,
  useRoles,
  useSendUserPasswordReset,
  useUpdateUserStatus,
  useUser,
  useUsers,
} from "../hooks/use-users";
import {
  createAdminUserFormSchema,
  type CreateAdminUserFormValues,
} from "../schemas/users.schema";
import type { UserRecord } from "../types/users.types";

type DirectoryScope = "users" | "managers" | "admins";

interface RoleScopedDirectoryProps {
  scope: DirectoryScope;
}

function RoleScopedDirectory({ scope }: RoleScopedDirectoryProps) {
  const { data: currentUser } = useCurrentUser();
  const { can } = usePermissions(currentUser);
  const canManageUsers = can(PERMISSIONS.USERS_MANAGE);
  const canManageRoles = can(PERMISSIONS.ROLES_MANAGE);

  const usersQuery = useUsers();
  const rolesQuery = useRoles(canManageRoles);
  const createUserMutation = useCreateUser();
  const assignRoleMutation = useAssignUserRole();
  const updateStatusMutation = useUpdateUserStatus();
  const sendResetMutation = useSendUserPasswordReset();
  const removeUserMutation = useRemoveUser();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">(
    "all",
  );
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [promoteCandidateId, setPromoteCandidateId] = useState<string>("");
  const [inspectUserId, setInspectUserId] = useState<number | null>(null);
  const [removingUser, setRemovingUser] = useState<UserRecord | null>(null);
  const [revokingAdmin, setRevokingAdmin] = useState<UserRecord | null>(null);

  const inspectedUserQuery = useUser(inspectUserId);

  const defaultRoleName =
    scope === "admins" ? "admin" : scope === "managers" ? "manager" : "member";

  const createForm = useForm<CreateAdminUserFormValues>({
    resolver: zodResolver(createAdminUserFormSchema),
    defaultValues: {
      fullName: "",
      email: "",
      roleName: defaultRoleName,
      password: "",
    },
  });

  const allUsers = usersQuery.data ?? [];
  const allRoles = rolesQuery.data ?? [];

  const scopedUsers = useMemo(() => {
    return allUsers.filter((u) => {
      const rName = u.role.name.toLowerCase();
      if (scope === "admins") return rName === "admin";
      if (scope === "managers") return rName === "manager";
      return rName !== "admin" && rName !== "manager";
    });
  }, [allUsers, scope]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedUsers.filter((u) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" ? u.isActive : !u.isActive);
      const matchesSearch =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.name.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [scopedUsers, searchQuery, statusFilter]);

  const promotableUsers = useMemo(() => {
    if (scope === "admins") {
      return allUsers.filter((u) => u.role.name.toLowerCase() !== "admin" && u.isActive);
    }
    if (scope === "managers") {
      return allUsers.filter((u) => u.role.name.toLowerCase() !== "manager" && u.isActive);
    }
    return [];
  }, [allUsers, scope]);

  const activeAdminsCount = useMemo(
    () =>
      allUsers.filter(
        (u) => u.role.name.toLowerCase() === "admin" && u.isActive,
      ).length,
    [allUsers],
  );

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

  const activeCount = scopedUsers.filter((u) => u.isActive).length;
  const totalManagedTeams = scopedUsers.reduce(
    (sum, u) => sum + (u._count?.managedTeams ?? 0),
    0,
  );
  const totalAssignedTasks = scopedUsers.reduce(
    (sum, u) => sum + (u._count?.assignedTasks ?? 0),
    0,
  );

  function openAddDialog() {
    createForm.reset({
      fullName: "",
      email: "",
      roleName: defaultRoleName,
      password: "",
    });
    setPromoteCandidateId("");
    setAddModalOpen(true);
  }

  async function onSubmitCreateUser(values: CreateAdminUserFormValues) {
    try {
      const res = await createUserMutation.mutateAsync({
        fullName: values.fullName,
        email: values.email,
        roleName: values.roleName,
        password: values.password?.trim() || undefined,
      });
      toast.success(res.message);
      setAddModalOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handlePromoteExisting() {
    const userId = Number(promoteCandidateId);
    if (!userId) return;

    const targetRole = allRoles.find(
      (r) => r.name.toLowerCase() === defaultRoleName,
    );
    if (!targetRole) {
      toast.error(`Unable to find ${defaultRoleName} role`);
      return;
    }

    try {
      await assignRoleMutation.mutateAsync({
        userId,
        payload: { roleId: targetRole.id },
      });
      toast.success(
        scope === "admins"
          ? "Member promoted to Administrator"
          : "Member promoted to Manager",
      );
      setAddModalOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleRoleChange(userId: number, roleId: number) {
    try {
      await assignRoleMutation.mutateAsync({ userId, payload: { roleId } });
      toast.success("Account role updated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleStatusChange(userId: number, isActive: boolean) {
    try {
      await updateStatusMutation.mutateAsync({ userId, payload: { isActive } });
      toast.success(isActive ? "Account activated" : "Account deactivated");
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleSendPasswordReset(user: UserRecord) {
    try {
      const res = await sendResetMutation.mutateAsync(user.id);
      toast.success(res.message);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmRevokeAdmin() {
    if (!revokingAdmin) return;
    const memberRole = allRoles.find((r) => r.name.toLowerCase() === "member");
    if (!memberRole) {
      toast.error("Default member role was not found");
      return;
    }

    try {
      await assignRoleMutation.mutateAsync({
        userId: revokingAdmin.id,
        payload: { roleId: memberRole.id },
      });
      toast.success(
        `${revokingAdmin.fullName} is now a standard workspace user.`,
      );
      setRevokingAdmin(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  async function handleConfirmRemoveUser() {
    if (!removingUser) return;
    try {
      const res = await removeUserMutation.mutateAsync(removingUser.id);
      toast.success(res.message);
      setRemovingUser(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }

  const addButtonLabel =
    scope === "admins"
      ? "Add Admin"
      : scope === "managers"
        ? "Add Manager"
        : "Add User";

  const selectableUserRoles = allRoles.filter((r) => {
    const lower = r.name.toLowerCase();
    return lower !== "admin" && lower !== "manager";
  });

  return (
    <div className="space-y-6">
      {/* Scope Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card size="sm" className="border bg-gradient-to-br from-primary/[0.06] via-card to-card">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider">
              {scope === "admins"
                ? "Total Administrators"
                : scope === "managers"
                  ? "Total Managers"
                  : "Workspace Users"}
            </CardDescription>
            {scope === "admins" ? (
              <ShieldCheck className="size-4 text-primary" />
            ) : scope === "managers" ? (
              <Briefcase className="size-4 text-primary" />
            ) : (
              <Users className="size-4 text-primary" />
            )}
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-bold">{scopedUsers.length}</p>
          </CardContent>
        </Card>

        <Card size="sm" className="border bg-gradient-to-br from-emerald-500/[0.06] via-card to-card">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider">
              Active Accounts
            </CardDescription>
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
          </CardHeader>
          <CardContent>
            <p className="font-heading text-3xl font-bold">{activeCount}</p>
          </CardContent>
        </Card>

        <Card size="sm" className="border bg-gradient-to-br from-sky-500/[0.06] via-card to-card">
          <CardHeader className="flex flex-row items-center justify-between pb-1">
            <CardDescription className="text-xs font-semibold uppercase tracking-wider">
              {scope === "admins"
                ? "Admin Safeguard"
                : scope === "managers"
                  ? "Teams Led"
                  : "Assigned Tasks"}
            </CardDescription>
            <KeyRound className="size-4 text-sky-600 dark:text-sky-400" />
          </CardHeader>
          <CardContent>
            {scope === "admins" ? (
              <div className="flex items-center gap-2 pt-1">
                <Badge variant={activeAdminsCount <= 1 ? "secondary" : "default"}>
                  {activeAdminsCount <= 1
                    ? "Last Active Admin Protected"
                    : `${activeAdminsCount} Active Admins`}
                </Badge>
              </div>
            ) : (
              <p className="font-heading text-3xl font-bold">
                {scope === "managers" ? totalManagedTeams : totalAssignedTasks}
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Search, Filter & Primary Add Action */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${scope} by name or email...`}
              className="w-64 pl-9"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) setStatusFilter(val as "all" | "active" | "inactive");
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue>
                {statusFilter === "all"
                  ? "All Status"
                  : statusFilter === "active"
                    ? "Active Only"
                    : "Inactive Only"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active Only</SelectItem>
              <SelectItem value="inactive">Inactive Only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {canManageUsers && (
          <Button size="sm" onClick={openAddDialog}>
            <UserPlus className="size-4" />
            <span>{addButtonLabel}</span>
          </Button>
        )}
      </div>

      {/* Scoped Directory Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          title={`No ${scope} match your view`}
          description={
            scope === "admins"
              ? "Add another administrator or adjust your search filter."
              : scope === "managers"
                ? "Create a manager account or promote an existing team member."
                : "Add a workspace user—they will receive an email with their password and a reset link."
          }
          action={
            canManageUsers ? (
              <Button size="sm" onClick={openAddDialog}>
                <Plus className="size-4" />
                <span>{addButtonLabel}</span>
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-3xl border bg-card shadow-xs">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead>
                  {scope === "admins"
                    ? "Administrator"
                    : scope === "managers"
                      ? "Manager"
                      : "User"}
                </TableHead>
                <TableHead>Email</TableHead>
                {scope === "managers" && <TableHead>Teams Led</TableHead>}
                {scope === "users" && <TableHead>Workspace Activity</TableHead>}
                <TableHead>Role</TableHead>
                <TableHead>Active</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => {
                const isSelf = user.id === currentUser?.id;
                const isProtectedLastAdmin =
                  scope === "admins" && user.isActive && activeAdminsCount <= 1;

                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5 font-medium">
                        <UserAvatar
                          fullName={user.fullName}
                          email={user.email}
                          avatarUrl={user.avatarUrl}
                          size="sm"
                        />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span>{user.fullName}</span>
                            {isSelf && (
                              <Badge variant="outline" className="text-[10px]">
                                You
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="text-muted-foreground">
                      {user.email}
                    </TableCell>

                    {scope === "managers" && (
                      <TableCell>
                        <Badge variant="secondary">
                          {user._count?.managedTeams ?? 0} teams
                        </Badge>
                      </TableCell>
                    )}

                    {scope === "users" && (
                      <TableCell className="text-xs text-muted-foreground">
                        {user._count?.teamMembership ?? 0} teams &middot;{" "}
                        {user._count?.assignedTasks ?? 0} tasks
                      </TableCell>
                    )}

                    <TableCell>
                      {canManageUsers &&
                      canManageRoles &&
                      allRoles.length > 0 &&
                      !isSelf &&
                      !isProtectedLastAdmin ? (
                        <Select
                          value={user.role.id ? String(user.role.id) : ""}
                          onValueChange={(val) => {
                            if (val) handleRoleChange(user.id, Number(val));
                          }}
                        >
                          <SelectTrigger size="sm" className="w-36 capitalize">
                            <SelectValue>
                              {user.role.name === "member"
                                ? "User"
                                : user.role.name}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {allRoles.map((role) => (
                              <SelectItem
                                key={role.id}
                                value={String(role.id)}
                                className="capitalize"
                              >
                                {role.name === "member" ? "User" : role.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge
                          variant={scope === "admins" ? "default" : "secondary"}
                          className="capitalize"
                        >
                          {user.role.name}
                        </Badge>
                      )}
                    </TableCell>

                    <TableCell>
                      {canManageUsers ? (
                        <Switch
                          checked={user.isActive}
                          disabled={
                            isSelf ||
                            isProtectedLastAdmin ||
                            updateStatusMutation.isPending
                          }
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
                      <div className="inline-flex items-center justify-end gap-1">
                        {canManageUsers && user.isActive && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            disabled={sendResetMutation.isPending}
                            onClick={() => handleSendPasswordReset(user)}
                            title="Email password reset link"
                            aria-label="Email password reset link"
                          >
                            <Mail className="size-3.5 text-primary" />
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => setInspectUserId(user.id)}
                          title="Inspect account details"
                          aria-label="Inspect account details"
                        >
                          <Eye className="size-3.5" />
                        </Button>

                        {canManageUsers &&
                          scope === "admins" &&
                          !isSelf &&
                          !isProtectedLastAdmin && (
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => setRevokingAdmin(user)}
                              title="Remove admin access and convert to standard user"
                            >
                              <ShieldOff className="size-3" />
                              <span>Remove Admin</span>
                            </Button>
                          )}

                        {canManageUsers && !isSelf && !isProtectedLastAdmin && (
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setRemovingUser(user)}
                            title="Delete account"
                            aria-label="Delete account"
                          >
                            <Trash2 className="size-3.5 text-destructive" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Add User / Manager / Admin Dialog */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {scope === "admins"
                ? "Add System Administrator"
                : scope === "managers"
                  ? "Add Team Manager"
                  : "Add Workspace User"}
            </DialogTitle>
            <DialogDescription>
              New accounts automatically receive a welcome email with a temporary
              password and a secure link to reset their password.
            </DialogDescription>
          </DialogHeader>

          {scope === "users" ? (
            <form
              onSubmit={createForm.handleSubmit(onSubmitCreateUser)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="create-user-name">Full name</Label>
                <Input
                  id="create-user-name"
                  placeholder="Alex Morgan"
                  aria-invalid={Boolean(createForm.formState.errors.fullName)}
                  {...createForm.register("fullName")}
                />
                {createForm.formState.errors.fullName && (
                  <p className="text-xs text-destructive">
                    {createForm.formState.errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="create-user-email">Email address</Label>
                <Input
                  id="create-user-email"
                  type="email"
                  placeholder="alex@company.com"
                  aria-invalid={Boolean(createForm.formState.errors.email)}
                  {...createForm.register("email")}
                />
                {createForm.formState.errors.email && (
                  <p className="text-xs text-destructive">
                    {createForm.formState.errors.email.message}
                  </p>
                )}
              </div>

              {selectableUserRoles.length > 1 && (
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select
                    value={createForm.watch("roleName")}
                    onValueChange={(val) => {
                      if (val) createForm.setValue("roleName", val);
                    }}
                  >
                    <SelectTrigger className="w-full capitalize">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {selectableUserRoles.map((r) => (
                        <SelectItem
                          key={r.id}
                          value={r.name}
                          className="capitalize"
                        >
                          {r.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="create-user-password">
                  Temporary password{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional — auto-generated if blank)
                  </span>
                </Label>
                <Input
                  id="create-user-password"
                  type="text"
                  placeholder="Leave blank to auto-generate & email"
                  aria-invalid={Boolean(createForm.formState.errors.password)}
                  {...createForm.register("password")}
                />
                {createForm.formState.errors.password && (
                  <p className="text-xs text-destructive">
                    {createForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-primary/20 bg-primary/[0.05] p-3 text-xs text-muted-foreground">
                We will email their login credentials and a direct{" "}
                <strong className="font-medium text-foreground">
                  Set New Password
                </strong>{" "}
                link immediately upon creation.
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createUserMutation.isPending}>
                  {createUserMutation.isPending
                    ? "Creating & Emailing..."
                    : "Create & Send Invite Email"}
                </Button>
              </DialogFooter>
            </form>
          ) : (
            <Tabs defaultValue="create" className="space-y-4">
              <TabsList className="w-full">
                <TabsTrigger value="create" className="flex-1">
                  Create New Account
                </TabsTrigger>
                <TabsTrigger value="promote" className="flex-1">
                  Promote Existing Member
                </TabsTrigger>
              </TabsList>

              <TabsContent value="create">
                <form
                  onSubmit={createForm.handleSubmit(onSubmitCreateUser)}
                  className="space-y-4"
                  noValidate
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="create-scoped-name">Full name</Label>
                    <Input
                      id="create-scoped-name"
                      placeholder="Jordan Taylor"
                      aria-invalid={Boolean(
                        createForm.formState.errors.fullName,
                      )}
                      {...createForm.register("fullName")}
                    />
                    {createForm.formState.errors.fullName && (
                      <p className="text-xs text-destructive">
                        {createForm.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="create-scoped-email">Email address</Label>
                    <Input
                      id="create-scoped-email"
                      type="email"
                      placeholder="jordan@company.com"
                      aria-invalid={Boolean(createForm.formState.errors.email)}
                      {...createForm.register("email")}
                    />
                    {createForm.formState.errors.email && (
                      <p className="text-xs text-destructive">
                        {createForm.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="create-scoped-password">
                      Temporary password{" "}
                      <span className="font-normal text-muted-foreground">
                        (optional — auto-generated if blank)
                      </span>
                    </Label>
                    <Input
                      id="create-scoped-password"
                      type="text"
                      placeholder="Leave blank to auto-generate & email"
                      aria-invalid={Boolean(
                        createForm.formState.errors.password,
                      )}
                      {...createForm.register("password")}
                    />
                    {createForm.formState.errors.password && (
                      <p className="text-xs text-destructive">
                        {createForm.formState.errors.password.message}
                      </p>
                    )}
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setAddModalOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={createUserMutation.isPending}
                    >
                      {createUserMutation.isPending
                        ? "Creating & Emailing..."
                        : `Create ${scope === "admins" ? "Admin" : "Manager"} & Email`}
                    </Button>
                  </DialogFooter>
                </form>
              </TabsContent>

              <TabsContent value="promote" className="space-y-4">
                {promotableUsers.length === 0 ? (
                  <p className="rounded-2xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                    No eligible active accounts available to promote.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <Label>Select account to promote</Label>
                    <Select
                      value={promoteCandidateId}
                      onValueChange={(val) => {
                        if (val) setPromoteCandidateId(val);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choose an active member..." />
                      </SelectTrigger>
                      <SelectContent>
                        {promotableUsers.map((candidate) => (
                          <SelectItem
                            key={candidate.id}
                            value={String(candidate.id)}
                          >
                            {candidate.fullName} ({candidate.email}) —{" "}
                            {candidate.role.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAddModalOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    disabled={
                      !promoteCandidateId || assignRoleMutation.isPending
                    }
                    onClick={handlePromoteExisting}
                  >
                    {assignRoleMutation.isPending
                      ? "Updating..."
                      : `Promote to ${scope === "admins" ? "Admin" : "Manager"}`}
                  </Button>
                </DialogFooter>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>

      {/* Inspect Account Details Dialog */}
      <Dialog
        open={inspectUserId !== null}
        onOpenChange={(open) => {
          if (!open) setInspectUserId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Account Overview</DialogTitle>
            <DialogDescription>
              Profile details, assigned role, and workspace participation.
            </DialogDescription>
          </DialogHeader>
          {inspectedUserQuery.data ? (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3 border-b pb-3">
                <UserAvatar
                  fullName={inspectedUserQuery.data.fullName}
                  email={inspectedUserQuery.data.email}
                  avatarUrl={inspectedUserQuery.data.avatarUrl}
                  size="lg"
                />
                <div>
                  <p className="font-semibold">
                    {inspectedUserQuery.data.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {inspectedUserQuery.data.email}
                  </p>
                  {(inspectedUserQuery.data.jobTitle ||
                    inspectedUserQuery.data.location) && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {[
                        inspectedUserQuery.data.jobTitle,
                        inspectedUserQuery.data.location,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-2xl border bg-muted/25 p-3">
                  <p className="text-muted-foreground">Role</p>
                  <p className="mt-0.5 font-semibold capitalize">
                    {inspectedUserQuery.data.role.name}
                  </p>
                </div>
                <div className="rounded-2xl border bg-muted/25 p-3">
                  <p className="text-muted-foreground">Status</p>
                  <p className="mt-0.5 font-semibold">
                    {inspectedUserQuery.data.isActive ? "Active" : "Inactive"}
                  </p>
                </div>
                <div className="rounded-2xl border bg-muted/25 p-3">
                  <p className="text-muted-foreground">Teams Led / Joined</p>
                  <p className="mt-0.5 font-semibold">
                    {inspectedUserQuery.data._count?.managedTeams ?? 0} led &middot;{" "}
                    {inspectedUserQuery.data._count?.teamMembership ?? 0} joined
                  </p>
                </div>
                <div className="rounded-2xl border bg-muted/25 p-3">
                  <p className="text-muted-foreground">Assigned Tasks</p>
                  <p className="mt-0.5 font-semibold">
                    {inspectedUserQuery.data._count?.assignedTasks ?? 0}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                Joined {formatDateTime(inspectedUserQuery.data.createdAt)}
              </p>
            </div>
          ) : (
            <div className="space-y-3 py-1">
              <div className="flex items-center gap-3 border-b pb-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Skeleton className="h-14 rounded-2xl" />
                <Skeleton className="h-14 rounded-2xl" />
                <Skeleton className="h-14 rounded-2xl" />
                <Skeleton className="h-14 rounded-2xl" />
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Revoke Admin Privilege Confirmation */}
      <ConfirmDialog
        open={revokingAdmin !== null}
        onOpenChange={(open) => {
          if (!open) setRevokingAdmin(null);
        }}
        title={`Remove administrator access from ${revokingAdmin?.fullName ?? ""}?`}
        description="Their account will remain active as a standard workspace user without administrative permissions."
        confirmLabel="Remove Admin Role"
        isLoading={assignRoleMutation.isPending}
        onConfirm={handleConfirmRevokeAdmin}
      />

      {/* Delete Account Confirmation */}
      <ConfirmDialog
        open={removingUser !== null}
        onOpenChange={(open) => {
          if (!open) setRemovingUser(null);
        }}
        title={`Delete account "${removingUser?.fullName ?? ""}"?`}
        description="This permanently removes their account from the workspace. If they have historical project activity, deactivate or change their role instead."
        confirmLabel="Delete Account"
        isLoading={removeUserMutation.isPending}
        onConfirm={handleConfirmRemoveUser}
      />
    </div>
  );
}

export function UsersManagementTable() {
  return <RoleScopedDirectory scope="users" />;
}

export function ManagersManagementView() {
  return <RoleScopedDirectory scope="managers" />;
}

export function AdminsManagementView() {
  return <RoleScopedDirectory scope="admins" />;
}
