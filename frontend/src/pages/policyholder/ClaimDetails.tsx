import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, RefreshCw, FileText } from "lucide-react";
import ClaimAdvisor from "../../components/advisor/ClaimAdvisor";
import DashboardLayout from "../../components/layout/DashboardLayout";
import { getClaim } from "../../api/claims";
import { getDocuments, uploadDocument } from "../../api/documents";
import type { ClaimDocument } from "../../api/documents";
import type { Claim } from "../../types/claim";
import { formatCurrency, formatStatus } from "../../utils/format";

export default function ClaimDetails() {
  const { claimId } = useParams<{ claimId: string }>();

  const [claim, setClaim] = useState<Claim | null>(null);
  const [documents, setDocuments] = useState<ClaimDocument[]>([]);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  async function refresh() {
    if (!claimId) return;

    try {
      const [claimData, documentData] = await Promise.all([
        getClaim(claimId),
        getDocuments(claimId),
      ]);

      setClaim(claimData);
      setDocuments(documentData);
      setError("");
    } catch {
      setError("Unable to retrieve claim details.");
    }
  }

  useEffect(() => {
    if (!claimId) return;

    let cancelled = false;

    async function load() {
      try {
        const [claimData, documentData] = await Promise.all([
          getClaim(claimId!),
          getDocuments(claimId!),
        ]);

        if (!cancelled) {
          setClaim(claimData);
          setDocuments(documentData);
        }
      } catch {
        if (!cancelled) setError("Unable to retrieve claim details.");
      }
    }

    void load();

    const timer = setInterval(() => void load(), 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [claimId]);

  async function handleUpload(file: File | undefined) {
    if (!file || !claimId) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("The file exceeds the 10 MB limit.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const result = await uploadDocument(claimId, file);

      setMessage(
        result.status === "ANALYZED"
          ? result.reassessment_queued
            ? "Document analyzed. Claim reassessment queued."
            : "Document analyzed. Reassessment was not queued."
          : "Document uploaded, but automatic analysis failed."
      );

      await refresh();
    } catch {
      setError("Document upload failed. Check the file type and size.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <DashboardLayout>
      <Link to="/customer/claims" className="flex items-center gap-2 text-sm font-medium text-teal-600">
        <ArrowLeft size={18} />
        Back to claims
      </Link>

      {error && <p role="alert" className="mt-4 text-red-600">{error}</p>}

      {!claim && !error && <p className="mt-6">Loading claim...</p>}

      {claim && (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold">
                Claim #{claim.id.slice(0, 8).toUpperCase()}
              </h1>
              <p className="mt-2 text-slate-500">{claim.policy_number}</p>
            </div>

            <button
              onClick={() => void refresh()}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              <RefreshCw size={18} />
              Refresh
            </button>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <article className="rounded-2xl bg-white p-6">
              <p className="text-sm text-slate-500">Claimed amount</p>
              <h2 className="mt-2 text-2xl font-bold">{formatCurrency(claim.claim_amount)}</h2>
            </article>

            <article className="rounded-2xl bg-white p-6">
              <p className="text-sm text-slate-500">Claim type</p>
              <h2 className="mt-2 text-2xl font-bold">{claim.claim_type}</h2>
            </article>

            <article className="rounded-2xl bg-white p-6">
              <p className="text-sm text-slate-500">Current status</p>
              <h2 className="mt-2 text-lg font-bold capitalize text-teal-700">
                {formatStatus(claim.status)}
              </h2>
            </article>
          </div>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-bold">Incident description</h2>
            <p className="mt-3 whitespace-pre-wrap text-slate-600">{claim.description}</p>
          </section>

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-bold">Supporting documents</h2>

              {!["APPROVED", "REJECTED", "SETTLED"].includes(claim.status) && (
                <label className="cursor-pointer rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white">
                  {uploading ? "Analyzing..." : "Upload document"}

                  <input
                    className="sr-only"
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    disabled={uploading}
                    onChange={(event) => {
                      void handleUpload(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>

            {message && (
              <p className="mt-4 rounded-lg bg-teal-50 p-3 text-sm text-teal-700">
                {message}
              </p>
            )}

            {documents.length === 0 && (
              <p className="mt-5 text-slate-500">No supporting documents uploaded.</p>
            )}

            <div className="mt-5 space-y-3">
              {documents.map((document) => (
                <article
                  key={document.document_id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="text-teal-600" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{document.filename}</p>
                      <p className="text-sm text-slate-500">
                        {document.extracted_data?.document_type || "Supporting document"}
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs capitalize">
                      {formatStatus(document.status)}
                    </span>
                  </div>

                  {document.extracted_data?.summary && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      {document.extracted_data.summary}
                    </p>
                  )}

                  {document.extracted_data?.mentioned_amount != null && (
                    <p className="mt-3 text-sm font-semibold text-teal-700">
                      Extracted amount:{" "}
                      {document.extracted_data.currency === "INR"
                        ? formatCurrency(document.extracted_data.mentioned_amount)
                        : `${document.extracted_data.mentioned_amount} ${document.extracted_data.currency || ""}`}
                    </p>
                  )}
                </article>
              ))}
            </div>
          </section>
          <ClaimAdvisor claimId={claim.id} />
        </>
      )}
    </DashboardLayout>
  );
}
