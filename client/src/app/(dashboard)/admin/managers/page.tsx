import type { Metadata } from "next";
import { AdminSectionHeader, ManagersManagementView } from "@/features/users";

export const metadata: Metadata = {
  title: "Team Managers | FlowNest",
  description: "Manage team leads, oversee led teams, and provision manager accounts.",
};

export default function AdminManagersPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Team Managers"
        description="Oversee team managers, promote members to lead teams, or invite new managers by email."
      />
      <ManagersManagementView />
    </div>
  );
}
