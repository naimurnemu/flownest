import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings | FlowNest",
  description: "Manage your profile, role permissions summary, and workspace preferences.",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Account Settings</h1>
        <p className="text-sm text-muted-foreground">
          Inspect your profile details, assigned role, permissions, and preferences.
        </p>
      </header>

      <section
        data-slot="account-settings-mount"
        className="rounded-2xl border bg-card p-6 text-card-foreground shadow-xs"
      />
    </div>
  );
}
