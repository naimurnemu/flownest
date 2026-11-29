import type { AuthTokenPayload, SessionUser } from "@/types/api";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginCredentials {
  fullName: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ForgotPasswordResponse {
  message: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface ResetPasswordResponse {
  message: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  avatarUrl?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  location?: string | null;
  bio?: string | null;
}

export type AuthTokens = AuthTokenPayload;
export type AuthUser = SessionUser;
