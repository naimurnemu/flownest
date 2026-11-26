import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { InvitationsListView } from "@/features/invitations";

export const metadata: Metadata = {
  title: "Invitations | Flow Nest",
  description: "Review and respond to pending team invitations.",
};

export default function InvitationsPage() {
  return (
    <PageContainer
      title="Team Invitations"
      description="Accept or decline invitations sent to your account by team managers."
    >
      <InvitationsListView />
    </PageContainer>
  );
}
