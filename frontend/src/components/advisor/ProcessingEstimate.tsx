import { Clock, CalendarDays, Database } from "lucide-react";
import type { ProcessingEstimate as Estimate } from "../../types/advisor";

export default function ProcessingEstimate({
  data,
}: {
  data: Estimate;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-3 text-xl font-bold">
        <Clock className="text-teal-600" />
        Processing-time estimate
      </h2>

      {data.status === "ESTIMATED" &&
      data.estimated_days !== null ? (
        <>
          <div className="mt-6 rounded-xl bg-slate-950 p-6 text-white">
            <p className="text-sm text-slate-400">
              Estimated total processing duration
            </p>

            <p className="mt-3 text-5xl font-bold text-teal-400">
              {data.estimated_days}
              <span className="ml-2 text-xl text-slate-300">days</span>
            </p>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <CalendarDays className="mb-3 text-teal-600" size={22} />

              <p className="text-sm text-slate-500">
                Typical historical range
              </p>

              <p className="mt-1 text-lg font-bold">
                {data.typical_range?.minimum_days} -{" "}
                {data.typical_range?.maximum_days} days
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <Database className="mb-3 text-teal-600" size={22} />
              <p className="text-sm text-slate-500">Matching records</p>
              <p className="mt-1 text-lg font-bold">{data.sample_size}</p>
            </div>
          </div>
        </>
      ) : (
        <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          Insufficient historical information for a processing estimate.
        </p>
      )}

      {data.data_source === "SYNTHETIC_DEMO" && (
        <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          Demonstration estimate based on synthetic historical data.
          This is not a real insurer settlement prediction or guarantee.
        </p>
      )}

      {data.disclaimer && (
        <p className="mt-3 text-xs text-slate-500">{data.disclaimer}</p>
      )}
    </section>
  );
}
