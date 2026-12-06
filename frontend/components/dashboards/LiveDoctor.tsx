"use client";

import { useCallback } from "react";
import { useSession } from "@/components/SessionProvider";
import { ErrorNote, Loading, SignInRequired, WrongRole } from "@/components/States";
import { apiGet } from "@/lib/api";
import type { DoctorDashboard } from "@/lib/demo";
import { useResource } from "@/lib/useResource";
import type { Items, PatientSummary } from "@/lib/types";
import { DoctorDashboardView } from "./DoctorDashboardView";

/** Backend patient list -> dashboard shape. Risk and visit data are not in the API yet. */
function toDoctorDashboard(name: string, patients: PatientSummary[]): DoctorDashboard {
  return {
    firstName: name,
    kpis: { assigned: patients.length, higherRisk: null, reviewsDue: null, seenThisWeek: null },
    roster: patients.map((p) => ({
      id: p.id,
      name: p.name,
      age: p.age,
      sex: p.sex,
      topRisk: null,
      topRiskValue: 0,
      band: null,
      conditions: p.conditions.length,
      lastSeen: null,
    })),
  };
}

export function LiveDoctor() {
  const { user, loading: sessionLoading } = useSession();
  const isDoctor = user?.role === "doctor";
  const name = user?.display_name ?? "Your";

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!isDoctor) throw new Error("not a doctor");
      const list = await apiGet<Items<PatientSummary>>("/doctor/patients", undefined, signal);
      return toDoctorDashboard(name, list.items);
    },
    [isDoctor, name],
  );
  const dash = useResource(load);

  if (sessionLoading) return <Loading what="your account" />;
  if (!user) return <SignInRequired what="your patient list" />;
  if (!isDoctor) return <WrongRole expected="doctor" />;
  if (dash.loading) return <Loading what="your patients" />;
  if (dash.error || !dash.data) {
    return <ErrorNote message={dash.error ?? "No patient list came back."} onRetry={dash.reload} />;
  }
  return <DoctorDashboardView data={dash.data} />;
}