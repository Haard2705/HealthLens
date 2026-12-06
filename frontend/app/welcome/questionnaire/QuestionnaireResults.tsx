"use client";
 
import { useCallback } from "react";
import { ApiError, apiGet, apiSend } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import { pct } from "@/lib/format";
import { toPredictAnswers, type Answers } from "@/lib/questionnaire";
import type { Condition, Items, RiskContext } from "@/lib/types";
import { ErrorNote, Loading, RiskUnavailable } from "@/components/States";
 
/** What came back for one condition. Every non-number answer is an expected state, not a crash. */
type Outcome =
  | { kind: "estimate"; condition: Condition; result: RiskContext }
  | { kind: "analytics_only"; condition: Condition; reason: string }
  | { kind: "unavailable"; condition: Condition }
  | { kind: "problem"; condition: Condition; message: string };
 
async function estimateAll(answers: Answers, signal: AbortSignal): Promise<Outcome[]> {
  const conditions = await apiGet<Items<Condition>>("/conditions", undefined, signal);
  const body = toPredictAnswers(answers);
  return Promise.all(
    conditions.items.map(async (condition): Promise<Outcome> => {
      try {
        const result = await apiSend<RiskContext>(
          "POST",
          "/predict",
          { condition: condition.id, ...body },
          signal,
        );
        return { kind: "estimate", condition, result };
      } catch (error: unknown) {
        if (!(error instanceof ApiError)) throw error;
        // 409: the release gate keeps this condition to population analytics only.
        if (error.status === 409) {
          return { kind: "analytics_only", condition, reason: error.message };
        }
        // 503: no trained model is on disk in this build.
        if (error.status === 503) return { kind: "unavailable", condition };
        if (error.isUnauthenticated) throw error;
        return { kind: "problem", condition, message: error.message };
      }
    }),
  );
}
 
export function QuestionnaireResults({ answers }: { answers: Answers }) {
  const load = useCallback((signal: AbortSignal) => estimateAll(answers, signal), [answers]);
  const { data, loading, error, reload } = useResource(load);
 
  if (loading) return <Loading what="your risk picture" />;
  if (error || !data) {
    return <ErrorNote message={error ?? "No estimates came back."} onRetry={reload} />;
  }
 
  const estimates = data
    .filter((o): o is Extract<Outcome, { kind: "estimate" }> => o.kind === "estimate")
    .sort((a, b) => (b.result.risk ?? 0) - (a.result.risk ?? 0));
  const others = data.filter((o) => o.kind !== "estimate");
 
  if (estimates.length === 0 && data.every((o) => o.kind === "unavailable")) {
    return (
      <RiskUnavailable detail="Your answers are fine, but no trained models are in this build yet, so there is no personal estimate to show. Once the models are trained, this page fills in by itself." />
    );
  }
 
  return (
    <div className="card stack" aria-live="polite">
      <h2 style={{ fontSize: 16, margin: 0 }}>Your risk picture</h2>
 
      {estimates.length === 0 ? (
        <p className="muted small" style={{ margin: 0 }}>
          None of the conditions can show a personal estimate right now.
        </p>
      ) : (
        <ul className="stack" style={{ listStyle: "none", padding: 0, margin: 0, gap: 10 }}>
          {estimates.map(({ condition, result }) => (
            <li key={condition.id} className="row between" style={{ gap: 12 }}>
              <span>
                <strong>{condition.display_name}</strong>
                {result.explanation?.patient?.text && (
                  <span className="small muted" style={{ display: "block" }}>
                    {result.explanation.patient.text}
                  </span>
                )}
              </span>
              <span className="small" style={{ whiteSpace: "nowrap" }}>
                {result.risk !== undefined ? pct(result.risk) : "—"}
                {result.risk_band && <span className="pill"> {result.risk_band} risk</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
 
      {others.length > 0 && (
        <details>
          <summary className="small">
            {others.length} condition{others.length === 1 ? "" : "s"} without a personal estimate
          </summary>
          <ul className="small muted">
            {others.map((o) => (
              <li key={o.condition.id}>
                <strong>{o.condition.display_name}:</strong>{" "}
                {o.kind === "analytics_only"
                  ? o.reason
                  : o.kind === "unavailable"
                    ? "no trained model in this build yet."
                    : o.message}
              </li>
            ))}
          </ul>
        </details>
      )}
 
      <p className="small muted" style={{ margin: 0 }}>
        These are estimates from patterns in a national survey, not a diagnosis. They cannot see
        your full history. Talk to a health professional about any concern.
      </p>
    </div>
  );
}
 