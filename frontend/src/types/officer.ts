import type { EvidenceChecklist } from "./advisor";

export interface EvidenceItem {
  document_id: string;
  filename: string;
  document_type: string;
  reference_number: string | null;
  issuer: string | null;
  document_date: string | null;
  amount: number | null;
  currency: string | null;
  verification_status: string;
}

export interface Discrepancy {
  type: string;
  claimed_amount?: number;
  document_amount?: number;
  difference?: number;
  difference_percentage?: number;
  message: string;
}

export interface PolicyIntelligence {
  status: string;
  summary?: string;
  findings: {
    category: string;
    explanation: string;
    source_chunk_indices: number[];
  }[];
  sources: {
    chunk_index: number;
    source: string;
    text: string;
    similarity: number;
  }[];
  unresolved_questions?: string[];
}

export interface OfficerReport {
  review_queue: string;
  claim_type: string;
  submitted_amount: number | null;
  estimated_payable: number | null;
  risk_level: string;
  risk_score: number | null;
  recommendation: string;
  document_count: number;
  evidence_items: EvidenceItem[];
  discrepancies: Discrepancy[];
  required_documents: string[];
  checklist: {
    check: string;
    status: string;
  }[];
  recommended_actions: string[];
  evidence_checklist?: EvidenceChecklist;
  policy_intelligence?: PolicyIntelligence;
  human_decision_required: boolean;
}

export interface OfficerReportResponse {
  claim_id: string;
  status: string;
  analysis_version: number;
  report: OfficerReport;
}

export interface ReviewRequest {
  decision: "APPROVE" | "REJECT" | "REQUEST_INFORMATION" | "ESCALATE";
  reason: string;
  analysis_version: number;
  approved_amount?: number;
}

export interface ClaimDecision {
  id: string;
  claim_id: string;
  reviewer_id: string;
  decision: string;
  reason: string;
  approved_amount: number | string | null;
  analysis_version: number;
  previous_status: string;
  new_status: string;
  created_at: string;
}

export interface AuditRecord {
  id: string;
  claim_id: string;
  actor_id: string;
  actor_type: string;
  action: string;
  created_at: string;
  details: Record<string, unknown>;
}
