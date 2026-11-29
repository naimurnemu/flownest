import type { Metadata } from "next";
import { AdminTeamsView } from "@/features/teams/components/admin-teams-view";
import { AdminSectionHeader } from "@/features/users";

export const metadata: Metadata = {
  title: "All Teams | FlowNest",
  description: "View and manage all teams across the organization.",
};

export default function AdminTeamsPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="All Teams"
        description="Oversee every team in the workspace, inspect rosters, and manage team settings."
      />
      <AdminTeamsView />
    </div>
  );
}
