import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { WorkspaceActivityView } from "@/features/activity";

export const metadata: Metadata = {
  title: "Activity | FlowNest",
  description:
    "Track activity across all workspace teams, your own updates, and per-team timelines.",
};

export default function ActivityPage() {
  return (
    <PageContainer
      title="Activity"
      description="Monitor task creations, workflow transitions, edits, and comments across your teams."
    >
      <WorkspaceActivityView />
    </PageContainer>
  );
}
