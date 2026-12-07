"use client";

import type { PatientDashboard } from "@/lib/demo";
import { RiskMeter, Sparkline, StatTile, WidgetCard } from "@/components/widgets";
import { AddReading } from "@/components/patient/AddReading";
import { EhrPanel } from "@/components/patient/EhrPanel";

/** "trending down/up/steady" from the BMI trend, instead of a fixed label. */
function bmiTrend(p: PatientDashboard): { sub: string; tone: "good" | "warn" | "neutral" } {
  const points = p.trends.find((t) => t.key === "bmi")?.points ?? [];
  if (points.length < 2) return { sub: "no trend yet", tone: "neutral" };
  const change = points[points.length - 1].value - points[0].value;
  if (change < -0.2) return { sub: "trending down", tone: "good" };
  if (change > 0.2) return { sub: "trending up", tone: "warn" };
  return { sub: "steady", tone: "neutral" };
}

export function PatientDashboardView({
  data: p,
  onChanged,
}: {
  data: PatientDashboard;
  /** Present on the live dashboard only: enables logging readings and uploading records. */
  onChanged?: () => void;
}) {
  const higher = p.risks.filter((r) => r.band === "higher" && r.personalShown).length;
  const bmi = bmiTrend(p);
  const hasRisks = p.risks.length > 0;
  const hasPeopleLikeYou = p.peopleLikeYou.n > 0;

  return (
    <div className="dash">
      <div className="dash-head">
        <span className="eyebrow">Your health</span>
        <h1>Hello, {p.firstName}.</h1>
        <p className="muted">
          {hasRisks
            ? `A plain-language read on ${p.risks.length} conditions, from your record and the national survey.`
            : "Your record and recent readings, in plain language."}{" "}
          Not a diagnosis — a picture to talk through with your doctor.
        </p>
      </div>

      <div className="w-tiles">
        <StatTile label="Age" value={`${p.age}`} sub={p.sex} />
        <StatTile label="BMI" value={p.bmi.toFixed(1)} sub={bmi.sub} tone={bmi.tone} />
        <StatTile label="General health" value={p.generalHealth} />
        <StatTile
          label="Conditions to watch"
          value={hasRisks ? `${higher}` : "—"}
          sub={hasRisks ? "higher than typical" : "estimates not available yet"}
          tone={!hasRisks ? "neutral" : higher > 0 ? "warn" : "good"}
        />
      </div>

      <div className="w-grid">
        <WidgetCard
          title="Your risk picture"
          hint="Estimate vs. a typical person your age and BMI"
          span={2}
        >
          {hasRisks ? (
            p.risks.map((r) => <RiskMeter key={r.condition} item={r} />)
          ) : (
            <p className="muted">
              Risk estimates aren&apos;t available right now. They appear once the prediction
              models are loaded on the server.
            </p>
          )}
        </WidgetCard>

        <WidgetCard title="Your trends" hint="Recent readings">
          {p.trends.map((t) => (
            <Sparkline key={t.key} series={t} />
          ))}
        </WidgetCard>

        {hasPeopleLikeYou ? (
          <WidgetCard
            title="People like you"
            hint={`Age ${p.peopleLikeYou.ageBand}, BMI ${p.peopleLikeYou.bmiBand}`}
          >
            <div className="w-tile tone-accent" style={{ background: "transparent", padding: 0 }}>
              <span className="num" style={{ fontSize: 44, color: "var(--accent)", lineHeight: 1 }}>
                {Math.round(p.peopleLikeYou.rate * 100)}%
              </span>
              <span className="muted" style={{ marginTop: 6 }}>
                of the {p.peopleLikeYou.n.toLocaleString()} survey respondents in your band have
                high blood pressure.
              </span>
            </div>
          </WidgetCard>
        ) : null}

        <WidgetCard title="Medications" hint={`${p.medications.length} active`}>
          {p.medications.length === 0 ? (
            <p className="muted">No medications on record.</p>
          ) : (
            <div className="w-list">
              {p.medications.map((m) => (
                <div className="it" key={m.name}>
                  <div>
                    <strong>{m.name}</strong>
                    <div className="sub">{m.forCondition}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="num">{m.dose}</div>
                    <div className="sub">{m.frequency}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </WidgetCard>

        {onChanged ? <AddReading onAdded={onChanged} /> : null}
        {onChanged ? <EhrPanel /> : null}
      </div>

      <div className="alert">
        <strong>Please note.</strong> These are estimates from survey data, not a diagnosis. A
        sensitive condition is kept to population patterns and never shown as a personal number.
      </div>
    </div>
  );
}