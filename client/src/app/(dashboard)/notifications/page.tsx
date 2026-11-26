import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Notifications | FlowNest",
  description: "Real-time notifications for invitations and team updates.",
};

export default function NotificationsPage() {
  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="text-sm text-muted-foreground">
            Stay up to date with real-time team invitations and membership events.
          </p>
        </div>

        <div data-slot="notifications-actions-mount" />
      </header>

      <section data-slot="notifications-list-mount" />
    </div>
  );
}
