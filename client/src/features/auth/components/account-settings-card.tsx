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
          <CardTitle>Your Profile</CardTitle>
          <CardDescription>
            Your personal details and workspace role.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <UserAvatar fullName={user.fullName} email={user.email} size="lg" />
            <div>
              <p className="text-base font-semibold">{user.fullName}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <Badge variant="secondary" className="mt-1.5 capitalize">
                {user.role}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Preferences</CardTitle>
          <CardDescription>
            Choose how alerts and task lists behave in your workspace.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Instant Notifications</p>
              <p className="text-xs text-muted-foreground">
                Show live updates as soon as teammates invite you or make changes.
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
              <p className="text-sm font-medium">Compact List View</p>
              <p className="text-xs text-muted-foreground">
                Fit more tasks and items on screen with tighter spacing.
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
