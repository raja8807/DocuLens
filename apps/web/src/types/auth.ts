export interface AuthUser {
  id: string;
  email: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  tokenType: "Bearer";
  expiresIn: number;
}

export interface AuthResult {
  user: AuthUser;
  session: AuthSession | null;
  emailConfirmationRequired?: boolean;
}
