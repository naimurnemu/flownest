"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAccessToken } from "@/lib/auth/session";
import { QUERY_KEYS } from "@/lib/constants/query-keys";
import { connectNotificationsSocket } from "@/lib/socket/socket-client";
import { useAppSelector } from "@/store";
import { notificationsApi } from "../api/notifications.api";

export function useNotifications(page = 1, limit = 20, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.notifications.list(page, limit),
    queryFn: () => notificationsApi.list(page, limit),
    enabled,
  });
}

export function useUnreadNotificationsCount(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.notifications.unreadCount(),
    queryFn: () => notificationsApi.getUnreadCount(),
    enabled,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (notificationId: number) =>
      notificationsApi.markRead(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.notifications.all,
      });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.notifications.all,
      });
    },
  });
}

export function useRealtimeNotifications(enabled = true) {
  const queryClient = useQueryClient();
  const realtimeEnabled = useAppSelector(
    (state) => state.preferences.realtimeNotificationsEnabled,
  );

  useEffect(() => {
    if (!enabled || !realtimeEnabled) return;

    const token = getAccessToken();
    if (!token) return;

    const socket = connectNotificationsSocket(token);
    if (!socket) return;

    const handleNewNotification = () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.notifications.all,
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.invitations.all,
      });
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("notification:new", handleNewNotification);
    };
  }, [enabled, realtimeEnabled, queryClient]);
}
