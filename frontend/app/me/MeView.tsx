"use client";

import { useSession } from "@/components/SessionProvider";
import { DemoPatient } from "@/components/dashboards/DemoPatient";
import { MyHealth } from "./MyHealth";

/** Demo build shows the sample dashboard; live build keeps the backend-backed record. */
export function MeView() {
  const { demo } = useSession();
  return demo ? <DemoPatient /> : <MyHealth />;
}
