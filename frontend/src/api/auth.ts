import api from "./client";

import type {
  User,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
} from "../types/auth";

export async function login(data: LoginRequest) {
  const response = await api.post<LoginResponse>(
    "/api/auth/login",
    data
  );

  return response.data;
}

export async function register(data: RegisterRequest) {
  const response = await api.post<User>(
    "/api/auth/register",
    data
  );

  return response.data;
}

export async function getProfile() {
  const response = await api.get<User>("/api/auth/me");

  return response.data;
}
