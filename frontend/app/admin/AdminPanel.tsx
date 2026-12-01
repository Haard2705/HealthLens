"use client";

import { useSession } from "@/components/SessionProvider";
import { DemoAdmin } from "@/components/dashboards/DemoAdmin";
import { AdminView } from "./AdminView";

/** Demo build shows the sample overview; live build keeps the backend-backed admin view. */
export function AdminPanel() {
  const { demo } = useSession();
  return demo ? <DemoAdmin /> : <AdminView />;
}
