import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { OverviewView } from "@/features/teams";

export const metadata: Metadata = {
  title: "Overview | FlowNest",
  description: "Overview of your teams, running tasks, completed projects, and invitations.",
};

export default function OverviewPage() {
  return (
    <PageContainer
      title="Overview"
      description="Track your teams, running tasks, completed projects, and pending invitations."
    >
      <OverviewView />
    </PageContainer>
  );
}
