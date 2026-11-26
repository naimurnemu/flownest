import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { TaskPriority, TaskStatus } from "../../types/common";

export interface UiState {
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  activeTeamId: number | null;
  activeProjectId: number | null;
  taskStatusFilter: TaskStatus | "ALL";
  taskPriorityFilter: TaskPriority | "ALL";
  taskSearchQuery: string;
}

const initialState: UiState = {
  sidebarOpen: true,
  mobileSidebarOpen: false,
  activeTeamId: null,
  activeProjectId: null,
  taskStatusFilter: "ALL",
  taskPriorityFilter: "ALL",
  taskSearchQuery: "",
};

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    toggleSidebar(state) {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    setMobileSidebarOpen(state, action: PayloadAction<boolean>) {
      state.mobileSidebarOpen = action.payload;
    },
    setActiveTeamId(state, action: PayloadAction<number | null>) {
      state.activeTeamId = action.payload;
    },
    setActiveProjectId(state, action: PayloadAction<number | null>) {
      state.activeProjectId = action.payload;
    },
    setTaskStatusFilter(state, action: PayloadAction<TaskStatus | "ALL">) {
      state.taskStatusFilter = action.payload;
    },
    setTaskPriorityFilter(state, action: PayloadAction<TaskPriority | "ALL">) {
      state.taskPriorityFilter = action.payload;
    },
    setTaskSearchQuery(state, action: PayloadAction<string>) {
      state.taskSearchQuery = action.payload;
    },
    resetTaskFilters(state) {
      state.taskStatusFilter = "ALL";
      state.taskPriorityFilter = "ALL";
      state.taskSearchQuery = "";
    },
  },
});

export const {
  toggleSidebar,
  setSidebarOpen,
  setMobileSidebarOpen,
  setActiveTeamId,
  setActiveProjectId,
  setTaskStatusFilter,
  setTaskPriorityFilter,
  setTaskSearchQuery,
  resetTaskFilters,
} = uiSlice.actions;

export default uiSlice.reducer;
