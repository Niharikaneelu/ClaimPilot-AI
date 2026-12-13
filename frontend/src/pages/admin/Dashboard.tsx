import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Users,
  Files,
  Clock,
  Activity,
  BrainCircuit,
  LogOut,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import api from "../../api/client";
import { useAuth } from "../../context/AuthContext";

type Distribution = {
  name: string;
  count: number;
};

interface OperationalAnalytics {
  generated_at: string;
  summary: {
    total_claims: number;
    pending_reviews: number;
    information_required: number;
    escalated_claims: number;
    approved_claims: number;
    rejected_claims: number;
    settled_claims: number;
    total_users: number;
    active_users: number;
    total_policies: number;
    total_decisions: number;
    total_submitted_amount: number;
    total_approved_amount: number;
  };
  status_distribution: {
    status: string;
    count: number;
  }[];
  claim_type_distribution: {
    claim_type: string;
    count: number;
  }[];
  user_distribution: {
    role: string;
    count: number;
  }[];
  decision_distribution: {
    decision: string;
    count: number;
  }[];
  claim_volume: {
    date: string;
    count: number;
  }[];
  officer_activity: {
    officer_id: string;
    officer_name: string;
    decisions_recorded: number;
    is_active: boolean;
  }[];
}

interface AIAnalytics {
  summary: {
    analyzed_claims: number;
    unanalyzed_claims: number;
    total_analysis_versions: number;
    flagged_claims: number;
    manual_reviews_required: number;
    successful_policy_analyses: number;
    average_risk_score: number | null;
    documents_in_latest_assessments: number;
    estimated_payable_total: number;
  };
  risk_distribution: {
    risk_level: string;
    count: number;
  }[];
  recommendation_distribution: {
    recommendation: string;
    count: number;
  }[];
  disclaimer: string;
}

interface SystemHealth {
  status: string;
  checked_at: string;
  services: Record<string, string>;
  note: string;
}

const colors = [
  "#0d9488",
  "#f59e0b",
  "#6366f1",
  "#ef4444",
  "#0891b2",
  "#64748b",
];

function label(value: string) {
  return value.replace(/_/g, " ");
}

function currency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(value);
}

function DistributionChart({
  title,
  data,
}: {
  title: string;
  data: Distribution[];
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold text-slate-900">
        {title}
      </h2>

      {data.length === 0 ? (
        <p className="mt-5 text-sm text-slate-500">
          No records available.
        </p>
      ) : (
        <>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="count"
                  nameKey="name"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                >
                  {data.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={colors[index % colors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3">
            {data.map((item, index) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{
                      backgroundColor:
                        colors[index % colors.length],
                    }}
                  />
                  <span>{label(item.name)}</span>
                </div>

                <strong>{item.count}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export default function AdminDashboard() {
  const { user, signOut } = useAuth();

  const [operations, setOperations] =
    useState<OperationalAnalytics | null>(null);

  const [ai, setAI] =
    useState<AIAnalytics | null>(null);

  const [health, setHealth] =
    useState<SystemHealth | null>(null);

  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    let running = false;

    async function load() {
      if (running) return;
      running = true;

      try {
        const results = await Promise.allSettled([
          api.get<OperationalAnalytics>("/api/admin/analytics"),
          api.get<AIAnalytics>("/api/admin/ai-analytics"),
          api.get<SystemHealth>("/api/admin/system-health"),
        ]);

        if (!active) return;

        const failures: string[] = [];

        const operational = results[0];
        const intelligence = results[1];
        const system = results[2];

        if (operational.status === "fulfilled") {
          setOperations(operational.value.data);
        } else {
          setOperations(null);
          failures.push("Operational analytics unavailable.");
        }

        if (intelligence.status === "fulfilled") {
          setAI(intelligence.value.data);
        } else {
          setAI(null);
          failures.push("AI analytics unavailable.");
        }

        if (system.status === "fulfilled") {
          setHealth(system.value.data);
        } else {
          setHealth(null);
          failures.push("System health unavailable.");
        }

        setErrors(failures);
      } finally {
        running = false;
        if (active) setLoading(false);
      }
    }

    void load();

    const timer = setInterval(() => void load(), 15000);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [refresh]);

  const stats = operations?.summary;
  const intelligence = ai?.summary;

  const cards = [
    {
      title: "Total claims",
      value: stats?.total_claims,
      icon: Files,
    },
    {
      title: "Pending reviews",
      value: stats?.pending_reviews,
      icon: Clock,
    },
    {
      title: "Flagged claims",
      value: intelligence?.flagged_claims,
      icon: AlertTriangle,
    },
    {
      title: "Registered users",
      value: stats?.total_users,
      icon: Users,
    },
    {
      title: "Total policies",
      value: stats?.total_policies,
      icon: ShieldCheck,
    },
    {
      title: "AI analysis versions",
      value: intelligence?.total_analysis_versions,
      icon: BrainCircuit,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">

      <header className="flex flex-wrap items-center justify-between gap-4 bg-slate-950 px-6 py-5 text-white">

        <div className="flex items-center gap-3">
          <ShieldCheck size={34} className="text-teal-400" />

          <div>
            <h1 className="text-xl font-bold">
              ClaimPilot <span className="text-teal-400">AI</span>
            </h1>
            <p className="text-xs text-slate-400">
              Administration workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-sm font-semibold">
              {user?.full_name}
            </p>
            <p className="text-xs text-teal-400">Administrator</p>
          </div>

          <button
            onClick={signOut}
            className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>

      </header>

      <main className="mx-auto max-w-7xl space-y-6 p-5 md:p-8">

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-600">
              OPERATIONS CENTER
            </p>

            <h1 className="mt-1 text-3xl font-bold">
              Administration Overview
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Live operational analytics and AI governance.
            </p>
          </div>

          <button
            onClick={() => setRefresh((value) => value + 1)}
            className="flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {loading && (
          <p className="rounded-xl bg-white p-4">
            Loading administrator analytics...
          </p>
        )}

        {errors.map((error) => (
          <p
            key={error}
            className="rounded-xl bg-red-50 p-4 text-red-700"
          >
            {error}
          </p>
        ))}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <article
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">
                    {card.title}
                  </p>

                  <Icon className="text-teal-600" size={23} />
                </div>

                <p className="mt-4 text-3xl font-bold">
                  {card.value ?? "Unavailable"}
                </p>
              </article>
            );
          })}

        </div>

        {stats && (
          <section className="grid gap-4 md:grid-cols-3">

            <article className="rounded-2xl bg-slate-950 p-6 text-white">
              <p className="text-sm text-slate-300">
                Total submitted amount
              </p>
              <p className="mt-3 text-2xl font-bold">
                {currency(stats.total_submitted_amount)}
              </p>
            </article>

            <article className="rounded-2xl bg-teal-700 p-6 text-white">
              <p className="text-sm text-teal-100">
                Total approved amount
              </p>
              <p className="mt-3 text-2xl font-bold">
                {currency(stats.total_approved_amount)}
              </p>
            </article>

            <article className="rounded-2xl border bg-white p-6">
              <p className="text-sm text-slate-500">
                Latest provisional estimates
              </p>
              <p className="mt-3 text-2xl font-bold text-teal-700">
                {intelligence
                  ? currency(intelligence.estimated_payable_total)
                  : "Unavailable"}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Not approved payments
              </p>
            </article>

          </section>
        )}

        {operations && (
          <>
            <section className="rounded-2xl border bg-white p-6">
              <h2 className="text-lg font-bold">
                Claim volume - Last 30 days
              </h2>

              <div className="mt-5 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={operations.claim_volume}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(value: string) => value.slice(5)}
                      interval={3}
                      fontSize={11}
                    />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Claims"
                      fill="#0d9488"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-3">
              <DistributionChart
                title="Claim statuses"
                data={operations.status_distribution.map((item) => ({
                  name: item.status,
                  count: item.count,
                }))}
              />

              <DistributionChart
                title="Claim types"
                data={operations.claim_type_distribution.map((item) => ({
                  name: item.claim_type,
                  count: item.count,
                }))}
              />

              <DistributionChart
                title="User roles"
                data={operations.user_distribution.map((item) => ({
                  name: item.role,
                  count: item.count,
                }))}
              />
            </div>
          </>
        )}

        {ai && (
          <>

            <section className="rounded-2xl border bg-white p-6">

              <h2 className="flex items-center gap-2 text-xl font-bold">
                <BrainCircuit className="text-teal-600" />
                AI Intelligence
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

                {[
                  ["Analyzed claims", ai.summary.analyzed_claims],
                  ["No versioned analysis", ai.summary.unanalyzed_claims],
                  ["Successful policy analyses", ai.summary.successful_policy_analyses],
                  ["Human review required", ai.summary.manual_reviews_required],
                  ["Average screening score", ai.summary.average_risk_score ?? "Unavailable"],
                  ["Evidence documents", ai.summary.documents_in_latest_assessments],
                ].map(([name, value]) => (
                  <div
                    key={name}
                    className="rounded-xl bg-slate-50 p-4"
                  >
                    <p className="text-sm text-slate-500">
                      {name}
                    </p>
                    <p className="mt-2 text-2xl font-bold">
                      {value}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-5 rounded-xl bg-amber-50 p-4 text-xs text-amber-800">
                {ai.disclaimer}
              </p>

            </section>

            <div className="grid gap-5 md:grid-cols-2">
              <DistributionChart
                title="Fraud risk distribution"
                data={ai.risk_distribution.map((item) => ({
                  name: item.risk_level,
                  count: item.count,
                }))}
              />

              <DistributionChart
                title="AI recommendations"
                data={ai.recommendation_distribution.map((item) => ({
                  name: item.recommendation,
                  count: item.count,
                }))}
              />
            </div>

          </>
        )}

        {operations && (
          <div className="grid gap-5 lg:grid-cols-2">
            <DistributionChart
              title="Human decisions"
              data={operations.decision_distribution.map((item) => ({
                name: item.decision,
                count: item.count,
              }))}
            />

            <section className="rounded-2xl border bg-white p-6">
              <h2 className="text-lg font-bold">
                Officer activity
              </h2>

              <div className="mt-5 divide-y">
                {operations.officer_activity.map((officer) => (
                  <div
                    key={officer.officer_id}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div>
                      <p className="font-semibold">
                        {officer.officer_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {officer.is_active ? "Active" : "Inactive"}
                      </p>
                    </div>

                    <p className="text-xl font-bold text-teal-700">
                      {officer.decisions_recorded}
                    </p>
                  </div>
                ))}
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Decisions associated with registered officer accounts.
              </p>
            </section>
          </div>
        )}

        <section className="rounded-2xl border bg-white p-6">

          <h2 className="flex items-center gap-2 text-xl font-bold">
            <Activity className="text-teal-600" />
            Infrastructure Health
          </h2>

          {health ? (
            <>
              <p className="mt-2 text-sm text-slate-500">
                Overall status: {health.status}
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                {Object.entries(health.services).map(
                  ([service, status]) => (
                    <article
                      key={service}
                      className="rounded-xl border p-4"
                    >
                      <p className="font-semibold uppercase">
                        {service}
                      </p>

                      <div className="mt-3 flex items-center gap-2">
                        <span
                          className={`h-3 w-3 rounded-full ${
                            status === "HEALTHY"
                              ? "bg-green-500"
                              : "bg-red-500"
                          }`}
                        />
                        <p className="text-sm">{status}</p>
                      </div>
                    </article>
                  )
                )}

              </div>

              <p className="mt-4 text-xs text-slate-500">
                Last checked: {new Date(health.checked_at).toLocaleString()}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                {health.note}
              </p>
            </>
          ) : (
            <p className="mt-4 text-slate-500">
              Health information unavailable.
            </p>
          )}

        </section>

        <footer className="py-4 text-center text-xs text-slate-500">
          ClaimPilot AI - Human-supervised insurance intelligence.
          Analytics refresh automatically every 15 seconds.
        </footer>

      </main>

    </div>
  );
}
