import { useEffect, useState } from "react";
import { History } from "lucide-react";

import { getAnalysisHistory } from "../../api/officer";

interface Props {
  claimId: string;
  latestVersion: number;
}

interface HistoryItem {
  analysis_version: number;
  created_at?: string;
  recommendation?: string;
  risk_score?: number;
  policy_result?: {
    estimated_payable?: number;
  };
  evidence_result?: {
    document_count?: number;
  };
}

export default function AnalysisHistory({
  claimId,
  latestVersion,
}: Props) {

  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    let active = true;

    async function load() {

      setLoading(true);
      setError("");

      try {

        const data = await getAnalysisHistory(claimId);

        if (!Array.isArray(data)) {
          throw new Error("Unexpected history response");
        }

        const versions = (data as unknown as HistoryItem[])
          .filter((item) => Number.isFinite(item.analysis_version))
          .sort((a, b) => b.analysis_version - a.analysis_version);

        if (active) {
          setItems(versions);
        }

      } catch {

        if (active) {
          setError("Unable to load analysis history.");
        }

      } finally {

        if (active) setLoading(false);

      }
    }

    void load();

    return () => {
      active = false;
    };

  }, [claimId, latestVersion]);

  return (

    <section className="rounded-2xl border border-slate-200 bg-white p-6">

      <h2 className="flex items-center gap-2 text-xl font-bold">
        <History className="text-teal-600" />
        AI Analysis History
      </h2>

      <p className="mt-2 text-sm text-slate-500">
        Versioned assessments stored in MongoDB.
      </p>

      {loading && (
        <p className="mt-4 text-slate-500">Loading history...</p>
      )}

      {error && (
        <p className="mt-4 text-red-600">{error}</p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="mt-4 text-slate-500">
          No historical assessments available.
        </p>
      )}

      {!loading && !error && items.length > 0 && (

        <div className="mt-5 overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-slate-50 text-slate-600">

              <tr>
                <th className="p-3">Version</th>
                <th className="p-3">Recommendation</th>
                <th className="p-3">Risk score</th>
                <th className="p-3">Documents</th>
                <th className="p-3">Estimated payable</th>
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {items.map((item) => (

                <tr key={item.analysis_version}>

                  <td className="p-3">

                    <p className="font-semibold">
                      V{item.analysis_version}
                    </p>

                    {item.analysis_version === latestVersion && (
                      <span className="text-xs font-semibold text-teal-600">
                        Latest
                      </span>
                    )}

                    {item.created_at && (
                      <p className="mt-1 text-xs text-slate-500">
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    )}

                  </td>

                  <td className="p-3">
                    {item.recommendation?.replace(/_/g, " ") ?? "Unavailable"}
                  </td>

                  <td className="p-3">
                    {item.risk_score?.toFixed(2) ?? "Unavailable"}
                  </td>

                  <td className="p-3">
                    {item.evidence_result?.document_count ?? "Unavailable"}
                  </td>

                  <td className="p-3">

                    {item.policy_result?.estimated_payable == null

                      ? "Unavailable"

                      : `INR ${item.policy_result.estimated_payable.toLocaleString("en-IN")}`}

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      )}

      <p className="mt-5 text-xs text-slate-500">
        Historical AI assessments are advisory records,
        not final insurance decisions.
      </p>

    </section>

  );
}
