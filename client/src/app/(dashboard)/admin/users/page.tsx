import type { Metadata } from "next";
import { AdminSectionHeader, UsersManagementTable } from "@/features/users";

export const metadata: Metadata = {
  title: "Workspace Users | FlowNest",
  description: "Add workspace users, send password reset links, and manage accounts.",
};

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Workspace Users"
        description="Add team members, send temporary credentials & password reset links, and manage active status."
      />
      <UsersManagementTable />
    </div>
  );
}
