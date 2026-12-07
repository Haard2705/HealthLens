"use client";

import { useCallback } from "react";
import { AdminView } from "@/app/admin/AdminView";
import { useSession } from "@/components/SessionProvider";
import { ErrorNote, Loading, SignInRequired, WrongRole } from "@/components/States";
import { apiGet } from "@/lib/api";
import type { AdminDashboard } from "@/lib/demo";
import { humanise } from "@/lib/format";
import { useResource } from "@/lib/useResource";
import type { AuditEvent, Items, Role, SystemInfo, User } from "@/lib/types";
import { AdminDashboardView } from "./AdminDashboardView";

const ROLE_LABEL: Record<Role, string> = {
  patient: "Patient",
  doctor: "Doctor",
  admin: "Admin",
  super_admin: "Super admin",
  base: "Base",
};

/** Plain-language labels for audit actions; the admin page's own reads are hidden as noise. */
const ACTION_LABEL: Record<string, string> = {
  "patient.read": "Opened record",
  "patient.timeline": "Viewed timeline",
  "patient.risk_context": "Viewed risk",
  "predict.create": "Ran an estimate",
  "user.invite": "Invited user",
  "user.update": "Changed account",
  "auth.login": "Signed in",
  "auth.register": "Registered account",
};
const NOISE = new Set(["audit.read", "user.list", "system.read"]);

function toAdminDashboard(system: SystemInfo, users: User[], audit: AuditEvent[]): AdminDashboard {
  const names = new Map(users.map((u) => [u.id, u.display_name]));
  const today = new Date().toDateString();
  return {
    kpis: {
      users: system.user_count,
      patients: system.patient_count,
      conditionsEnabled: system.conditions_prediction_enabled,
      conditionsTotal: system.conditions_total,
      eventsToday: audit.filter((e) => new Date(e.timestamp).toDateString() === today).length,
    },
    roleBreakdown: (Object.keys(ROLE_LABEL) as Role[]).map((role) => ({
      role: ROLE_LABEL[role],
      count: users.filter((u) => u.role === role).length,
    })),
    dataSource: humanise(system.data_source),
       recentAudit: audit
      .filter((e) => !NOISE.has(e.action))
      .slice(0, 6)
      .map((e) => ({
      time: new Date(e.timestamp).toLocaleTimeString("en-CA", { hour: "2-digit", minute: "2-digit" }),
      actor: (e.actor_id && names.get(e.actor_id)) ?? e.actor_role ?? "Anonymous",
      action: `${ACTION_LABEL[e.action] ?? humanise(e.action)}${e.resource_id ? ` ${e.resource_id}` : ""}`,
      outcome: e.outcome === "denied" ? "denied" : "allowed",
    })),
  };
}

export function LiveAdmin() {
  const { user, loading: sessionLoading } = useSession();
  const isAdmin = user?.role === "admin";

  const load = useCallback(
    async (signal: AbortSignal) => {
      if (!isAdmin) throw new Error("not an admin");
      const [system, users, audit] = await Promise.all([
        apiGet<SystemInfo>("/admin/system", undefined, signal),
        apiGet<Items<User>>("/admin/users", undefined, signal),
        apiGet<Items<AuditEvent>>("/admin/audit", { limit: 200 }, signal),
      ]);
      return toAdminDashboard(system, users.items, audit.items);
    },
    [isAdmin],
  );
  const dash = useResource(load);

  if (sessionLoading) return <Loading what="your account" />;
  if (!user) return <SignInRequired what="the admin area" />;
  if (!isAdmin) return <WrongRole expected="admin" />;
  if (dash.loading) return <Loading what="the system overview" />;
  if (dash.error || !dash.data) {
    return <ErrorNote message={dash.error ?? "No overview came back."} onRetry={dash.reload} />;
  }
  return (
    <div className="stack">
      <AdminDashboardView data={dash.data} />
      {/* Haard's working tools: invite, activate/deactivate, full audit log. */}
      <AdminView />
    </div>
  );
}   