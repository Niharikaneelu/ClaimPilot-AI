import { useState } from "react";
import { isAxiosError } from "axios";
import { ShieldCheck, AlertTriangle } from "lucide-react";

import { reviewClaim } from "../../api/officer";
import type { ReviewRequest } from "../../types/officer";

interface Props {
  claimId: string;
  analysisVersion: number;
  status: string;
  estimatedPayable: number | null;
  onCompleted: () => void;
  disabled?: boolean;
}

type Decision = ReviewRequest["decision"];

export default function DecisionPanel({
  claimId,
  analysisVersion,
  status,
  estimatedPayable,
  onCompleted,
  disabled = false,
}: Props) {
  const [decision, setDecision] =
    useState<Decision>("REQUEST_INFORMATION");

  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [reviewVersion] = useState(analysisVersion);

  const stale = reviewVersion !== analysisVersion;

  const readyForReview = [
    "PENDING_REVIEW",
    "INFORMATION_REQUIRED",
    "ESCALATED",
  ].includes(status);

  const amountValid =
    decision !== "APPROVE" ||
    (
      amount.trim() !== "" &&
      Number.isFinite(Number(amount)) &&
      Number(amount) > 0
    );

  const canSubmit =
    readyForReview &&
    !disabled &&
    !stale &&
    !busy &&
    confirmed &&
    amountValid &&
    reason.trim().length >= 10;

  async function submitDecision() {
    if (!canSubmit) return;

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const payload: ReviewRequest = {
        decision,
        reason: reason.trim(),
        analysis_version: reviewVersion,
      };

      if (decision === "APPROVE") {
        payload.approved_amount = Number(amount);
      }

      await reviewClaim(claimId, payload);

      setSuccess("Decision recorded successfully.");
      setConfirmed(false);
      setReason("");
      setAmount("");

      onCompleted();
    } catch (err) {
      const detail = isAxiosError(err)
        ? err.response?.data?.detail
        : undefined;

      setError(
        typeof detail === "string"
          ? detail
          : "Unable to record decision. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">

      <div className="flex items-center gap-3">
        <ShieldCheck className="text-teal-600" size={26} />

        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Human Decision
          </h2>

          <p className="text-sm text-slate-500">
            Reviewing analysis version {reviewVersion}
          </p>
        </div>
      </div>

      <div className="mt-5 flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
        <AlertTriangle size={20} className="shrink-0" />

        <p>
          AI recommendations are advisory only.
          Verify the policy and supporting evidence
          before recording your decision.
        </p>
      </div>

      {stale && (
        <p className="mt-4 rounded-xl bg-red-50 p-4 text-red-700">
          A newer analysis is available.
          Reload this page and review it before submitting.
        </p>
      )}

      {!readyForReview ? (
        <p className="mt-5 text-slate-500">
          This claim is not currently available for review.
        </p>
      ) : (
        <fieldset
          disabled={busy || disabled || stale}
          className="mt-6 space-y-5"
        >
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Final decision
            </label>

            <select
              value={decision}
              onChange={(e) => {
                setDecision(e.target.value as Decision);
                setConfirmed(false);
              }}
              className="w-full rounded-xl border border-slate-300 p-3"
            >
              <option value="REQUEST_INFORMATION">
                Request additional information
              </option>

              <option value="APPROVE">
                Approve claim
              </option>

              <option value="REJECT">
                Reject claim
              </option>

              <option value="ESCALATE">
                Escalate for investigation
              </option>
            </select>
          </div>

          {decision === "APPROVE" && (
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Approved amount (INR)
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setConfirmed(false);
                }}
                className="w-full rounded-xl border border-slate-300 p-3"
              />

              {estimatedPayable !== null && (
                <p className="mt-2 text-sm text-slate-500">
                  AI estimated payable: INR{" "}
                  {estimatedPayable.toLocaleString("en-IN")}
                </p>
              )}
            </div>
          )}

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Decision justification
            </label>

            <textarea
              rows={5}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                setConfirmed(false);
              }}
              placeholder="Explain the evidence and reasoning behind your decision..."
              className="w-full rounded-xl border border-slate-300 p-3"
            />

            <p className="mt-1 text-xs text-slate-500">
              Minimum 10 characters
            </p>
          </div>

          <label className="flex items-start gap-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-1"
            />

            I confirm that I have reviewed the available
            evidence and accept responsibility for this decision.
          </label>

          <button
            type="button"
            onClick={submitDecision}
            disabled={!canSubmit}
            className="w-full rounded-xl bg-teal-600 px-5 py-3 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Recording decision..." : "Submit decision"}
          </button>
        </fieldset>
      )}

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="mt-4 rounded-xl bg-green-50 p-3 text-green-700">
          {success}
        </p>
      )}

    </section>
  );
}
