import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ThemePreference = "light" | "dark" | "system";
export type TaskViewMode = "list" | "board";

export interface PreferencesState {
  theme: ThemePreference;
  taskViewMode: TaskViewMode;
  realtimeNotificationsEnabled: boolean;
}

const initialState: PreferencesState = {
  theme: "system",
  taskViewMode: "list",
  realtimeNotificationsEnabled: true,
};

export const preferencesSlice = createSlice({
  name: "preferences",
  initialState,
  reducers: {
    setThemePreference(state, action: PayloadAction<ThemePreference>) {
      state.theme = action.payload;
    },
    setTaskViewMode(state, action: PayloadAction<TaskViewMode>) {
      state.taskViewMode = action.payload;
    },
    setRealtimeNotificationsEnabled(state, action: PayloadAction<boolean>) {
      state.realtimeNotificationsEnabled = action.payload;
    },
  },
});

export const {
  setThemePreference,
  setTaskViewMode,
  setRealtimeNotificationsEnabled,
} = preferencesSlice.actions;

export default preferencesSlice.reducer;
