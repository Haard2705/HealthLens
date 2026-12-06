"use client";

import NextLink from "next/link";
import type { DoctorDashboard } from "@/lib/demo";
import { BandPill, StatTile, WidgetCard } from "@/components/widgets";

const show = (n: number | null) => (n === null ? "—" : `${n}`);

export function DoctorDashboardView({ data: d }: { data: DoctorDashboard }) {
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
        <StatTile
          label="Higher than typical"
          value={show(d.kpis.higherRisk)}
          sub={d.kpis.higherRisk === null ? "estimates not available yet" : "need a closer look"}
          tone={d.kpis.higherRisk ? "warn" : "neutral"}
        />
        <StatTile label="Reviews due" value={show(d.kpis.reviewsDue)} />
                <StatTile label="Seen this week" value={show(d.kpis.seenThisWeek)} tone={d.kpis.seenThisWeek === null ? "neutral" : "good"} />
      </div>

      <WidgetCard title="Patient roster" hint="Select a patient to open their record" span={2}>
        {d.roster.length === 0 ? (
          <p className="muted">No patients are assigned to you yet.</p>
        ) : (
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
                      <NextLink href={`/doctor/${row.id}`}>
                        <strong>{row.name}</strong>
                      </NextLink>
                      <div className="small muted mono">{row.id}</div>
                    </td>
                    <td className="mono">
                      {row.age} / {row.sex}
                    </td>
                    <td>
                      {row.topRisk && row.band ? (
                        <>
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
                        </>
                      ) : (
                        <span className="small muted">Not available</span>
                      )}
                    </td>
                    <td className="r num">{row.conditions}</td>
                    <td className="r small muted">{row.lastSeen ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </WidgetCard>
    </div>
  );
}