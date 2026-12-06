"use client";

import { ADMIN } from "@/lib/demo";
import { AdminDashboardView } from "./AdminDashboardView";

export function DemoAdmin() {
  return <AdminDashboardView data={ADMIN} />;
}