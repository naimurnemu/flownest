import { Suspense, type ReactNode } from "react";
import { DashboardShell } from "@/components/layouts/dashboard-shell";
import { LoadingState } from "@/components/shared/loading-state";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl p-6">
          <LoadingState variant="detail" />
        </div>
      }
    >
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
