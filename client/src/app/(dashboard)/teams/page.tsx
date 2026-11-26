import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { PageContainer } from "@/components/layouts/page-container";
import { TeamsListView } from "@/features/teams";

export const metadata: Metadata = {
  title: "Teams | Flow Nest",
  description: "View and manage the teams you lead or belong to.",
};

export default function TeamsPage() {
  return (
    <PageContainer
      title="Teams"
      description="Collaborate across teams you manage or participate in."
      actions={
        <Link
          href="/teams/create"
          className="inline-flex h-9 items-center gap-1.5 rounded-4xl bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
        >
          <Plus className="size-4" />
          <span>Create Team</span>
        </Link>
      }
    >
      <TeamsListView />
    </PageContainer>
  );
}
