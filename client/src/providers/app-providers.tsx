"use client";

import type { ReactNode } from "react";
import { Toaster } from "../components/ui/sonner";
import { QueryProvider } from "./query-provider";
import { ReduxProvider } from "./redux-provider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ReduxProvider>
      <QueryProvider>
        {children}
        <Toaster richColors position="top-right" />
      </QueryProvider>
    </ReduxProvider>
  );
}
