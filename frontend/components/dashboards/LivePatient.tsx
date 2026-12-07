"use client";

import { useCallback } from "react";
import { useSession } from "@/components/SessionProvider";
import { ErrorNote, Loading, SignInRequired, WrongRole } from "@/components/States";
import { apiGet } from "@/lib/api";
import { toPatientDashboard } from "@/lib/livePatient";
import { useResource } from "@/lib/useResource";
import type { Items, Medication, Observation, PatientRecord } from "@/lib/types";
import { PatientDashboardView } from "./PatientDashboardView";

export function LivePatient() {
  const { user, loading: sessionLoading } = useSession();
  const isPatient = user?.role === "patient";

  // Load the three endpoints at the same time, then convert to the dashboard shape.
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!isPatient) throw new Error("not a patient");
      const [record, meds, obs] = await Promise.all([
        apiGet<PatientRecord>("/me/record", undefined, signal),
        apiGet<Items<Medication>>("/me/medications", undefined, signal),
        apiGet<Items<Observation>>("/me/observations", undefined, signal),
      ]);
      return toPatientDashboard(record, meds.items, obs.items);
    },
    [isPatient],
  );
  const dash = useResource(load);

  if (sessionLoading) return <Loading what="your account" />;
  if (!user) return <SignInRequired what="your own health record" />;
  if (!isPatient) return <WrongRole expected="patient" />;
  if (dash.loading) return <Loading what="your record" />;
  if (dash.error || !dash.data) {
    return <ErrorNote message={dash.error ?? "No record came back."} onRetry={dash.reload} />;
  }
  return <PatientDashboardView data={dash.data} />;
}