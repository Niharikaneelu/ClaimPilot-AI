export type UserRole = "POLICYHOLDER" | "OFFICER" | "ADMIN";

export interface User {
  user_id: string;
  full_name: string;
  email: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  role: UserRole;
  user_id: string;
}
