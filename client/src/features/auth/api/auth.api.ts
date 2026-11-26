import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  AuthTokens,
  AuthUser,
  LoginCredentials,
  RegisterPayload,
} from "../types/auth.types";

export const authApi = {
  login(payload: LoginCredentials): Promise<AuthTokens> {
    return apiClient.post<AuthTokens, LoginCredentials>(
      API_ENDPOINTS.auth.login,
      payload,
    );
  },

  register(payload: RegisterPayload): Promise<AuthTokens> {
    return apiClient.post<AuthTokens, RegisterPayload>(
      API_ENDPOINTS.auth.register,
      payload,
    );
  },

  getMe(): Promise<AuthUser> {
    return apiClient.get<AuthUser>(API_ENDPOINTS.auth.me);
  },
};
