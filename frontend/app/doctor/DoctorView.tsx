"use client";

import { useSession } from "@/components/SessionProvider";
import { DemoDoctor } from "@/components/dashboards/DemoDoctor";
import { PatientList } from "./PatientList";

/** Demo build shows the sample roster; live build keeps the backend-backed list. */
export function DoctorView() {
  const { demo } = useSession();
  return demo ? <DemoDoctor /> : <PatientList />;
}
