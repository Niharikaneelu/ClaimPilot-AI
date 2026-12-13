import { useEffect, useState } from "react";
import axios from "axios";
import { Sparkles, RefreshCw } from "lucide-react";

import {
  getRecommendation,
  getProcessingEstimate,
} from "../../api/advisor";

import type {
  RecommendationResponse,
  ProcessingEstimate as Estimate,
} from "../../types/advisor";

import RecommendationPanel from "./RecommendationPanel";
import ProcessingEstimate from "./ProcessingEstimate";
import BenefitSimulator from "./BenefitSimulator";

export default function ClaimAdvisor({
  claimId,
}: {
  claimId: string;
}) {
  const [report, setReport] =
    useState<RecommendationResponse | null>(null);

  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let running = false;

    async function load() {
      if (running) return;
      running = true;

      try {
        const data = await getRecommendation(claimId);

        if (!cancelled) {
          setReport(data);
          setError("");
        }

        try {
          const time = await getProcessingEstimate(claimId);

          if (!cancelled) setEstimate(time);
        } catch {
          if (!cancelled) setEstimate(null);
        }
      } catch (err) {
        if (!cancelled) {
          if (axios.isAxiosError(err) &&
              err.response?.status === 404) {
            setError("AI recommendations are not available yet.");
          } else {
            setError("Unable to load AI recommendations.");
          }
        }
      } finally {
        running = false;
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    const timer = setInterval(() => void load(), 10000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [claimId, refreshKey]);

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Sparkles className="text-teal-600" />
          Claim intelligence
        </h2>

        <button
          onClick={() => setRefreshKey((value) => value + 1)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm"
        >
          <RefreshCw size={16} />
          Refresh analysis
        </button>
      </div>

      {loading && (
        <p className="rounded-xl bg-white p-5 text-slate-500">
          Retrieving AI analysis...
        </p>
      )}

      {error && (
        <p className="rounded-xl bg-amber-50 p-5 text-sm text-amber-800">
          {error}
        </p>
      )}

      {report?.recommendation?.category && (
        <>
          <p className="text-xs text-slate-500">
            AI analysis version {report.analysis_version}
          </p>

          <RecommendationPanel
            recommendation={report.recommendation}
          />

          {estimate && <ProcessingEstimate data={estimate} />}

          <BenefitSimulator
            key={`${claimId}-${report.analysis_version}`}
            claimId={claimId}
          />
        </>
      )}
    </div>
  );
}
