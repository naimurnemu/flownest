import type { Metadata } from "next";
import { AdminSectionHeader, PermissionsCatalogView } from "@/features/users";

export const metadata: Metadata = {
  title: "Permissions Matrix | FlowNest",
  description: "Configure Admin, Manager, and User permissions across Projects, Tasks, Teams, and Administration.",
};

export default function AdminPermissionsPage() {
  return (
    <div className="space-y-6">
      <AdminSectionHeader
        title="Permissions Matrix"
        description="Manage capability checkboxes side-by-side for Admin, Manager, and User roles across each workspace area."
      />
      <PermissionsCatalogView />
    </div>
  );
}
