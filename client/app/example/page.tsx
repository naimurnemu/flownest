"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState, NoResponseState } from "@/components/feedback/error-state";
import { CardsSkeleton, TableSkeleton } from "@/components/feedback/page-skeleton";

export default function ExampleStatesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-10 p-6 py-10">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">UI Fallback &amp; Loading States</h1>
          <p className="text-sm text-muted-foreground">
            Reference preview of skeleton loaders, no-response, error, and empty states.
          </p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">
            <ArrowLeft className="size-4" />
            Back to Workspace
          </Button>
        </Link>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          1. Skeleton Loading (Cards &amp; Table)
        </h2>
        <CardsSkeleton count={3} />
        <TableSkeleton rows={3} />
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            2. No Response Fallback
          </h2>
          <NoResponseState onRetry={() => window.location.reload()} />
        </div>
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            3. Error Fallback
          </h2>
          <ErrorState
            message="Insufficient Permission (403)"
            onRetry={() => window.location.reload()}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          4. Empty Data Fallback
        </h2>
        <EmptyState
          title="No projects in this team yet"
          description="Create your first project to start organizing tasks and subtasks."
        />
      </section>
    </div>
  );
}
