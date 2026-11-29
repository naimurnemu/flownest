import type { Metadata } from "next";
import { AdminSectionHeader, RolesManagementView } from "@/features/users";

export const metadata: Metadata = {
  title: "Workspace Roles | FlowNest",
  description: "Organize built-in and custom roles and configure capabilities by domain.",
};

export default function AdminRolesPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Workspace Roles"
        description="Review built-in Admin, Manager, and User tiers or create custom roles organized by capability area."
      />
      <RolesManagementView />
    </div>
  );
}
