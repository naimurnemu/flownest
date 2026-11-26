import type { AuthTokenPayload, SessionUser } from "@/types/api";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginCredentials {
  fullName: string;
}

export type AuthTokens = AuthTokenPayload;
export type AuthUser = SessionUser;
