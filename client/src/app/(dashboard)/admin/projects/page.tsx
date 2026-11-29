import type { Metadata } from "next";
import { AdminProjectsView } from "@/features/projects/components/admin-projects-view";
import { AdminSectionHeader } from "@/features/users";

export const metadata: Metadata = {
  title: "All Projects | FlowNest",
  description: "View and manage all projects across all workspace teams.",
};

export default function AdminProjectsPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="All Projects"
        description="Browse every project across all teams, inspect task progress, and adjust project settings."
      />
      <AdminProjectsView />
    </div>
  );
}
