import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ShieldCheck,
  FileText,
  Clock,
  CheckCircle,
  ArrowRight,
  Plus,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { getClaims, getPolicies } from "../../api/claims";
import type { Claim, Policy } from "../../types/claim";
import {
  formatCurrency,
  formatDate,
  formatStatus,
} from "../../utils/format";

export default function Dashboard() {
  const { user } = useAuth();

  const [claims, setClaims] = useState<Claim[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [claimData, policyData] = await Promise.all([
          getClaims(),
          getPolicies(),
        ]);

        setClaims(claimData);
        setPolicies(policyData);
      } catch {
        setError("Unable to load your dashboard. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, []);

  const finalized = ["APPROVED", "REJECTED", "SETTLED"];

  const stats = [
    {
      label: "Active policies",
      value: policies.filter((p) => p.is_active).length,
      icon: ShieldCheck,
    },
    {
      label: "Total claims",
      value: claims.length,
      icon: FileText,
    },
    {
      label: "In progress",
      value: claims.filter((c) => !finalized.includes(c.status)).length,
      icon: Clock,
    },
    {
      label: "Approved claims",
      value: claims.filter((c) =>
        ["APPROVED", "SETTLED"].includes(c.status)
      ).length,
      icon: CheckCircle,
    },
  ];

  return (
    <DashboardLayout>
      <section className="rounded-3xl bg-gradient-to-r from-slate-950 to-teal-950 p-8 text-white">
        <p className="text-sm font-semibold text-teal-400">
          Your insurance workspace
        </p>

        <h1 className="mt-3 text-3xl font-bold md:text-4xl">
          Welcome, {user?.full_name}
        </h1>

        <p className="mt-3 max-w-xl text-slate-300">
          Track your claims, manage supporting documents and understand
          your insurance options with AI-assisted recommendations.
        </p>

        <Link
          to="/customer/new-claim"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-3 font-semibold text-slate-950"
        >
          <Plus size={19} />
          Submit a claim
        </Link>
      </section>

      {loading && (
        <p className="mt-8 text-slate-500">Loading dashboard...</p>
      )}

      {error && (
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <article
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <stat.icon className="mb-4 text-teal-600" size={25} />
                <p className="text-sm text-slate-500">{stat.label}</p>
                <h2 className="mt-2 text-3xl font-bold">{stat.value}</h2>
              </article>
            ))}
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <h2 className="text-xl font-bold">Recent claims</h2>

              <Link
                to="/customer/claims"
                className="flex items-center gap-2 text-sm font-semibold text-teal-600"
              >
                View all <ArrowRight size={16} />
              </Link>
            </div>

            {claims.length === 0 ? (
              <p className="p-8 text-center text-slate-500">
                You have not submitted any claims yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="p-4">Claim ID</th>
                      <th className="p-4">Type</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.slice(0, 5).map((claim) => (
                      <tr
                        key={claim.id}
                        className="border-t border-slate-100"
                      >
                        <td className="p-4 font-medium">
                          {claim.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="p-4">{claim.claim_type}</td>
                        <td className="p-4 font-semibold">
                          {formatCurrency(claim.claim_amount)}
                        </td>
                        <td className="p-4">
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium capitalize text-amber-700">
                            {formatStatus(claim.status)}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500">
                          {formatDate(claim.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
