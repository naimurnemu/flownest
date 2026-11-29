import { apiClient } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import type {
  AuthTokens,
  AuthUser,
  ForgotPasswordPayload,
  ForgotPasswordResponse,
  LoginCredentials,
  RegisterPayload,
  ResetPasswordPayload,
  ResetPasswordResponse,
  UpdateProfilePayload,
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

  logout(payload?: { refreshToken?: string }): Promise<{ message: string }> {
    return apiClient.post<{ message: string }, { refreshToken?: string }>(
      API_ENDPOINTS.auth.logout,
      payload ?? {},
    );
  },

  forgotPassword(
    payload: ForgotPasswordPayload,
  ): Promise<ForgotPasswordResponse> {
    return apiClient.post<ForgotPasswordResponse, ForgotPasswordPayload>(
      API_ENDPOINTS.auth.forgotPassword,
      payload,
    );
  },

  resetPassword(payload: ResetPasswordPayload): Promise<ResetPasswordResponse> {
    return apiClient.post<ResetPasswordResponse, ResetPasswordPayload>(
      API_ENDPOINTS.auth.resetPassword,
      payload,
    );
  },

  getMe(): Promise<AuthUser> {
    return apiClient.get<AuthUser>(API_ENDPOINTS.auth.me);
  },

  updateProfile(payload: UpdateProfilePayload): Promise<AuthUser> {
    return apiClient.patch<AuthUser, UpdateProfilePayload>(
      API_ENDPOINTS.auth.updateProfile,
      payload,
    );
  },
};
