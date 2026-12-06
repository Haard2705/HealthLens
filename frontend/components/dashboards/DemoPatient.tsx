"use client";

import { PATIENT } from "@/lib/demo";
import { PatientDashboardView } from "./PatientDashboardView";

export function DemoPatient() {
  return <PatientDashboardView data={PATIENT} />;
}