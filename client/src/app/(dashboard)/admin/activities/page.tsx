import type { Metadata } from "next";
import { AdminActivitiesView } from "@/features/activity/components/admin-activities-view";
import { AdminSectionHeader } from "@/features/users";

export const metadata: Metadata = {
  title: "Workspace Activities | FlowNest",
  description: "Review recent task, comment, and project activity across the organization.",
};

export default function AdminActivitiesPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Workspace Activities"
        description="Track recent task updates, creations, and discussions across all teams and projects."
      />
      <AdminActivitiesView />
    </div>
  );
}
