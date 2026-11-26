import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  NotificationListResult,
  NotificationRecord,
} from "../types/notifications.types";

export const notificationsApi = {
  list(page = 1, limit = 20): Promise<NotificationListResult> {
    return apiClient.get<NotificationListResult>(
      API_ENDPOINTS.notifications.list,
      {
        params: { page, limit },
      },
    );
  },

  getUnreadCount(): Promise<{ unreadCount: number }> {
    return apiClient.get<{ unreadCount: number }>(
      API_ENDPOINTS.notifications.unreadCount,
    );
  },

  markRead(notificationId: number): Promise<NotificationRecord> {
    return apiClient.patch<NotificationRecord>(
      API_ENDPOINTS.notifications.markRead(notificationId),
    );
  },

  markAllRead(): Promise<{ message: string; updatedCount: number }> {
    return apiClient.patch<{ message: string; updatedCount: number }>(
      API_ENDPOINTS.notifications.markAllRead,
    );
  },
};
