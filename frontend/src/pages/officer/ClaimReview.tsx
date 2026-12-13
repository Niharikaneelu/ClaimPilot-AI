import PolicyIntelligence from "../../components/officer/PolicyIntelligence";
import AnalysisHistory from "../../components/officer/AnalysisHistory";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  RefreshCw,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

import OfficerLayout from "../../components/layout/OfficerLayout";
import EvidenceChecklist from "../../components/advisor/EvidenceChecklist";
import DecisionPanel from "../../components/officer/DecisionPanel";
import ReviewHistory from "../../components/officer/ReviewHistory";

import { getClaim } from "../../api/claims";
import {
  getOfficerReport,
  reassessClaim,
} from "../../api/officer";

import type { Claim } from "../../types/claim";
import type { OfficerReportResponse } from "../../types/officer";

import {
  formatCurrency,
  formatStatus,
} from "../../utils/format";

export default function ClaimReview() {
  const { claimId } = useParams<{ claimId: string }>();

  const [claim, setClaim] = useState<Claim | null>(null);

  const [analysis, setAnalysis] =
    useState<OfficerReportResponse | null>(null);

  const [historyRefresh, setHistoryRefresh] = useState(0);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const [queuedVersion, setQueuedVersion] =
    useState<number | null>(null);

  const reassessmentPending =
    queuedVersion !== null &&
    (
      analysis === null ||
      analysis.analysis_version <= queuedVersion
    );

  useEffect(() => {
    if (!claimId) return;

    let cancelled = false;
    let running = false;

    async function load() {
      if (running) return;

      running = true;

      try {
        const claimData = await getClaim(claimId!);

        if (!cancelled) {
          setClaim(claimData);
          setError("");
        }

        try {
          const reportData = await getOfficerReport(claimId!);

          if (!cancelled) {
            setAnalysis(reportData);
          }
        } catch {
          if (!cancelled) {
            setAnalysis(null);
          }
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load the requested claim.");
        }
      } finally {
        running = false;
      }
    }

    void load();

    const timer = setInterval(() => {
      void load();
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [claimId, historyRefresh]);

  async function handleReassess() {
    if (!claimId || busy || reassessmentPending) return;

    setBusy(true);
    setMessage("");
    setError("");

    const currentVersion = analysis?.analysis_version ?? 0;

    try {
      await reassessClaim(claimId);

      setQueuedVersion(currentVersion);

      setMessage(
        "Reassessment queued. The latest findings will appear automatically."
      );
    } catch {
      setError("Unable to queue claim reassessment.");
    } finally {
      setBusy(false);
    }
  }

  const report = analysis?.report;

  const finalized = claim
    ? ["APPROVED", "REJECTED", "SETTLED"].includes(claim.status)
    : false;

  return (
    <OfficerLayout>

      <Link
        to="/officer/claims"
        className="flex items-center gap-2 text-sm font-semibold text-teal-600"
      >
        <ArrowLeft size={18} />
        Back to review queue
      </Link>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl bg-red-50 p-4 text-red-700"
        >
          {error}
        </p>
      )}

      {message && (
        <p className="mt-5 rounded-xl bg-teal-50 p-4 text-teal-700">
          {queuedVersion !== null &&
          analysis &&
          analysis.analysis_version > queuedVersion
            ? `Reassessment completed. Analysis version ${analysis.analysis_version} is available.`
            : message}
        </p>
      )}

      {!claim && !error && (
        <p className="mt-6 text-slate-500">
          Loading claim...
        </p>
      )}

      {claim && claim.id === claimId && (
        <>

          {/* Claim header */}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Claim #{claim.id.slice(0, 8).toUpperCase()}
              </h1>

              <p className="mt-2 text-slate-500">
                {claim.claimant_name} - {claim.policy_number}
              </p>
            </div>

            {!finalized &&
              claim.status !== "PROCESSING" && (
                <button
                  disabled={busy || reassessmentPending}
                  onClick={() => void handleReassess()}
                  className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw
                    size={18}
                    className={
                      busy || reassessmentPending
                        ? "animate-spin"
                        : ""
                    }
                  />

                  {busy
                    ? "Queuing..."
                    : reassessmentPending
                      ? "Reassessment pending..."
                      : "Reassess claim"}
                </button>
              )}

          </div>

          {/* Claim summary */}

          <div className="mt-6 grid gap-4 md:grid-cols-3">

            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                Submitted amount
              </p>

              <h2 className="mt-2 text-2xl font-bold">
                {formatCurrency(claim.claim_amount)}
              </h2>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                Estimated payable
              </p>

              <h2 className="mt-2 text-2xl font-bold text-teal-700">
                {report?.estimated_payable == null
                  ? "Unavailable"
                  : formatCurrency(report.estimated_payable)}
              </h2>

              <p className="mt-2 text-xs text-slate-500">
                Provisional AI-assisted estimate
              </p>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-sm text-slate-500">
                Current status
              </p>

              <h2 className="mt-2 text-xl font-bold capitalize">
                {formatStatus(claim.status)}
              </h2>
            </article>

          </div>

          {/* Incident description */}

          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">

            <h2 className="text-xl font-bold">
              Incident description
            </h2>

            <p className="mt-3 whitespace-pre-wrap text-slate-600">
              {claim.description}
            </p>

          </section>

          {/* AI report */}

          {!report?.recommendation ? (

            <p className="mt-6 rounded-xl bg-amber-50 p-4 text-amber-800">
              AI officer report is not available yet.
            </p>

          ) : (

            <div className="mt-6 space-y-6">

              {/* AI assessment */}

              <section className="rounded-2xl border border-teal-200 bg-white p-6">

                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <Sparkles className="text-teal-600" />
                  AI assessment
                </h2>

                <p className="mt-2 text-xs text-slate-500">
                  Analysis version {analysis?.analysis_version}
                </p>

                <div className="mt-5 rounded-xl bg-teal-50 p-4">

                  <p className="text-sm text-teal-700">
                    Recommended next action
                  </p>

                  <p className="mt-2 text-xl font-bold capitalize text-teal-900">
                    {formatStatus(report.recommendation)}
                  </p>

                </div>

                <p className="mt-5 text-sm text-slate-500">
                  Assigned review queue
                </p>

                <p className="mt-1 font-semibold capitalize">
                  {formatStatus(report.review_queue)}
                </p>

                <h3 className="mb-3 mt-6 font-bold">
                  Recommended officer actions
                </h3>

                <ul className="list-inside list-disc space-y-2 text-sm text-slate-600">

                  {(report.recommended_actions ?? []).map(
                    (action, index) => (
                      <li key={index}>
                        {action}
                      </li>
                    )
                  )}

                </ul>

              </section>

              {/* Fraud risk screening */}

              <section className="rounded-2xl border border-slate-200 bg-white p-6">

                <h2 className="flex items-center gap-2 text-xl font-bold">
                  <ShieldCheck className="text-teal-600" />
                  Fraud risk screening
                </h2>

                <div className="mt-4 flex items-center gap-4">

                  <span
                    className={`rounded-full px-4 py-2 text-sm font-semibold ${
                      report.risk_level === "HIGH"
                        ? "bg-red-100 text-red-700"
                        : report.risk_level === "MEDIUM"
                          ? "bg-amber-100 text-amber-700"
                          : report.risk_level === "LOW"
                            ? "bg-teal-100 text-teal-700"
                            : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {report.risk_level ?? "UNKNOWN"}
                  </span>

                  <p className="text-3xl font-bold">

                    {report.risk_score == null
                      ? "Unavailable"
                      : report.risk_score.toFixed(2)}

                  </p>

                </div>

                <p className="mt-4 text-xs text-slate-500">
                  Rule-based screening score. Risk indicators
                  are not proof of fraud.
                </p>

              </section>

              {/* Evidence discrepancies */}

              {(report.discrepancies ?? []).length > 0 && (

                <section className="rounded-2xl border border-amber-200 bg-white p-6">

                  <h2 className="flex items-center gap-2 text-xl font-bold">

                    <AlertTriangle className="text-amber-600" />

                    Evidence discrepancies

                  </h2>

                  <div className="mt-5 space-y-4">

                    {report.discrepancies.map((item, index) => (

                      <article
                        key={index}
                        className="rounded-xl bg-amber-50 p-4"
                      >

                        <h3 className="font-semibold capitalize">
                          {formatStatus(item.type)}
                        </h3>

                        {item.difference != null && (

                          <p className="mt-3 text-2xl font-bold text-amber-800">

                            {formatCurrency(item.difference)}

                          </p>

                        )}

                        <p className="mt-3 text-sm text-amber-900">
                          {item.message}
                        </p>

                      </article>

                    ))}

                  </div>

                </section>

              )}

              {/* Evidence checklist */}

              {report.evidence_checklist && (

                <EvidenceChecklist
                  data={report.evidence_checklist}
                />

              )}

              {/* Verification checklist */}

              <section className="rounded-2xl border border-slate-200 bg-white p-6">

                <h2 className="text-xl font-bold">
                  Verification checklist
                </h2>

                <div className="mt-4 divide-y divide-slate-100">

                  {(report.checklist ?? []).map((item, index) => (

                    <div
                      key={index}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >

                      <span className="text-sm font-medium">
                        {item.check}
                      </span>

                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs capitalize">
                        {formatStatus(item.status)}
                      </span>

                    </div>

                  ))}

                </div>

              </section>

              {/* Explainable policy intelligence */}

              <PolicyIntelligence
                data={report.policy_intelligence}
              />

              {claimId && analysis && (
                <AnalysisHistory
                  claimId={claimId}
                  latestVersion={analysis.analysis_version}
                />
              )}

              {/* Human decision interface */}

              {claimId && analysis && analysis.claim_id === claimId && (

                <DecisionPanel
                  key={claimId}
                  claimId={claimId}
                  analysisVersion={analysis.analysis_version}
                  status={claim.status}
                  estimatedPayable={report.estimated_payable}
                  disabled={
                    busy ||
                    reassessmentPending ||
                    Boolean(error)
                  }
                  onCompleted={() => {

                    setHistoryRefresh(
                      (previous) => previous + 1
                    );

                  }}
                />

              )}

            </div>

          )}

          {/* Decision history and audit trail */}

          {claimId && (

            <div className="mt-6">

              <ReviewHistory
                key={claimId}
                claimId={claimId}
                refreshKey={historyRefresh}
              />

            </div>

          )}

        </>
      )}

    </OfficerLayout>
  );
}

