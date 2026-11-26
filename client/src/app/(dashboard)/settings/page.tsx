import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { AccountSettingsCard } from "@/features/auth";

export const metadata: Metadata = {
  title: "Settings | Flow Nest",
  description:
    "Manage your profile, role permissions summary, and workspace preferences.",
};

export default function SettingsPage() {
  return (
    <PageContainer
      title="Account Settings"
      description="Inspect your profile details, assigned role, permissions, and preferences."
      className="mx-auto max-w-3xl"
    >
      <AccountSettingsCard />
    </PageContainer>
  );
}
