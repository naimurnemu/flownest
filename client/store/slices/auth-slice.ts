import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { TOKEN_STORAGE_KEY } from "@/lib/api-client";
import type { CurrentUserProfile } from "@/types/api";

interface AuthState {
  token: string | null;
  user: CurrentUserProfile | null;
  hydrated: boolean;
}

const initialState: AuthState = {
  token: null,
  user: null,
  hydrated: false,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    hydrateAuth(state) {
      if (typeof window !== "undefined") {
        state.token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
      }
      state.hydrated = true;
    },
    setCredentials(state, action: PayloadAction<{ token: string }>) {
      state.token = action.payload.token;
      state.hydrated = true;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, action.payload.token);
      }
    },
    setUser(state, action: PayloadAction<CurrentUserProfile | null>) {
      state.user = action.payload;
    },
    logout(state) {
      state.token = null;
      state.user = null;
      state.hydrated = true;
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    },
  },
});

export const { hydrateAuth, setCredentials, setUser, logout } = authSlice.actions;
export default authSlice.reducer;
