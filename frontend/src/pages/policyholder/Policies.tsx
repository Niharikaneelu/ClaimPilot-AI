import { useEffect, useState } from "react";
import { ShieldCheck, Car, HeartPulse } from "lucide-react";
import { Link } from "react-router-dom";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { getPolicies } from "../../api/claims";
import type { Policy } from "../../types/claim";
import { formatCurrency, formatDate } from "../../utils/format";

export default function Policies() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getPolicies()
      .then(setPolicies)
      .catch(() => setError("Unable to load your policies."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <h1 className="text-3xl font-bold">My policies</h1>
      <p className="mt-2 text-slate-500">
        View your insurance coverage and policy conditions.
      </p>

      {loading && <p className="mt-6">Loading policies...</p>}
      {error && <p role="alert" className="mt-6 text-red-600">{error}</p>}

      {!loading && !error && policies.length === 0 && (
        <div className="mt-8 rounded-2xl bg-white p-8 text-slate-500">
          No insurance policies are linked to your account.
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        {policies.map((policy) => {
          const Icon = policy.policy_type === "MOTOR" ? Car : HeartPulse;

          return (
            <article
              key={policy.policy_number}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div className="bg-slate-950 p-6 text-white">
                <div className="flex items-center justify-between">
                  <Icon className="text-teal-400" size={32} />
                  <span className="rounded-full bg-teal-400/15 px-3 py-1 text-xs text-teal-300">
                    {policy.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h2 className="mt-5 text-xl font-bold">
                  {policy.policy_type} Insurance
                </h2>

                <p className="mt-2 text-slate-400">
                  {policy.policy_number}
                </p>
              </div>

              <div className="space-y-6 p-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">Coverage limit</p>
                    <p className="mt-1 text-2xl font-bold text-teal-700">
                      {formatCurrency(policy.coverage_limit)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Deductible</p>
                    <p className="mt-1 text-xl font-bold">
                      {formatCurrency(policy.deductible)}
                    </p>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <p className="text-sm text-slate-500">Policy period</p>
                  <p className="mt-1 font-medium">
                    {formatDate(policy.start_date)} - {formatDate(policy.end_date)}
                  </p>
                </div>

                <div>
                  <h3 className="mb-3 font-semibold">Covered events</h3>
                  <div className="flex flex-wrap gap-2">
                    {policy.covered_events.map((event) => (
                      <span
                        key={event}
                        className="rounded-full bg-teal-50 px-3 py-1 text-xs text-teal-700"
                      >
                        {event}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-semibold">Exclusions</h3>
                  <ul className="list-inside list-disc space-y-1 text-sm text-slate-600">
                    {policy.exclusions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="mb-3 font-semibold">Required documents</h3>
                  <ul className="space-y-2">
                    {policy.required_documents.map((document) => (
                      <li key={document} className="flex items-center gap-2 text-sm text-slate-600">
                        <ShieldCheck size={17} className="text-teal-600" />
                        {document}
                      </li>
                    ))}
                  </ul>
                </div>

                {policy.is_active && (
                  <Link
                    to={`/customer/new-claim?policy=${encodeURIComponent(policy.policy_number)}`}
                    className="block rounded-xl bg-teal-600 p-3 text-center font-semibold text-white hover:bg-teal-700"
                  >
                    Submit a claim
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
