"use client";

import { useSession } from "@/components/SessionProvider";
import { DemoDoctor } from "@/components/dashboards/DemoDoctor";
import { LiveDoctor } from "@/components/dashboards/LiveDoctor";

/** Demo build shows the sample roster; live build shows the same dashboard with real patients. */
export function DoctorView() {
  const { demo } = useSession();
  return demo ? <DemoDoctor /> : <LiveDoctor />;
}