"use client";

import type { PatientDashboard } from "@/lib/demo";
import { RiskMeter, Sparkline, StatTile, WidgetCard } from "@/components/widgets";

export function PatientDashboardView({ data: p }: { data: PatientDashboard }) {
  const higher = p.risks.filter((r) => r.band === "higher" && r.personalShown).length;

  return (
    <div className="dash">
      <div className="dash-head">
        <span className="eyebrow">Your health</span>
        <h1>Hello, {p.firstName}.</h1>
        <p className="muted">
          A plain-language read on {p.risks.length} conditions, from your record and the national
          survey. Not a diagnosis — a picture to talk through with your doctor.
        </p>
      </div>

      <div className="w-tiles">
        <StatTile label="Age" value={`${p.age}`} sub={p.sex} />
        <StatTile label="BMI" value={p.bmi.toFixed(1)} sub="trending down" tone="good" />
        <StatTile label="General health" value={p.generalHealth} />
        <StatTile
          label="Conditions to watch"
          value={`${higher}`}
          sub="higher than typical"
          tone={higher > 0 ? "warn" : "good"}
        />
      </div>

      <div className="w-grid">
        <WidgetCard
          title="Your risk picture"
          hint="Estimate vs. a typical person your age and BMI"
          span={2}
        >
          {p.risks.map((r) => (
            <RiskMeter key={r.condition} item={r} />
          ))}
        </WidgetCard>

        <WidgetCard title="Your trends" hint="Last six months">
          {p.trends.map((t) => (
            <Sparkline key={t.key} series={t} />
          ))}
        </WidgetCard>

        <WidgetCard title="People like you" hint={`Age ${p.peopleLikeYou.ageBand}, BMI ${p.peopleLikeYou.bmiBand}`}>
          <div className="w-tile tone-accent" style={{ background: "transparent", padding: 0 }}>
            <span className="num" style={{ fontSize: 44, color: "var(--accent)", lineHeight: 1 }}>
              {Math.round(p.peopleLikeYou.rate * 100)}%
            </span>
            <span className="muted" style={{ marginTop: 6 }}>
              of the {p.peopleLikeYou.n.toLocaleString()} survey respondents in your band have high
              blood pressure.
            </span>
          </div>
        </WidgetCard>

        <WidgetCard title="Medications" hint={`${p.medications.length} active`}>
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
        </WidgetCard>
      </div>

      <div className="alert">
        <strong>Please note.</strong> These are estimates from survey data, not a diagnosis. A
        sensitive condition is kept to population patterns and never shown as a personal number.
      </div>
    </div>
  );
}
