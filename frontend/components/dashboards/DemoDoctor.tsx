"use client";

import { DOCTOR } from "@/lib/demo";
import { DoctorDashboardView } from "./DoctorDashboardView";

export function DemoDoctor() {
  return <DoctorDashboardView data={DOCTOR} />;
}