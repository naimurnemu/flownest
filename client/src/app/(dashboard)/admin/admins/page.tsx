import type { Metadata } from "next";
import { AdminSectionHeader, AdminsManagementView } from "@/features/users";

export const metadata: Metadata = {
  title: "System Administrators | FlowNest",
  description: "Create and remove system administrators and manage organization security.",
};

export default function AdminAdminsPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="System Administrators"
        description="Create new administrators, promote trusted members, or revoke administrative access safely."
      />
      <AdminsManagementView />
    </div>
  );
}
