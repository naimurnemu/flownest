import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { NotificationsListView } from "@/features/notifications/components/notifications-list-view";

export const metadata: Metadata = {
  title: "Notifications | Flow Nest",
  description: "Real-time notifications for invitations and team updates.",
};

export default function NotificationsPage() {
  return (
    <PageContainer
      title="Notifications"
      description="Stay up to date with real-time team invitations and membership events."
    >
      <NotificationsListView />
    </PageContainer>
  );
}
