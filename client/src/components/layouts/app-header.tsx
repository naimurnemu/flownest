'use client';

import Link from 'next/link';
import { Bell, LogOut, PanelLeft, Settings } from 'lucide-react';
import { UserAvatar } from '../shared/user-avatar';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import type { SidebarUserSummary } from './app-sidebar';

export interface AppHeaderProps {
  user?: SidebarUserSummary | null;
  unreadNotificationsCount?: number;
  onToggleSidebar?: () => void;
  onLogout?: () => void;
}

export function AppHeader({
  user,
  unreadNotificationsCount = 0,
  onToggleSidebar,
  onLogout,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/90 px-6 backdrop-blur">
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onToggleSidebar}
            aria-label="Toggle sidebar"
          >
            <PanelLeft className="size-4" />
          </Button>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <Link href="/notifications" className="relative">
          <Button variant="link" size="icon">
            <Bell className="size-6" />
          </Button>
          <div className="hidden sm:inline absolute top-[-5] right-[-2]">
            {unreadNotificationsCount > 0 && (
              <Badge variant="default" className="rounded-full text-xs px-1 bg-red-600">
                {unreadNotificationsCount}
              </Badge>
            )}
          </div>
        </Link>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="sm" className="gap-2 px-2" />
              }
            >
              <UserAvatar
                fullName={user.fullName}
                email={user.email}
                avatarUrl={user.avatarUrl}
                size="sm"
              />
              <span className="hidden text-sm font-medium sm:inline">
                {user.fullName}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  <div className="font-medium text-foreground">
                    {user.fullName}
                  </div>
                  <div className="text-xs font-normal text-muted-foreground">
                    {user.email}
                  </div>
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <Link href="/settings">
                <DropdownMenuItem>
                  <Settings className="size-4" />
                  <span>Account Settings</span>
                </DropdownMenuItem>
              </Link>
              {onLogout && (
                <DropdownMenuItem variant="destructive" onClick={onLogout}>
                  <LogOut className="size-4" />
                  <span>Sign out</span>
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
