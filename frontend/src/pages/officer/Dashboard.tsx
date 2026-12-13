import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  FileText,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Wallet,
  RefreshCw,
} from "lucide-react";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import OfficerLayout from "../../components/layout/OfficerLayout";
import { useAuth } from "../../context/AuthContext";
import { getClaims } from "../../api/claims";
import type { Claim } from "../../types/claim";

import {
  formatCurrency,
  formatDate,
  formatStatus,
} from "../../utils/format";

const COLORS = [
  "#0d9488",
  "#f59e0b",
  "#64748b",
  "#2563eb",
  "#dc2626",
  "#8b5cf6",
];

export default function OfficerDashboard() {
  const { user } = useAuth();

  const [claims, setClaims] = useState<Claim[]>([]);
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
        const data = await getClaims();

        if (!cancelled) {
          setClaims(data);
          setError("");
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load the officer dashboard.");
        }
      } finally {
        running = false;
        if (!cancelled) setLoading(false);
      }
    }

    void load();

    const timer = setInterval(() => void load(), 15000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [refreshKey]);

  const pending = claims.filter(
    (claim) => claim.status === "PENDING_REVIEW"
  );

  const escalated = claims.filter(
    (claim) => claim.status === "ESCALATED"
  );

  const approved = claims.filter(
    (claim) =>
      ["APPROVED", "SETTLED"].includes(claim.status)
  );

  const totalAmount = claims.reduce(
    (total, claim) => total + Number(claim.claim_amount),
    0
  );

  const stats = [
    {
      label: "Total claims",
      value: claims.length,
      icon: FileText,
      color: "text-blue-600",
    },
    {
      label: "Awaiting review",
      value: pending.length,
      icon: Clock,
      color: "text-amber-600",
    },
    {
      label: "Escalated claims",
      value: escalated.length,
      icon: AlertTriangle,
      color: "text-red-600",
    },
    {
      label: "Approved claims",
      value: approved.length,
      icon: CheckCircle2,
      color: "text-teal-600",
    },
  ];

  const statusCounts = claims.reduce<Record<string, number>>(
    (result, claim) => {
      result[claim.status] = (result[claim.status] || 0) + 1;
      return result;
    },
    {}
  );

  const chartData = Object.entries(statusCounts).map(
    ([status, value]) => ({
      name: formatStatus(status),
      value,
    })
  );

  const reviewQueue = claims.filter((claim) =>
    ["PENDING_REVIEW", "INFORMATION_REQUIRED", "ESCALATED"].includes(
      claim.status
    )
  );

  return (
    <OfficerLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-600">
            Claims operations
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            Welcome, {user?.full_name}
          </h1>

          <p className="mt-2 text-slate-500">
            Monitor claims and review AI-assisted assessments.
          </p>
        </div>

        <button
          onClick={() => setRefreshKey((value) => value + 1)}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {loading && (
        <p className="mt-6 text-slate-500">
          Loading claims workspace...
        </p>
      )}

      {error && (
        <p role="alert" className="mt-6 text-red-600">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <article
                key={stat.label}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <stat.icon className={stat.color} size={26} />

                <p className="mt-4 text-sm text-slate-500">
                  {stat.label}
                </p>

                <h2 className="mt-2 text-3xl font-bold">
                  {stat.value}
                </h2>
              </article>
            ))}
          </section>

          <section className="mt-6 grid gap-6 xl:grid-cols-2">
            <article className="rounded-2xl bg-slate-950 p-7 text-white">
              <Wallet className="mb-5 text-teal-400" size={30} />

              <p className="text-sm text-slate-400">
                Total submitted claim value
              </p>

              <h2 className="mt-3 text-4xl font-bold">
                {formatCurrency(totalAmount)}
              </h2>

              <p className="mt-4 text-sm text-slate-400">
                Combined submitted amounts, not approved settlement value.
              </p>

              <Link
                to="/officer/claims"
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 font-semibold text-slate-950"
              >
                Open review queue
                <ArrowRight size={18} />
              </Link>
            </article>

            <article className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold">
                Claim status distribution
              </h2>

              {chartData.length === 0 ? (
                <p className="mt-8 text-slate-500">
                  No claims available.
                </p>
              ) : (
                <>
                  <div className="mt-4 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={chartData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={4}
                        >
                          {chartData.map((item, index) => (
                            <Cell
                              key={item.name}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex flex-wrap justify-center gap-3">
                    {chartData.map((item, index) => (
                      <span
                        key={item.name}
                        className="flex items-center gap-2 text-xs capitalize text-slate-600"
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor:
                              COLORS[index % COLORS.length],
                          }}
                        />

                        {item.name}: {item.value}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </article>
          </section>

          <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 p-6">
              <h2 className="text-xl font-bold">
                Claims requiring attention
              </h2>

              <Link
                to="/officer/claims"
                className="text-sm font-semibold text-teal-600"
              >
                View queue
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th className="p-4">Claim ID</th>
                    <th className="p-4">Policyholder</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {reviewQueue.slice(0, 5).map((claim) => (
                    <tr
                      key={claim.id}
                      className="border-t border-slate-100"
                    >
                      <td className="p-4 font-medium">
                        {claim.id.slice(0, 8).toUpperCase()}
                      </td>

                      <td className="p-4">
                        {claim.claimant_name}
                      </td>

                      <td className="p-4 font-semibold">
                        {formatCurrency(claim.claim_amount)}
                      </td>

                      <td className="p-4">
                        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs capitalize text-amber-700">
                          {formatStatus(claim.status)}
                        </span>
                      </td>

                      <td className="p-4 text-slate-500">
                        {formatDate(claim.created_at)}
                      </td>

                      <td className="p-4">
                        <Link
                          to={`/officer/claims/${claim.id}`}
                          className="font-semibold text-teal-600"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {reviewQueue.length === 0 && (
                <p className="p-8 text-center text-slate-500">
                  No claims currently require review.
                </p>
              )}
            </div>
          </section>
        </>
      )}
    </OfficerLayout>
  );
}
