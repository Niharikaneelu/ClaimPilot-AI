import { useState } from "react";
import type { FormEvent } from "react";

import {
  Calculator,
  Bus,
  Car,
  KeyRound,
} from "lucide-react";

import { calculateBenefit } from "../../api/advisor";
import type { AdviceScenario, BenefitResult } from "../../types/advisor";
import { formatCurrency, formatStatus } from "../../utils/format";

const initialScenario: AdviceScenario = {
  claim_related_cost: 0,
  potential_ncb_loss: 0,
  additional_claim_delay_days: 0,
  additional_daily_waiting_cost: 0,
  transport_days: 15,
  taxi_daily_cost: 800,
  rental_daily_cost: 1200,
  public_transport_daily_cost: 150,
  use_demo_processing_estimate: false,
};

export default function BenefitSimulator({
  claimId,
}: {
  claimId: string;
}) {
  const [scenario, setScenario] =
    useState<AdviceScenario>(initialScenario);

  const [result, setResult] = useState<BenefitResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function updateField(
    field: keyof AdviceScenario,
    value: number | boolean | undefined
  ) {
    setScenario((previous) => ({
      ...previous,
      [field]: value,
    }));

    setResult(null);
  }

  async function handleCalculate(event: FormEvent) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      const payload = {
        ...scenario,
        transport_days: scenario.use_demo_processing_estimate
          ? undefined
          : scenario.transport_days,
      };

      setResult(await calculateBenefit(claimId, payload));
    } catch {
      setError("Unable to calculate the scenario.");
    } finally {
      setBusy(false);
    }
  }

  const fields = [
    {
      key: "claim_related_cost",
      label: "Additional claim expenses (INR)",
    },
    {
      key: "potential_ncb_loss",
      label: "Potential no-claim bonus loss (INR)",
    },
    {
      key: "additional_claim_delay_days",
      label: "Additional waiting days",
    },
    {
      key: "additional_daily_waiting_cost",
      label: "Additional waiting cost per day (INR)",
    },
  ] as const;

  const transportFields = [
    { key: "taxi_daily_cost", label: "Taxi cost per day" },
    { key: "rental_daily_cost", label: "Rental car cost per day" },
    {
      key: "public_transport_daily_cost",
      label: "Public transport cost per day",
    },
  ] as const;

  const benefit = result?.claim_benefit;

  const maximumCost = Math.max(
    1,
    ...(result?.transport_comparison.options || []).map(
      (item) => item.total_cost
    )
  );

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-teal-500";

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="flex items-center gap-3 text-xl font-bold">
        <Calculator className="text-teal-600" />
        Claim benefit simulator
      </h2>

      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        Compare the estimated financial impact of pursuing your claim
        versus paying for repairs yourself.
      </p>

      <form onSubmit={handleCalculate} className="mt-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          {fields.map((field) => (
            <label key={field.key} className="block">
              <span className="mb-2 block text-sm font-medium">
                {field.label}
              </span>

              <input
                type="number"
                min="0"
                step={field.key === "additional_claim_delay_days" ? "1" : "0.01"}
                required
                value={scenario[field.key]}
                onChange={(event) =>
                  updateField(field.key, Number(event.target.value))
                }
                className={inputClass}
              />
            </label>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Include only additional costs caused by the claim.
          Do not count the same transportation expense twice.
        </p>

        <div className="border-t border-slate-200 pt-6">
          <h3 className="text-lg font-bold">
            Temporary transportation planner
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Enter your expected daily costs. The initial values are
            illustrative assumptions, not live prices.
          </p>

          <label className="mt-4 flex items-start gap-3 rounded-xl bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={scenario.use_demo_processing_estimate}
              onChange={(event) =>
                updateField(
                  "use_demo_processing_estimate",
                  event.target.checked
                )
              }
              className="mt-1 accent-teal-600"
            />

            <span className="text-sm">
              Use the synthetic claim processing estimate as an
              illustrative transportation duration.
            </span>
          </label>

          {!scenario.use_demo_processing_estimate && (
            <label className="mt-4 block">
              <span className="mb-2 block text-sm font-medium">
                Transportation duration (days)
              </span>

              <input
                className={inputClass}
                type="number"
                min="0"
                max="3650"
                required
                value={scenario.transport_days ?? ""}
                onChange={(event) =>
                  updateField("transport_days", Number(event.target.value))
                }
              />
            </label>
          )}

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {transportFields.map((field) => (
              <label key={field.key}>
                <span className="mb-2 block text-sm font-medium">
                  {field.label} (INR)
                </span>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  className={inputClass}
                  value={scenario[field.key]}
                  onChange={(event) =>
                    updateField(field.key, Number(event.target.value))
                  }
                />
              </label>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 font-semibold text-white disabled:opacity-50"
        >
          <Calculator size={19} />
          {busy ? "Calculating..." : "Calculate my scenario"}
        </button>
      </form>

      {benefit && (
        <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
          {benefit.status === "CALCULATED" &&
          benefit.net_claim_benefit !== undefined ? (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <article className="rounded-xl bg-slate-100 p-5">
                  <p className="text-sm text-slate-500">
                    Self-funded repair
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {formatCurrency(benefit.self_funded_cost ?? 0)}
                  </p>
                </article>

                <article className="rounded-xl bg-teal-50 p-5">
                  <p className="text-sm text-teal-700">
                    Estimated claim-route cost
                  </p>

                  <p className="mt-2 text-2xl font-bold text-teal-800">
                    {formatCurrency(benefit.claim_route_cost ?? 0)}
                  </p>
                </article>
              </div>

              <div
                className={`rounded-2xl p-6 text-white ${
                  benefit.net_claim_benefit > 0
                    ? "bg-teal-800"
                    : "bg-amber-800"
                }`}
              >
                <p className="text-sm opacity-80">
                  Estimated net claim benefit
                </p>

                <h3 className="mt-2 text-4xl font-bold">
                  {formatCurrency(benefit.net_claim_benefit)}
                </h3>

                <p className="mt-4 leading-relaxed">
                  {benefit.recommendation}
                </p>
              </div>

              <p className="text-xs text-slate-500">
                {benefit.disclaimer}
              </p>
            </>
          ) : (
            <p className="rounded-xl bg-amber-50 p-4 text-amber-800">
              {benefit.message || formatStatus(benefit.status)}
            </p>
          )}

          <h3 className="text-lg font-bold">
            Transportation cost comparison
          </h3>

          {result?.transport_comparison.options.length === 0 && (
            <p className="text-sm text-slate-500">
              Provide a transportation duration to compare costs.
            </p>
          )}

          {result?.transport_comparison.options.map((item) => {
            const Icon =
              item.option === "TAXI"
                ? Car
                : item.option === "RENTAL_VEHICLE"
                  ? KeyRound
                  : Bus;

            return (
              <div key={item.option}>
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-semibold capitalize">
                    <Icon size={20} className="text-teal-600" />
                    {formatStatus(item.option)}
                  </p>

                  <p className="font-bold">
                    {formatCurrency(item.total_cost)}
                  </p>
                </div>

                <div className="mt-2 h-4 overflow-hidden rounded-lg bg-slate-100">
                  <div
                    className="h-full rounded-lg bg-teal-500"
                    style={{
                      width: `${item.total_cost / maximumCost * 100}%`,
                    }}
                  />
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  {formatCurrency(item.daily_cost)}/day for{" "}
                  {item.days} days
                </p>
              </div>
            );
          })}

          {result?.transport_duration_source ===
            "SYNTHETIC_PROCESSING_SCENARIO" && (
            <p className="text-xs text-amber-700">
              Transportation duration uses the synthetic demonstration
              processing estimate, not a guaranteed repair timeline.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
