"use client";

import { ADMIN } from "@/lib/demo";
import { StatTile, WidgetCard } from "@/components/widgets";

export function DemoAdmin() {
  const a = ADMIN;
  const maxRole = Math.max(...a.roleBreakdown.map((r) => r.count));

  return (
    <div className="dash">
      <div className="dash-head">
        <span className="eyebrow">Administration</span>
        <h1>System overview</h1>
        <p className="muted">
          Accounts, data and activity. Opening a record is allowed here too — and every open is
          recorded.
        </p>
      </div>

      <div className="w-tiles">
        <StatTile label="Accounts" value={`${a.kpis.users}`} tone="accent" />
        <StatTile label="Patients" value={`${a.kpis.patients}`} />
        <StatTile
          label="Models live"
          value={`${a.kpis.conditionsEnabled}/${a.kpis.conditionsTotal}`}
          sub="passed the release gate"
          tone="good"
        />
        <StatTile label="Audit events today" value={`${a.kpis.eventsToday}`} />
      </div>

      <div className="w-grid">
        <WidgetCard title="Accounts by role">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {a.roleBreakdown.map((r) => (
              <div className="bar" key={r.role} style={{ gridTemplateColumns: "110px 1fr 36px" }}>
                <span>{r.role}</span>
                <span className="t">
                  <span className="f" style={{ width: `${(r.count / maxRole) * 100}%` }} />
                </span>
                <span className="n">{r.count}</span>
              </div>
            ))}
          </div>
        </WidgetCard>

        <WidgetCard
          title="Recent activity"
          hint="Append-only audit log"
          action={<span className="pill acc">{a.dataSource}</span>}
        >
          <div className="w-list">
            {a.recentAudit.map((e, i) => (
              <div className="it" key={i}>
                <div>
                  <strong>{e.action}</strong>
                  <div className="sub">{e.actor}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className={`pill ${e.outcome === "denied" ? "bad" : "ok"}`}>{e.outcome}</span>
                  <div className="sub mono">{e.time}</div>
                </div>
              </div>
            ))}
          </div>
        </WidgetCard>
      </div>
    </div>
  );
}
