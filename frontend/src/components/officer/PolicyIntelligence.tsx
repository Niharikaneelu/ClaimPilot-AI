import { BookOpen, FileText, AlertCircle } from "lucide-react";

import type { PolicyIntelligence as PolicyIntelligenceData } from "../../types/officer";

interface Props {
  data?: PolicyIntelligenceData;
}

export default function PolicyIntelligence({ data }: Props) {
  if (!data) return null;

  const findings = data.findings ?? [];
  const sources = data.sources ?? [];
  const questions = data.unresolved_questions ?? [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">

      <div className="flex items-center justify-between gap-3">

        <h2 className="flex items-center gap-2 text-xl font-bold">
          <BookOpen className="text-teal-600" />
          Policy Intelligence
        </h2>

        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">
          {data.status.replace(/_/g, " ")}
        </span>

      </div>

      <p className="mt-2 text-sm text-slate-500">
        Retrieval-augmented analysis of the applicable insurance policy.
      </p>

      {data.status !== "ANALYZED" ? (

        <p className="mt-5 rounded-xl bg-amber-50 p-4 text-amber-800">
          Automated policy analysis is unavailable.
          Manual policy review is required.
        </p>

      ) : (

        <>
          {data.summary && (
            <div className="mt-5 rounded-xl bg-teal-50 p-4 text-sm text-teal-900">
              {data.summary}
            </div>
          )}

          <h3 className="mb-3 mt-6 font-bold">
            Policy findings
          </h3>

          <div className="space-y-4">

            {findings.map((finding, index) => (

              <article
                key={index}
                className="rounded-xl border border-slate-200 p-4"
              >

                <h4 className="font-semibold text-slate-900">
                  {finding.category}
                </h4>

                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {finding.explanation}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">

                  {finding.source_chunk_indices.map((chunkIndex) => (

                    <a
                      key={chunkIndex}
                      href={`#policy-source-${chunkIndex}`}
                      className="rounded-lg bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-100"
                    >
                      Source {chunkIndex + 1}
                    </a>

                  ))}

                </div>

              </article>

            ))}

          </div>

          <h3 className="mb-3 mt-6 font-bold">
            Retrieved policy sources
          </h3>

          <div className="space-y-3">

            {sources.map((source) => (

              <details
                id={`policy-source-${source.chunk_index}`}
                key={source.chunk_index}
                className="scroll-mt-6 rounded-xl border border-slate-200 p-4"
              >

                <summary className="cursor-pointer font-medium text-slate-800">

                  <FileText
                    size={16}
                    className="mr-2 inline text-teal-600"
                  />

                  Source {source.chunk_index + 1}
                  {" - "}
                  {source.source}

                </summary>

                <p className="mt-3 text-xs text-slate-500">
                  Retrieval similarity: {source.similarity.toFixed(4)}
                </p>

                <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm leading-relaxed text-slate-700">
                  {source.text}
                </pre>

              </details>

            ))}

          </div>

          {questions.length > 0 && (

            <div className="mt-6 rounded-xl bg-amber-50 p-4">

              <h3 className="flex items-center gap-2 font-semibold text-amber-900">

                <AlertCircle size={20} />

                Unresolved policy questions

              </h3>

              <ul className="mt-3 list-inside list-disc space-y-2 text-sm text-amber-800">

                {questions.map((question, index) => (
                  <li key={index}>{question}</li>
                ))}

              </ul>

            </div>

          )}

        </>

      )}

      <p className="mt-6 text-xs text-slate-500">
        AI-generated interpretations and retrieval similarity scores
        do not establish policy eligibility. An authorized officer
        must verify the original policy conditions.
      </p>

    </section>
  );
}
