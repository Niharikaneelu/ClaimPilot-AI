import {
  CheckCircle2,
  AlertCircle,
  FileQuestion,
  FileText,
} from "lucide-react";

import type {
  EvidenceChecklist as ChecklistData,
} from "../../types/advisor";

export default function EvidenceChecklist({
  data,
}: {
  data: ChecklistData;
}) {
  const percentage = data.document_availability_percentage;

  if (data.status === "REQUIREMENTS_UNAVAILABLE") {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-bold">Required documents</h2>
        <p className="mt-3 text-amber-700">
          Document requirements are currently unavailable.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Required documents</h2>

        <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-700">
          {data.received_count}/{data.required_count} received
        </span>
      </div>

      {percentage !== null && (
        <>
          <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-500 transition-all"
              style={{ width: `${percentage}%` }}
            />
          </div>

          <p className="mt-2 text-sm text-slate-500">
            {percentage}% document availability
          </p>
        </>
      )}

      <div className="mt-5 space-y-3">
        {data.checklist.map((item) => {
          const received = item.status === "RECEIVED_UNVERIFIED";
          const missing = item.status === "MISSING";

          const Icon = received
            ? CheckCircle2
            : missing
              ? AlertCircle
              : FileQuestion;

          return (
            <article
              key={item.requirement}
              className={`rounded-xl border p-4 ${
                received
                  ? "border-teal-200 bg-teal-50"
                  : missing
                    ? "border-amber-200 bg-amber-50"
                    : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  size={21}
                  className={
                    received ? "text-teal-600" : "text-amber-600"
                  }
                />

                <div className="flex-1">
                  <p className="font-semibold">
                    {item.requirement}
                  </p>

                  <p className="text-xs text-slate-600">
                    {received
                      ? "Received - awaiting verification"
                      : missing
                        ? "Required document is missing"
                        : "Manual classification required"}
                  </p>
                </div>
              </div>

              {item.matched_documents.map((document) => (
                <div
                  key={document.document_id}
                  className="mt-3 flex items-center gap-2 text-sm text-slate-600"
                >
                  <FileText size={16} />
                  {document.filename}
                </div>
              ))}
            </article>
          );
        })}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-slate-500">
        AI-extracted documents must still be authenticated by an
        authorized insurance officer.
      </p>
    </section>
  );
}
