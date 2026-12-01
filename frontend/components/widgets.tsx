"use client";

/**
 * Small, reusable dashboard widgets shared by all four role views. They are purely
 * presentational — data in, markup out — so the same pieces work for the demo
 * fixtures now and for live API data later. Colour comes from the Direction C
 * tokens; status (risk band) always ships with a text label, never colour alone.
 */

import type { RiskBand, RiskItem, TrendSeries } from "@/lib/demo";

export interface WidgetCardProps {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  span?: 1 | 2;
}

export function WidgetCard({ title, hint, action, children, span = 1 }: WidgetCardProps) {
  return (
    <section className={`w-card${span === 2 ? " w-span2" : ""}`}>
      <div className="w-head">
        <div>
          <h3>{title}</h3>
          {hint ? <span className="small muted">{hint}</span> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export type Tone = "neutral" | "good" | "warn" | "bad" | "accent";

export interface StatTileProps {
  label: string;
  value: string;
  sub?: string;
  tone?: Tone;
}

export function StatTile({ label, value, sub, tone = "neutral" }: StatTileProps) {
  return (
    <div className={`w-tile tone-${tone}`}>
      <span className="w-tile-v num">{value}</span>
      <span className="w-tile-l">{label}</span>
      {sub ? <span className="w-tile-s small muted">{sub}</span> : null}
    </div>
  );
}

const BAND_LABEL: Record<RiskBand, string> = {
  lower: "Lower than typical",
  typical: "About typical",
  higher: "Higher than typical",
};

export function BandPill({ band }: { band: RiskBand }) {
  const cls = band === "higher" ? "bad" : band === "lower" ? "ok" : "acc";
  return <span className={`pill ${cls}`}>{BAND_LABEL[band]}</span>;
}

const SIGNAL_LABEL: Record<RiskItem["signal"], string> = {
  strong: "Strong model",
  moderate: "Moderate model",
  weak: "Weak model",
};

export function RiskMeter({ item }: { item: RiskItem }) {
  const pct = Math.round(item.risk * 100);
  const typicalPct = Math.round(item.typical * 100);

  return (
    <div className="w-risk">
      <div className="row between" style={{ gap: 8 }}>
        <strong>{item.plainName}</strong>
        <BandPill band={item.band} />
      </div>
      {item.personalShown ? (
        <>
          <div className="meter" aria-hidden="true">
            <div
              className="f"
              style={{
                width: `${pct}%`,
                background:
                  item.band === "higher"
                    ? "var(--up)"
                    : item.band === "lower"
                      ? "var(--ok)"
                      : "var(--accent)",
              }}
            />
            <div className="tick" style={{ left: `${typicalPct}%` }} title={`Typical ${typicalPct}%`} />
          </div>
          <div className="row between small muted">
            <span>
              <span className="num" style={{ color: "var(--ink)", fontSize: 15 }}>
                {pct}%
              </span>{" "}
              estimated{item.already ? " · already recorded" : ""}
            </span>
            <span>typical {typicalPct}% · {SIGNAL_LABEL[item.signal]}</span>
          </div>
        </>
      ) : (
        <div className="small muted">
          A personal number is withheld for this sensitive condition. In the survey it affects
          about <span className="num" style={{ color: "var(--ink)" }}>{typicalPct}%</span> of people
          your age — shown as a population pattern only.
        </div>
      )}
    </div>
  );
}

/**
 * A single-series sparkline: 2px line, soft area fill, one dot and a direct label on
 * the latest value. One series, so no legend — the card title names it.
 */
export function Sparkline({ series }: { series: TrendSeries }) {
  const W = 260;
  const H = 72;
  const pad = 8;
  const values = series.points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = (W - pad * 2) / (series.points.length - 1);
  const x = (i: number) => pad + i * stepX;
  const y = (v: number) => pad + (1 - (v - min) / range) * (H - pad * 2);

  const line = series.points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ");
  const area = `${pad},${H - pad} ${line} ${x(series.points.length - 1)},${H - pad}`;

  const first = series.points[0].value;
  const last = series.points[series.points.length - 1].value;
  const improved = series.betterWhen === "down" ? last < first : last > first;
  const deltaTone = improved ? "var(--ok)" : "var(--up)";
  const arrow = last === first ? "→" : last < first ? "↓" : "↑";

  return (
    <div className="w-spark">
      <div className="row between" style={{ gap: 8 }}>
        <span className="small muted">{series.label}</span>
        <span className="num" style={{ color: deltaTone, fontWeight: 600 }}>
          {arrow} {last}
          {series.unit}
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-spark-svg" role="img" aria-label={`${series.label}: ${first} to ${last} ${series.unit}`}>
        <polygon points={area} fill="var(--accent-weak)" stroke="none" />
        <polyline points={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(series.points.length - 1)} cy={y(last)} r="3.5" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
      </svg>
      {series.target ? <span className="small muted">Target: {series.target}</span> : null}
    </div>
  );
}
