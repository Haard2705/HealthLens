"use client";

import { useCallback } from "react";
import Link from "next/link";
import { useSession } from "@/components/SessionProvider";
import { ErrorNote, Loading, SignInRequired, WrongRole } from "@/components/States";
import { apiGet } from "@/lib/api";
import { toPatientDashboard } from "@/lib/livePatient";
import { useResource } from "@/lib/useResource";
import type { Items, Medication, Observation, PatientRecord, RiskScore } from "@/lib/types";
import { PatientDashboardView } from "./PatientDashboardView";

/** A signed-up user who has not completed the questionnaire has no record yet. */
function CompleteProfile() {
  return (
    <div className="dash">
      <div className="dash-head">
        <span className="eyebrow">Your health</span>
        <h1>Let&apos;s set up your profile.</h1>
        <p className="muted">
          Answer a few quick questions and we&apos;ll build your personal risk picture, let you log
          readings, and keep your records in one place.
        </p>
      </div>
      <Link href="/welcome/questionnaire" className="btn">
        Start the questionnaire
      </Link>
    </div>
  );
}

export function LivePatient() {
  const { user, loading: sessionLoading } = useSession();
  const isPatient = user?.role === "patient";

  // Load the four endpoints together, then convert to the dashboard shape.
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!isPatient) throw new Error("not a patient");
      const [record, meds, obs, risks] = await Promise.all([
        apiGet<PatientRecord>("/me/record", undefined, signal),
        apiGet<Items<Medication>>("/me/medications", undefined, signal),
        apiGet<Items<Observation>>("/me/observations", undefined, signal),
        apiGet<Items<RiskScore>>("/me/risks", undefined, signal),
      ]);
      return toPatientDashboard(record, meds.items, obs.items, risks.items);
    },
    [isPatient],
  );
  const dash = useResource(load);

  if (sessionLoading) return <Loading what="your account" />;
  if (!user) return <SignInRequired what="your own health record" />;
  if (user.role === "base") return <CompleteProfile />;
  if (!isPatient) return <WrongRole expected="patient" />;
  if (dash.loading) return <Loading what="your record" />;
  if (dash.error || !dash.data) {
    return <ErrorNote message={dash.error ?? "No record came back."} onRetry={dash.reload} />;
  }
  return <PatientDashboardView data={dash.data} onChanged={dash.reload} />;
}
