import { useEffect, useState } from "react";
import { History, ClipboardList } from "lucide-react";

import {
  getDecisions,
  getAuditTrail,
} from "../../api/officer";

import type {
  ClaimDecision,
  AuditRecord,
} from "../../types/officer";

interface Props {
  claimId: string;
  refreshKey: number;
}

export default function ReviewHistory({
  claimId,
  refreshKey,
}: Props) {
  const [decisions, setDecisions] =
    useState<ClaimDecision[]>([]);

  const [audit, setAudit] =
    useState<AuditRecord[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError("");

      try {
        const [decisionData, auditData] =
          await Promise.all([
            getDecisions(claimId),
            getAuditTrail(claimId),
          ]);

        if (active) {
          setDecisions(decisionData);
          setAudit(auditData);
        }
      } catch {
        if (active) {
          setError("Unable to load review history.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [claimId, refreshKey]);

  if (loading) {
    return <p className="text-slate-500">Loading history...</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div className="space-y-6">

      <section className="rounded-2xl border bg-white p-6">

        <h2 className="flex items-center gap-3 text-xl font-bold">
          <History className="text-teal-600" />
          Decision History
        </h2>

        {decisions.length === 0 && (
          <p className="mt-4 text-slate-500">
            No human decisions recorded yet.
          </p>
        )}

        <div className="mt-5 space-y-4">

          {decisions.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-slate-200 p-4"
            >
              <h3 className="font-semibold text-slate-900">
                {item.decision.replace(/_/g, " ")}
              </h3>

              <p className="mt-2 text-sm text-slate-600">
                {item.reason}
              </p>

              <p className="mt-3 text-sm">
                {item.previous_status} → {item.new_status}
              </p>

              {item.approved_amount !== null && (
                <p className="mt-2 font-semibold text-teal-700">
                  Approved: INR{" "}
                  {Number(item.approved_amount).toLocaleString("en-IN")}
                </p>
              )}

              <div className="mt-3 space-y-1 text-xs text-slate-500">
                <p>Analysis version: {item.analysis_version}</p>
                <p>Reviewer: {item.reviewer_id}</p>
                <p>{new Date(item.created_at).toLocaleString()}</p>
              </div>
            </article>
          ))}

        </div>
      </section>

      <section className="rounded-2xl border bg-white p-6">

        <h2 className="flex items-center gap-3 text-xl font-bold">
          <ClipboardList className="text-teal-600" />
          Audit Trail
        </h2>

        {audit.length === 0 && (
          <p className="mt-4 text-slate-500">
            No audit events recorded.
          </p>
        )}

        <div className="mt-5 space-y-4">

          {audit.map((item) => (
            <article
              key={item.id}
              className="border-l-2 border-teal-500 pl-4"
            >
              <p className="font-semibold">
                {item.action.replace(/_/g, " ")}
              </p>

              <p className="mt-1 text-sm text-slate-600">
                {item.actor_type}
              </p>

              <p className="text-xs text-slate-500">
                {new Date(item.created_at).toLocaleString()}
              </p>

              <details className="mt-2">

                <summary className="cursor-pointer text-sm text-teal-700">
                  View event details
                </summary>

                <pre className="mt-2 overflow-auto rounded-lg bg-slate-50 p-3 text-xs">
                  {JSON.stringify(item.details, null, 2)}
                </pre>

              </details>
            </article>
          ))}

        </div>
      </section>
    </div>
  );
}
