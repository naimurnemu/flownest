import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ThemePreference = "light" | "dark" | "system";
export type TaskViewMode = "list" | "board";

export interface PreferencesState {
  theme: ThemePreference;
  taskViewMode: TaskViewMode;
  compactMode: boolean;
  realtimeNotificationsEnabled: boolean;
}

const initialState: PreferencesState = {
  theme: "system",
  taskViewMode: "list",
  compactMode: false,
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
    setCompactMode(state, action: PayloadAction<boolean>) {
      state.compactMode = action.payload;
    },
    setRealtimeNotificationsEnabled(state, action: PayloadAction<boolean>) {
      state.realtimeNotificationsEnabled = action.payload;
    },
  },
});

export const {
  setThemePreference,
  setTaskViewMode,
  setCompactMode,
  setRealtimeNotificationsEnabled,
} = preferencesSlice.actions;

export default preferencesSlice.reducer;
