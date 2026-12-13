export interface EvidenceChecklist {
  status: string;
  required_count: number;
  received_count: number;
  missing_count: number;
  document_availability_percentage: number | null;
  checklist: {
    requirement: string;
    category: string | null;
    status: string;
    matched_documents: {
      document_id: string;
      filename: string;
      document_type: string;
      verification_status: string;
    }[];
  }[];
  authenticity_verified: boolean;
  requires_human_verification: boolean;
}

export interface PolicyGuidance {
  category: string;
  explanation: string;
  source_chunk_indices: number[];
}

export interface PolicyholderRecommendation {
  category: string;
  submitted_amount: number;
  estimated_repair_cost: number;
  potential_reimbursement: number | null;
  estimated_out_of_pocket: number | null;
  recommended_actions: string[];
  considerations: string[];
  policy_guidance?: PolicyGuidance[];
  document_checklist?: EvidenceChecklist;
  disclaimer: string;
}

export interface RecommendationResponse {
  claim_id: string;
  status: string;
  analysis_version: number;
  recommendation: PolicyholderRecommendation;
}

export interface ProcessingEstimate {
  status: string;
  estimated_days: number | null;
  typical_range?: {
    minimum_days: number;
    maximum_days: number;
  };
  sample_size: number;
  data_source?: string;
  disclaimer?: string;
}

export interface AdviceScenario {
  claim_related_cost: number;
  potential_ncb_loss: number;
  additional_claim_delay_days: number;
  additional_daily_waiting_cost: number;
  transport_days?: number;
  taxi_daily_cost: number;
  rental_daily_cost: number;
  public_transport_daily_cost: number;
  use_demo_processing_estimate: boolean;
}

export interface BenefitResult {
  claim_benefit: {
    status: string;
    category?: string;
    repair_cost?: number;
    potential_reimbursement?: number;
    self_funded_cost?: number;
    claim_route_cost?: number;
    net_claim_benefit?: number;
    additional_waiting_cost?: number;
    recommendation?: string;
    disclaimer?: string;
    message?: string;
  };
  transport_comparison: {
    status: string;
    options: {
      option: string;
      daily_cost: number;
      days: number;
      total_cost: number;
    }[];
    lowest_cost_option: string | null;
  };
  processing_estimate: ProcessingEstimate;
  transport_duration_source: string;
}
