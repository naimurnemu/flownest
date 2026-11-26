import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { TaskStatus } from "@/types/api";

interface UiState {
  sidebarOpen: boolean;
  selectedTeamId: number | null;
  taskStatusFilter: TaskStatus | "ALL";
  taskSearchQuery: string;
}

const initialState: UiState = {
  sidebarOpen: true,
  selectedTeamId: null,
  taskStatusFilter: "ALL",
  taskSearchQuery: "",
};

const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    setSelectedTeamId(state, action: PayloadAction<number | null>) {
      state.selectedTeamId = action.payload;
    },
    setTaskStatusFilter(state, action: PayloadAction<TaskStatus | "ALL">) {
      state.taskStatusFilter = action.payload;
    },
    setTaskSearchQuery(state, action: PayloadAction<string>) {
      state.taskSearchQuery = action.payload;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  setSelectedTeamId,
  setTaskStatusFilter,
  setTaskSearchQuery,
} = uiSlice.actions;

export default uiSlice.reducer;
