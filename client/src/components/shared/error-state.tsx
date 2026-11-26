"use client";

import { AlertTriangle, RefreshCw, WifiOff } from "lucide-react";
import { Button } from "../ui/button";

export interface ErrorStateProps {
  title?: string;
  message?: string;
  isNoResponse?: boolean;
  onRetry?: () => void;
}

export function NoResponseState({
  title = "No response from server",
  message = "Unable to reach the Flow Nest API. Verify your connection and ensure the backend server is running.",
  onRetry,
}: Omit<ErrorStateProps, "isNoResponse">) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed bg-muted/20 px-6 py-12 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
        <WifiOff className="size-6" />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-3.5" />
          <span>Try again</span>
        </Button>
      )}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred while loading data.",
  isNoResponse = false,
  onRetry,
}: ErrorStateProps) {
  if (isNoResponse) {
    return (
      <NoResponseState title={title} message={message} onRetry={onRetry} />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-destructive/25 bg-destructive/5 px-6 py-12 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="size-6" />
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          <RefreshCw className="size-3.5" />
          <span>Retry</span>
        </Button>
      )}
    </div>
  );
}
