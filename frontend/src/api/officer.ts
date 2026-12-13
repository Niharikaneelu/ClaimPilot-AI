import api from "./client";

import type {
  OfficerReportResponse,
  ReviewRequest,
  ClaimDecision,
  AuditRecord,
} from "../types/officer";

export async function getOfficerReport(claimId: string) {
  return (
    await api.get<OfficerReportResponse>(
      `/api/claims/${claimId}/officer-report`
    )
  ).data;
}

export async function reassessClaim(claimId: string) {
  return (
    await api.post(
      `/api/claims/${claimId}/reassess`
    )
  ).data;
}

export async function reviewClaim(
  claimId: string,
  payload: ReviewRequest
) {
  return (
    await api.post(
      `/api/claims/${claimId}/review`,
      payload
    )
  ).data;
}

export async function getDecisions(claimId: string) {
  return (
    await api.get<ClaimDecision[]>(
      `/api/claims/${claimId}/decisions`
    )
  ).data;
}

export async function getAuditTrail(claimId: string) {
  return (
    await api.get<AuditRecord[]>(
      `/api/claims/${claimId}/audit`
    )
  ).data;
}

export async function getAnalysisHistory(claimId: string) {
  return (
    await api.get<Record<string, unknown>[]>(
      `/api/claims/${claimId}/history`
    )
  ).data;
}
