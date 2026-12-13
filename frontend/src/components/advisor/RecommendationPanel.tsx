import {
  Sparkles,
  Wallet,
  CheckCircle2,
  Info,
  BookOpen,
} from "lucide-react";

import type {
  PolicyholderRecommendation,
} from "../../types/advisor";

import { formatCurrency, formatStatus } from "../../utils/format";
import EvidenceChecklist from "./EvidenceChecklist";

export default function RecommendationPanel({
  recommendation,
}: {
  recommendation: PolicyholderRecommendation;
}) {
  const stats = [
    {
      label: "Estimated repair cost",
      value: recommendation.estimated_repair_cost,
    },
    {
      label: "Potential reimbursement",
      value: recommendation.potential_reimbursement,
    },
    {
      label: "Estimated out-of-pocket cost",
      value: recommendation.estimated_out_of_pocket,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-teal-200 bg-white p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-teal-100 p-3">
            <Sparkles className="text-teal-700" />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              Your AI claim advisor
            </h2>
            <p className="text-sm text-slate-500">
              Personalized guidance based on your available evidence.
            </p>
          </div>
        </div>

        <span className="mt-5 inline-block rounded-full bg-teal-50 px-4 py-2 text-sm font-semibold capitalize text-teal-700">
          {formatStatus(recommendation.category)}
        </span>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {stats.map((item) => (
            <article
              key={item.label}
              className="rounded-xl bg-slate-50 p-4"
            >
              <Wallet size={20} className="mb-3 text-teal-600" />
              <p className="text-xs text-slate-500">{item.label}</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">
                {item.value == null
                  ? "Unavailable"
                  : formatCurrency(item.value)}
              </h3>
            </article>
          ))}
        </div>

        <h3 className="mb-3 mt-7 font-bold">
          Recommended next actions
        </h3>

        <ul className="space-y-3">
          {recommendation.recommended_actions.map((action, index) => (
            <li key={index} className="flex items-start gap-3 text-sm">
              <CheckCircle2
                size={19}
                className="mt-0.5 shrink-0 text-teal-600"
              />
              <span>{action}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 rounded-xl bg-blue-50 p-4">
          <h3 className="flex items-center gap-2 font-semibold text-blue-800">
            <Info size={18} />
            Important considerations
          </h3>

          <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-blue-900">
            {recommendation.considerations.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>
        </div>

        <p className="mt-5 text-xs text-slate-500">
          {recommendation.disclaimer}
        </p>
      </section>

      {recommendation.document_checklist && (
        <EvidenceChecklist data={recommendation.document_checklist} />
      )}

      {Boolean(recommendation.policy_guidance?.length) && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold">
            <BookOpen className="text-teal-600" />
            Policy-based guidance
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            AI interpretations grounded in retrieved policy excerpts.
          </p>

          <div className="mt-5 space-y-3">
            {recommendation.policy_guidance?.map((finding, index) => (
              <article
                key={index}
                className="rounded-xl border border-slate-200 p-4"
              >
                <h3 className="font-semibold">{finding.category}</h3>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {finding.explanation}
                </p>

                <p className="mt-3 text-xs font-medium text-teal-600">
                  Policy source chunks:{" "}
                  {finding.source_chunk_indices.join(", ")}
                </p>
              </article>
            ))}
          </div>

          <p className="mt-4 text-xs text-slate-500">
            Verify interpretations against your policy document and insurer.
          </p>
        </section>
      )}
    </div>
  );
}
