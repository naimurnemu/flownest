import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Invitations | FlowNest",
  description: "Review and respond to pending team invitations.",
};

export default function InvitationsPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Team Invitations</h1>
        <p className="text-sm text-muted-foreground">
          Accept or decline invitations sent to your account by team managers.
        </p>
      </header>

      <section data-slot="invitations-list-mount" />
    </div>
  );
}
