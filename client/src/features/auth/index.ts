export const AUTH_FEATURE_KEY = "auth" as const;

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterInput extends AuthCredentials {
  fullName: string;
}

export interface AuthTokenResult {
  accessToken: string;
  tokenType: "Bearer";
}

export interface AuthenticatedUserProfile {
  id: number;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}
