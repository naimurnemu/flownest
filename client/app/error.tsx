"use client";

import { ErrorState } from "@/components/feedback/error-state";

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-xl items-center justify-center p-6">
      <ErrorState
        title="Application error"
        message={error.message || "Failed to render this view."}
        onRetry={reset}
      />
    </div>
  );
}
