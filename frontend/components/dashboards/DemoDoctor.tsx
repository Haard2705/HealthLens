"use client";

import { DOCTOR } from "@/lib/demo";
import { BandPill, StatTile, WidgetCard } from "@/components/widgets";

export function DemoDoctor() {
  const d = DOCTOR;

  return (
    <div className="dash">
      <div className="dash-head">
        <span className="eyebrow">My patients</span>
        <h1>{d.firstName}&apos;s panel</h1>
        <p className="muted">
          Only the patients assigned to you. Every record you open is written to the audit log.
        </p>
      </div>

      <div className="w-tiles">
        <StatTile label="Assigned patients" value={`${d.kpis.assigned}`} tone="accent" />
        <StatTile label="Higher than typical" value={`${d.kpis.higherRisk}`} sub="need a closer look" tone="warn" />
        <StatTile label="Reviews due" value={`${d.kpis.reviewsDue}`} />
        <StatTile label="Seen this week" value={`${d.kpis.seenThisWeek}`} tone="good" />
      </div>

      <WidgetCard title="Patient roster" hint="Sorted by highest estimated risk" span={2}>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Age / sex</th>
                <th>Top estimated risk</th>
                <th className="r">Conditions</th>
                <th className="r">Last seen</th>
              </tr>
            </thead>
            <tbody>
              {d.roster.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.name}</strong>
                    <div className="small muted mono">{row.id}</div>
                  </td>
                  <td className="mono">
                    {row.age} / {row.sex}
                  </td>
                  <td>
                    <div className="row between" style={{ gap: 8, marginBottom: 5 }}>
                      <span className="small">{row.topRisk}</span>
                      <BandPill band={row.band} />
                    </div>
                    <div className="meter" aria-hidden="true">
                      <div
                        className="f"
                        style={{
                          width: `${Math.round(row.topRiskValue * 100)}%`,
                          background:
                            row.band === "higher"
                              ? "var(--up)"
                              : row.band === "lower"
                                ? "var(--ok)"
                                : "var(--accent)",
                        }}
                      />
                    </div>
                  </td>
                  <td className="r num">{row.conditions}</td>
                  <td className="r small muted">{row.lastSeen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WidgetCard>
    </div>
  );
}
