import { Suspense } from "react";
import { DetailSkeleton } from "@/components/feedback/page-skeleton";
import { AppShell } from "@/components/layout/app-shell";

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-6xl p-6">
          <DetailSkeleton />
        </div>
      }
    >
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
