import type { Metadata } from "next";
import { PageContainer } from "@/components/layouts/page-container";
import { CreateTeamForm } from "@/features/teams";

export const metadata: Metadata = {
  title: "Create Team | Flow Nest",
  description: "Create a new team and invite members.",
};

export default function CreateTeamPage() {
  return (
    <PageContainer
      title="Create a Team"
      description="Set up a dedicated team workspace to manage members and projects."
      backHref="/teams"
      backLabel="Back to Teams"
      className="mx-auto max-w-2xl"
    >
      <section className="rounded-3xl border bg-card p-6 text-card-foreground shadow-sm">
        <CreateTeamForm />
      </section>
    </PageContainer>
  );
}
