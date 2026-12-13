export interface Claim {
  id: string;
  policy_number: string;
  claimant_name: string;
  claim_type: string;
  claim_amount: string | number;
  description: string;
  status: string;
  created_at: string;
}

export interface Policy {
  policy_number: string;
  policyholder_name: string;
  policy_type: string;
  coverage_limit: string | number;
  deductible: string | number;
  start_date: string;
  end_date: string;
  covered_events: string[];
  exclusions: string[];
  required_documents: string[];
  is_active: boolean;
}

export interface ClaimCreate {
  policy_number: string;
  claimant_name: string;
  claim_type: string;
  claim_amount: number;
  description: string;
}
