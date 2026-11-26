"use client";

import { UserAvatar } from "@/components/shared/user-avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { usePermissions } from "@/hooks/use-permissions";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  setCompactMode,
  setRealtimeNotificationsEnabled,
} from "@/store/slices/preferences.slice";
import { useCurrentUser } from "../hooks/use-auth";

export function AccountSettingsCard() {
  const dispatch = useAppDispatch();
  const preferences = useAppSelector((state) => state.preferences);
  const meQuery = useCurrentUser();
  const user = meQuery.data;
  const { permissions } = usePermissions(user);

  if (!user) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading your account profile...
      </p>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile Summary</CardTitle>
          <CardDescription>
            Authenticated user details from <code>/api/v1/auth/me</code>.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <UserAvatar fullName={user.fullName} email={user.email} size="lg" />
            <div>
              <p className="text-base font-semibold">{user.fullName}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <Badge variant="secondary" className="mt-1.5 capitalize">
                Role: {user.role}
              </Badge>
            </div>
          </div>

          <div className="space-y-2 border-t pt-4">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Granted Permissions ({permissions.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {permissions.map((code) => (
                <Badge key={code} variant="outline" className="font-mono text-xs">
                  {code}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Preferences</CardTitle>
          <CardDescription>
            Client-side preferences managed by Redux Toolkit.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Real-time Socket Notifications</p>
              <p className="text-xs text-muted-foreground">
                Receive instant notifications over WebSocket when invitations arrive.
              </p>
            </div>
            <Switch
              checked={preferences.realtimeNotificationsEnabled}
              onCheckedChange={(checked) =>
                dispatch(setRealtimeNotificationsEnabled(checked))
              }
            />
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <p className="text-sm font-medium">Compact Layout Density</p>
              <p className="text-xs text-muted-foreground">
                Use compact spacing in task lists and tables.
              </p>
            </div>
            <Switch
              checked={preferences.compactMode}
              onCheckedChange={(checked) => dispatch(setCompactMode(checked))}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
