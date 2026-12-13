import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Plus, ArrowRight } from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { getClaims } from "../../api/claims";
import type { Claim } from "../../types/claim";
import { formatCurrency, formatStatus, formatDate } from "../../utils/format";

export default function Claims() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getClaims()
      .then(setClaims)
      .catch(() => setError("Unable to load your claims."))
      .finally(() => setLoading(false));
  }, []);

  const statuses = [...new Set(claims.map((claim) => claim.status))];

  const filtered = claims.filter((claim) => {
    const term = search.toLowerCase();

    const matchesSearch = [
      claim.id,
      claim.policy_number,
      claim.claim_type,
      claim.description,
    ].some((value) => value.toLowerCase().includes(term));

    return matchesSearch && (
      status === "ALL" || claim.status === status
    );
  });

  return (
    <DashboardLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My claims</h1>
          <p className="mt-2 text-slate-500">
            Track and manage your submitted claims.
          </p>
        </div>

        <Link
          to="/customer/new-claim"
          className="flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-3 font-semibold text-white"
        >
          <Plus size={19} />
          New claim
        </Link>
      </div>

      <div className="mt-7 flex flex-wrap gap-4">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search claims..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4"
          />
        </div>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 capitalize"
        >
          <option value="ALL">All statuses</option>
          {statuses.map((item) => (
            <option key={item} value={item}>
              {formatStatus(item)}
            </option>
          ))}
        </select>
      </div>

      {loading && <p className="mt-6">Loading claims...</p>}
      {error && <p role="alert" className="mt-6 text-red-600">{error}</p>}

      {!loading && !error && (
        <section className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4">Claim ID</th>
                <th className="p-4">Policy</th>
                <th className="p-4">Type</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((claim) => (
                <tr key={claim.id} className="border-t border-slate-100">
                  <td className="p-4 font-semibold">
                    {claim.id.slice(0, 8).toUpperCase()}
                  </td>
                  <td className="p-4">{claim.policy_number}</td>
                  <td className="p-4">{claim.claim_type}</td>
                  <td className="p-4 font-medium">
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
                      to={`/customer/claims/${claim.id}`}
                      className="flex items-center gap-2 font-medium text-teal-600"
                    >
                      Details <ArrowRight size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <p className="p-8 text-center text-slate-500">
              No matching claims found.
            </p>
          )}
        </section>
      )}
    </DashboardLayout>
  );
}
