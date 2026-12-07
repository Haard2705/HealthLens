"use client";

import { useSession } from "@/components/SessionProvider";
import { DemoPatient } from "@/components/dashboards/DemoPatient";
import { LivePatient } from "@/components/dashboards/LivePatient";

/** Demo build shows sample data; live build shows the same dashboard with backend data. */
export function MeView() {
  const { demo } = useSession();
  return demo ? <DemoPatient /> : <LivePatient />;
}