"use client";

import type { ReactNode } from "react";
import { StoreProvider } from "../store/provider";

export function ReduxProvider({ children }: { children: ReactNode }) {
  return <StoreProvider>{children}</StoreProvider>;
}
