import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard-shell";
import { LoadingState } from "@/components/shared/loading-state";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingState variant="shell" />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
