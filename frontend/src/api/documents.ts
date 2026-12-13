import api from "./client";

export interface ExtractedDocumentData {
  document_type?: string;
  reference_number?: string | null;
  document_date?: string | null;
  issuer?: string | null;
  mentioned_amount?: number | null;
  currency?: string | null;
  summary?: string;
  observations?: string[];
  uncertainties?: string[];
}

export interface ClaimDocument {
  document_id: string;
  filename: string;
  mime_type?: string;
  status: string;
  extracted_data?: ExtractedDocumentData | null;
  reassessment_queued?: boolean;
}

export async function getDocuments(claimId: string) {
  const response = await api.get<ClaimDocument[]>(
    `/api/claims/${claimId}/documents`
  );

  return response.data;
}

export async function uploadDocument(claimId: string, file: File) {
  const formData = new FormData();

  formData.append("file", file);

  const response = await api.post<ClaimDocument>(
    `/api/claims/${claimId}/documents`,
    formData,
    { timeout: 120000 }
  );

  return response.data;
}
