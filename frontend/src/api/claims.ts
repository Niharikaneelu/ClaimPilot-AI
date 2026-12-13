import api from "./client";
import type { Claim, ClaimCreate, Policy } from "../types/claim";

export async function getClaims() {
  return (await api.get<Claim[]>("/api/claims")).data;
}

export async function getClaim(id: string) {
  return (await api.get<Claim>(`/api/claims/${id}`)).data;
}

export async function getPolicies() {
  return (await api.get<Policy[]>("/api/policies")).data;
}

export async function createClaim(data: ClaimCreate) {
  return (await api.post<Claim>("/api/claims", data)).data;
}
