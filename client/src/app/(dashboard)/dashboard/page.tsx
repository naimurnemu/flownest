import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { DashboardOverviewView } from "@/features/teams";

export const metadata: Metadata = {
  title: "Dashboard | FlowNest",
  description: "Overview of your teams, projects, invitations, and notifications.",
};

export default function DashboardPage() {
  return (
    <PageContainer
      title="Dashboard"
      description="Track your teams, active projects, pending invitations, and recent updates."
    >
      <DashboardOverviewView />
    </PageContainer>
  );
}
