"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-6" />
      </div>

      <h1 className="text-xl font-bold tracking-tight">Something went wrong</h1>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        {error.message || "An unexpected error occurred while rendering this view."}
      </p>

      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-1.5 rounded-4xl bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
        >
          <RotateCcw className="size-3.5" />
          <span>Try again</span>
        </button>

        <Link
          href="/dashboard"
          className="inline-flex h-9 items-center justify-center rounded-4xl border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
