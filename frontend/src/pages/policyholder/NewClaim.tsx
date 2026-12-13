import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { UploadCloud, FileText, X, ArrowRight } from "lucide-react";
import axios from "axios";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { createClaim, getPolicies } from "../../api/claims";
import { uploadDocument } from "../../api/documents";
import type { Policy } from "../../types/claim";

export default function NewClaim() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [policies, setPolicies] = useState<Policy[]>([]);
  const [policyNumber, setPolicyNumber] = useState(params.get("policy") || "");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [submittedId, setSubmittedId] = useState("");

  useEffect(() => {
    getPolicies()
      .then((items) => setPolicies(items.filter((item) => item.is_active)))
      .catch(() => setError("Unable to load policies."));
  }, []);

  const selectedPolicy = policies.find(
    (item) => item.policy_number === policyNumber
  );

  function addFiles(newFiles: FileList | null) {
    if (!newFiles) return;

    setError("");

    const accepted: File[] = [];

    for (const file of Array.from(newFiles)) {
      if (file.size > 10 * 1024 * 1024) {
        setError(`${file.name} exceeds the 10 MB limit.`);
        continue;
      }

      if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
        setError(`${file.name} is not a supported file.`);
        continue;
      }

      accepted.push(file);
    }

    setFiles((previous) => [...previous, ...accepted]);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    if (submittedId) return;

    if (!selectedPolicy || !user) {
      setError("Please select an insurance policy.");
      return;
    }

    setBusy(true);
    setError("");
    setProgress("Submitting your claim...");

    try {
      const claim = await createClaim({
        policy_number: selectedPolicy.policy_number,
        claimant_name: user.full_name,
        claim_type: selectedPolicy.policy_type,
        claim_amount: Number(amount),
        description,
      });

      setSubmittedId(claim.id);

      let failed = 0;

      for (let index = 0; index < files.length; index++) {
        setProgress(`Analyzing document ${index + 1} of ${files.length}...`);

        try {
          const result = await uploadDocument(claim.id, files[index]);

          if (result.status !== "ANALYZED") failed++;
        } catch {
          failed++;
        }
      }

      if (failed > 0) {
        setError(
          `Your claim was submitted, but ${failed} document(s) could not be analyzed. Open your claim to inspect the uploads.`
        );
      } else {
        navigate(`/customer/claims/${claim.id}`);
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;
        setError(typeof detail === "string" ? detail : "Unable to submit claim.");
      } else {
        setError("Unable to submit claim.");
      }
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-teal-500";

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold">Submit a claim</h1>

      <p className="mt-2 text-slate-500">
        Enter your claim details and provide supporting evidence.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 max-w-4xl space-y-6">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">Claim information</h2>

          <div>
            <label htmlFor="policy" className="mb-2 block text-sm font-semibold">
              Insurance policy
            </label>

            <select
              id="policy"
              value={policyNumber}
              onChange={(event) => setPolicyNumber(event.target.value)}
              required
              className={inputClass}
            >
              <option value="">Select your policy</option>
              {policies.map((policy) => (
                <option key={policy.policy_number} value={policy.policy_number}>
                  {policy.policy_number} - {policy.policy_type}
                </option>
              ))}
            </select>
          </div>

          {selectedPolicy && (
            <div className="rounded-xl bg-teal-50 p-4 text-sm text-teal-800">
              Claim type: {selectedPolicy.policy_type}
              <br />
              Deductible: INR {selectedPolicy.deductible}
            </div>
          )}

          <div>
            <label htmlFor="amount" className="mb-2 block text-sm font-semibold">
              Claimed amount (INR)
            </label>

            <input
              id="amount"
              type="number"
              min="0.01"
              step="0.01"
              required
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="45000"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="description" className="mb-2 block text-sm font-semibold">
              Incident description
            </label>

            <textarea
              id="description"
              rows={5}
              required
              minLength={10}
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe what happened, including the incident date, location and damage."
              className={inputClass}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold">Supporting documents</h2>

          <p className="mt-2 text-sm text-slate-500">
            Upload PDF, JPG or PNG files. Maximum 10 MB per file.
            Use fictional documents during this demonstration.
          </p>

          <label className="mt-5 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 hover:border-teal-500">
            <UploadCloud className="mb-3 text-teal-600" size={35} />
            <span className="font-semibold">Choose supporting documents</span>

            <input
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              className="sr-only"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>

          <div className="mt-4 space-y-2">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"
              >
                <FileText size={20} className="text-teal-600" />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-slate-500">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  disabled={busy}
                  onClick={() => setFiles((items) => items.filter((_, i) => i !== index))}
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>
        </section>

        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {busy && (
          <p className="rounded-xl bg-teal-50 p-4 text-teal-700">{progress}</p>
        )}

        {submittedId && !busy ? (
          <button
            type="button"
            onClick={() => navigate(`/customer/claims/${submittedId}`)}
            className="rounded-xl bg-teal-600 px-6 py-3 font-semibold text-white"
          >
            View submitted claim
          </button>
        ) : (
          <button
            disabled={busy}
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Processing..." : "Submit claim"}
            <ArrowRight size={18} />
          </button>
        )}
      </form>
    </DashboardLayout>
  );
}
