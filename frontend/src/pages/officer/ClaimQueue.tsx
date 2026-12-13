import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, ArrowRight } from "lucide-react";

import OfficerLayout from "../../components/layout/OfficerLayout";
import { getClaims } from "../../api/claims";
import type { Claim } from "../../types/claim";

import {
  formatCurrency,
  formatDate,
  formatStatus,
} from "../../utils/format";

export default function ClaimQueue() {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getClaims()
      .then(setClaims)
      .catch(() => setError("Unable to retrieve claims."))
      .finally(() => setLoading(false));
  }, []);

  const statuses = [
    ...new Set(claims.map((claim) => claim.status)),
  ];

  const results = claims.filter((claim) => {
    const term = search.trim().toLowerCase();

    const matches = [
      claim.id,
      claim.claimant_name,
      claim.policy_number,
      claim.claim_type,
      claim.description,
    ].some((item) =>
      item.toLowerCase().includes(term)
    );

    return (
      matches &&
      (status === "ALL" || claim.status === status)
    );
  });

  return (
    <OfficerLayout>
      <h1 className="text-3xl font-bold">
        Claim review queue
      </h1>

      <p className="mt-2 text-slate-500">
        Search, filter and review insurance claims.
      </p>

      <div className="mt-7 flex flex-wrap gap-4">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="absolute left-4 top-3.5 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search claim, policyholder or policy..."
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

      {loading && (
        <p className="mt-6">Loading review queue...</p>
      )}

      {error && (
        <p className="mt-6 text-red-600">{error}</p>
      )}

      {!loading && !error && (
        <section className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <p className="border-b border-slate-200 p-4 text-sm text-slate-500">
            Showing {results.length} of {claims.length} claims
          </p>

          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="p-4">Claim ID</th>
                <th className="p-4">Policyholder</th>
                <th className="p-4">Type</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Submitted</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>

            <tbody>
              {results.map((claim) => (
                <tr
                  key={claim.id}
                  className="border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="p-4">
                    <p className="font-semibold">
                      {claim.id.slice(0, 8).toUpperCase()}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {claim.policy_number}
                    </p>
                  </td>

                  <td className="p-4">{claim.claimant_name}</td>

                  <td className="p-4">{claim.claim_type}</td>

                  <td className="p-4 font-semibold">
                    {formatCurrency(claim.claim_amount)}
                  </td>

                  <td className="p-4">
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs capitalize">
                      {formatStatus(claim.status)}
                    </span>
                  </td>

                  <td className="p-4 text-slate-500">
                    {formatDate(claim.created_at)}
                  </td>

                  <td className="p-4">
                    <Link
                      to={`/officer/claims/${claim.id}`}
                      className="flex items-center gap-2 font-semibold text-teal-600"
                    >
                      Review <ArrowRight size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {results.length === 0 && (
            <p className="p-8 text-center text-slate-500">
              No matching claims found.
            </p>
          )}
        </section>
      )}
    </OfficerLayout>
  );
}
