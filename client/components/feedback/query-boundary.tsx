"use client";

import { getErrorMessage, isNoResponseError } from "@/lib/api-client";
import { EmptyState } from "./empty-state";
import { ErrorState, NoResponseState } from "./error-state";
import { CardsSkeleton } from "./page-skeleton";

interface QueryBoundaryProps<T> {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  data: T | undefined;
  isEmpty?: (data: T) => boolean;
  loadingFallback?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  onRetry?: () => void;
  children: (data: T) => React.ReactNode;
}

export function QueryBoundary<T>({
  isLoading,
  isError,
  error,
  data,
  isEmpty,
  loadingFallback,
  emptyTitle = "No records found",
  emptyDescription,
  emptyAction,
  onRetry,
  children,
}: QueryBoundaryProps<T>) {
  if (isLoading) {
    return <>{loadingFallback ?? <CardsSkeleton />}</>;
  }

  if (isError) {
    if (isNoResponseError(error)) {
      return <NoResponseState message={getErrorMessage(error)} onRetry={onRetry} />;
    }
    return <ErrorState message={getErrorMessage(error)} onRetry={onRetry} />;
  }

  if (data === undefined || data === null || isEmpty?.(data)) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return <>{children(data)}</>;
}
