"use client";

import { useSession } from "@/components/SessionProvider";
import { DemoAdmin } from "@/components/dashboards/DemoAdmin";
import { LiveAdmin } from "@/components/dashboards/LiveAdmin";

/** Demo build shows the sample overview; live build shows real data plus the admin tools. */
export function AdminPanel() {
  const { demo } = useSession();
  return demo ? <DemoAdmin /> : <LiveAdmin />;
}