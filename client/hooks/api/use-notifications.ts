"use client";

import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { apiRequest } from "@/lib/api-client";
import { queryKeys } from "./query-keys";
import type { NotificationItem, NotificationListResponse } from "@/types/api";

export function useNotificationsQuery(page = 1, limit = 20, enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.list(page, limit),
    queryFn: () =>
      apiRequest<NotificationListResponse>("/", {
        query: { page, limit },
      }),
    enabled,
  });
}

export function useUnreadCountQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    queryFn: () => apiRequest<{ unreadCount: number }>("/unread-count"),
    enabled,
  });
}

export function useMarkNotificationReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) =>
      apiRequest<NotificationItem>(`/${id}/read`, {
        method: "PATCH",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useMarkAllNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () =>
      apiRequest<{ message: string; updatedCount: number }>("/read-all", {
        method: "PATCH",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
    },
  });
}

export function useRealtimeNotifications(token: string | null) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token) return;

    const wsBase = process.env.NEXT_PUBLIC_WS_URL ?? "http://localhost:5000";
    const socket = io(`${wsBase}/notifications`, {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 3,
    });

    socket.on("notification:new", () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.invitations.mine });
    });

    return () => {
      socket.disconnect();
    };
  }, [token, queryClient]);
}
