import api from "./client";

import type {
  RecommendationResponse,
  ProcessingEstimate,
  AdviceScenario,
  BenefitResult,
} from "../types/advisor";

export async function getRecommendation(claimId: string) {
  return (
    await api.get<RecommendationResponse>(
      `/api/claims/${claimId}/policyholder-recommendation`
    )
  ).data;
}

export async function getProcessingEstimate(claimId: string) {
  return (
    await api.get<ProcessingEstimate>(
      `/api/claims/${claimId}/processing-estimate`
    )
  ).data;
}

export async function calculateBenefit(
  claimId: string,
  scenario: AdviceScenario
) {
  return (
    await api.post<BenefitResult>(
      `/api/claims/${claimId}/benefit-simulator`,
      scenario
    )
  ).data;
}
