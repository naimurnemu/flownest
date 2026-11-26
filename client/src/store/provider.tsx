"use client";

import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { getStore } from "./index";

export function StoreProvider({ children }: { children: ReactNode }) {
  const store = getStore();
  return <Provider store={store}>{children}</Provider>;
}
