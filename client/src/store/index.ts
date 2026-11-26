import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import preferencesReducer from "./slices/preferences.slice";
import uiReducer from "./slices/ui.slice";

export function makeStore() {
  return configureStore({
    reducer: {
      ui: uiReducer,
      preferences: preferencesReducer,
    },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

const serverStore = makeStore();
let browserStore: AppStore | undefined;

export function getStore(): AppStore {
  if (typeof window === "undefined") {
    return serverStore;
  }
  if (!browserStore) {
    browserStore = makeStore();
  }
  return browserStore;
}

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
