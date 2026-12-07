/**
 * Self-contained sample data for the HealthLens demo build (P6 showcase).
 *
 * When NEXT_PUBLIC_DEMO_MODE === "1" the app renders these personas with no backend:
 * the session is a demo user, the dashboards read the fixtures below, and a header
 * role-switcher flips between personas. Numbers are illustrative but realistic
 * (BRFSS-style prevalence, plausible clinical readings); every patient is invented.
 */

import type {
  Condition,
  Items,
  ModelsResponse,
  Prevalence,
  PrevalenceGroup,
  Role,
  User,
} from "./types";

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "1";

/** The personas the switcher offers, in display order. */
export type DemoRole = "patient" | "doctor" | "admin" | "base";

export const DEMO_ROLES: { role: DemoRole; label: string; landing: string }[] = [
  { role: "patient", label: "Patient", landing: "/me" },
  { role: "doctor", label: "Doctor", landing: "/doctor" },
  { role: "admin", label: "Admin", landing: "/admin" },
  { role: "base", label: "New user", landing: "/welcome" },
];

export const DEMO_USERS: Record<DemoRole, User> = {
  patient: {
    id: "u-P-0106",
    email: "fatima.hassan@demo.healthlens.test",
    display_name: "Fatima Hassan",
    role: "patient" as Role,
    active: true,
    patient_id: "P-0106",
  },
  doctor: {
    id: "dr-chen",
    email: "dr.chen@demo.healthlens.test",
    display_name: "Dr. Wei Chen",
    role: "doctor" as Role,
    active: true,
    patient_id: null,
  },
  admin: {
    id: "u-admin",
    email: "admin@demo.healthlens.test",
    display_name: "Demo Admin",
    role: "admin" as Role,
    active: true,
    patient_id: null,
  },
  base: {
    id: "u-base-demo",
    email: "haard.pathak@gmail.com",
    display_name: "Haard Pathak",
    role: "base" as Role,
    active: true,
    patient_id: null,
  },
};

export type RiskBand = "lower" | "typical" | "higher";

export interface RiskItem {
  condition: string;
  plainName: string;
  /** Estimated probability, 0..1. */
  risk: number;
  /** Population average for someone in the same age/BMI band, 0..1. Omitted when unknown. */
  typical?: number;
  band: RiskBand;
  signal: "strong" | "moderate" | "weak";
  /** Sensitive conditions only show population context, never a personal number. */
  personalShown: boolean;
  already: boolean;
}

export interface TrendPoint {
  date: string;
  value: number;
}

export interface TrendSeries {
  key: string;
  label: string;
  unit: string;
  points: TrendPoint[];
  /** Clinically reassuring direction for an arrow: lower is better = "down". */
  betterWhen: "down" | "up";
  target?: string;
}

export interface MedItem {
  name: string;
  dose: string;
  frequency: string;
  forCondition: string;
}

export interface PatientDashboard {
  firstName: string;
  age: number;
  sex: string;
  bmi: number;
  generalHealth: string;
  risks: RiskItem[];
  trends: TrendSeries[];
  medications: MedItem[];
  peopleLikeYou: { rate: number; n: number; ageBand: string; bmiBand: string };
}

export const PATIENT: PatientDashboard = {
  firstName: "Fatima",
  age: 58,
  sex: "Female",
  bmi: 29.4,
  generalHealth: "Good",
  peopleLikeYou: { rate: 0.31, n: 4120, ageBand: "55–64", bmiBand: "25–30" },
  risks: [
    { condition: "hypertension", plainName: "High blood pressure", risk: 0.42, typical: 0.33, band: "higher", signal: "strong", personalShown: true, already: true },
    { condition: "diabetes", plainName: "Diabetes", risk: 0.28, typical: 0.19, band: "higher", signal: "strong", personalShown: true, already: false },
    { condition: "arthritis", plainName: "Arthritis", risk: 0.37, typical: 0.39, band: "typical", signal: "moderate", personalShown: true, already: true },
    { condition: "heart_disease", plainName: "Heart disease", risk: 0.11, typical: 0.14, band: "lower", signal: "moderate", personalShown: true, already: false },
    { condition: "asthma", plainName: "Asthma", risk: 0.09, typical: 0.13, band: "lower", signal: "moderate", personalShown: true, already: false },
    { condition: "depression", plainName: "Depression", risk: 0.0, typical: 0.18, band: "typical", signal: "weak", personalShown: false, already: false },
  ],
  trends: [
    {
      key: "systolic", label: "Blood pressure (systolic)", unit: "mmHg", betterWhen: "down", target: "under 130",
      points: [
        { date: "May", value: 148 }, { date: "Jun", value: 145 }, { date: "Jul", value: 141 },
        { date: "Aug", value: 138 }, { date: "Sep", value: 134 }, { date: "Oct", value: 131 },
      ],
    },
    {
      key: "hba1c", label: "HbA1c", unit: "%", betterWhen: "down", target: "under 5.7",
      points: [
        { date: "May", value: 6.1 }, { date: "Jun", value: 6.0 }, { date: "Jul", value: 6.0 },
        { date: "Aug", value: 5.9 }, { date: "Sep", value: 5.8 }, { date: "Oct", value: 5.8 },
      ],
    },
    {
      key: "bmi", label: "BMI", unit: "", betterWhen: "down", target: "under 25",
      points: [
        { date: "May", value: 31.2 }, { date: "Jun", value: 30.8 }, { date: "Jul", value: 30.3 },
        { date: "Aug", value: 30.0 }, { date: "Sep", value: 29.7 }, { date: "Oct", value: 29.4 },
      ],
    },
  ],
  medications: [
    { name: "Lisinopril", dose: "10 mg", frequency: "Once daily", forCondition: "High blood pressure" },
    { name: "Metformin", dose: "500 mg", frequency: "Twice daily", forCondition: "Blood sugar" },
    { name: "Ibuprofen", dose: "200 mg", frequency: "As needed", forCondition: "Arthritis" },
  ],
};

export interface RosterRow {
  id: string;
  name: string;
  age: number;
  sex: string;
  /** null when no estimate is available (models not loaded). */
  topRisk: string | null;
  topRiskValue: number;
  band: RiskBand | null;
  conditions: number;
  lastSeen: string | null;
}

export interface DoctorDashboard {
  firstName: string;
  kpis: {
    assigned: number;
    higherRisk: number | null;
    reviewsDue: number | null;
    seenThisWeek: number | null;
  };
  roster: RosterRow[];
}
export const DOCTOR: DoctorDashboard = {
  firstName: "Dr. Chen",
  kpis: { assigned: 6, higherRisk: 2, reviewsDue: 3, seenThisWeek: 4 },
  roster: [
    { id: "P-0106", name: "Fatima Hassan", age: 58, sex: "F", topRisk: "High blood pressure", topRiskValue: 0.42, band: "higher", conditions: 2, lastSeen: "2 days ago" },
    { id: "P-0101", name: "Jordan Avery", age: 46, sex: "M", topRisk: "Diabetes", topRiskValue: 0.39, band: "higher", conditions: 1, lastSeen: "1 week ago" },
    { id: "P-0102", name: "Priya Nair", age: 34, sex: "F", topRisk: "Asthma", topRiskValue: 0.22, band: "typical", conditions: 1, lastSeen: "3 days ago" },
    { id: "P-0104", name: "Elena Petrova", age: 61, sex: "F", topRisk: "Arthritis", topRiskValue: 0.44, band: "typical", conditions: 3, lastSeen: "today" },
    { id: "P-0105", name: "Marcus Lee", age: 52, sex: "M", topRisk: "High blood pressure", topRiskValue: 0.3, band: "typical", conditions: 1, lastSeen: "2 weeks ago" },
    { id: "P-0107", name: "Tomas Rivera", age: 29, sex: "M", topRisk: "Depression", topRiskValue: 0.0, band: "lower", conditions: 0, lastSeen: "5 days ago" },
  ],
};

export interface AdminAudit {
  time: string;
  actor: string;
  action: string;
  outcome: "allowed" | "denied";
}

export interface AdminDashboard {
  kpis: { users: number; patients: number; conditionsEnabled: number; conditionsTotal: number; eventsToday: number };
  roleBreakdown: { role: string; count: number }[];
  dataSource: string;
  recentAudit: AdminAudit[];
}

export const ADMIN: AdminDashboard = {
  kpis: { users: 13, patients: 8, conditionsEnabled: 7, conditionsTotal: 9, eventsToday: 34 },
  dataSource: "Supabase Postgres",
  roleBreakdown: [
    { role: "Patient", count: 8 },
    { role: "Doctor", count: 2 },
    { role: "Admin", count: 1 },
    { role: "Super admin", count: 1 },
    { role: "Base", count: 1 },
  ],
  recentAudit: [
    { time: "14:48", actor: "Dr. Wei Chen", action: "Opened record P-0106", outcome: "allowed" },
    { time: "14:41", actor: "Haard Pathak", action: "Registered account", outcome: "allowed" },
    { time: "14:40", actor: "Jordan Avery", action: "Viewed own record", outcome: "allowed" },
    { time: "14:32", actor: "Demo Admin", action: "Opened audit log", outcome: "allowed" },
    { time: "14:20", actor: "Marcus Lee", action: "Requested record P-0104", outcome: "denied" },
    { time: "14:02", actor: "Dr. Ngozi Okafor", action: "Opened record P-0101", outcome: "allowed" },
  ],
};

export interface BaseDashboard {
  firstName: string;
  questionsTotal: number;
  minutes: number;
  unlocks: { title: string; body: string }[];
  explore: { title: string; stat: string; body: string }[];
}

export const BASE: BaseDashboard = {
  firstName: "Haard",
  questionsTotal: 6,
  minutes: 1,
  unlocks: [
    { title: "Your risk picture", body: "A personal estimate for each of the 9 conditions, in plain language." },
    { title: "What moves it", body: "The handful of factors raising or lowering each number — nothing hidden." },
    { title: "People like you", body: "How common each condition is for your age and BMI band in the survey." },
  ],
  explore: [
    { title: "High blood pressure", stat: "33%", body: "of adults 55–64 in the survey" },
    { title: "Diabetes", stat: "19%", body: "of adults 55–64 in the survey" },
    { title: "Arthritis", stat: "39%", body: "of adults 55–64 in the survey" },
  ],
};

export function demoDashboardFor(role: DemoRole): string {
  return DEMO_ROLES.find((r) => r.role === role)?.landing ?? "/";
}

// ---------------------------------------------------------------------------
// Sample data for the public analytics pages (Explore, Model results, Home).
// In the demo build these have no backend, so apiGet() resolves them from here
// instead of fetching. Numbers are illustrative but plausible; survey patterns
// rise with age and BMI, fall with activity. See lib/api.ts (DEMO_MODE branch).
// ---------------------------------------------------------------------------

interface CondSeed {
  id: string;
  display_name: string;
  plain_name: string;
  body_system: string;
  auc: number;
  sensitive: boolean;
  base: number; // adult prevalence used to generate Explore bars
}

const COND_SEEDS: CondSeed[] = [
  { id: "copd", display_name: "COPD", plain_name: "COPD (a long-term lung condition)", body_system: "respiratory", auc: 0.84, sensitive: false, base: 0.06 },
  { id: "heart_disease", display_name: "Heart disease", plain_name: "heart disease", body_system: "cardiovascular", auc: 0.83, sensitive: false, base: 0.07 },
  { id: "diabetes", display_name: "Diabetes", plain_name: "diabetes", body_system: "metabolic", auc: 0.8, sensitive: false, base: 0.11 },
  { id: "hypertension", display_name: "Hypertension", plain_name: "high blood pressure", body_system: "cardiovascular", auc: 0.79, sensitive: false, base: 0.33 },
  { id: "arthritis", display_name: "Arthritis", plain_name: "arthritis", body_system: "musculoskeletal", auc: 0.79, sensitive: false, base: 0.25 },
  { id: "kidney_disease", display_name: "Chronic kidney disease", plain_name: "chronic kidney disease", body_system: "renal", auc: 0.79, sensitive: false, base: 0.03 },
  { id: "stroke", display_name: "Stroke", plain_name: "stroke", body_system: "cardiovascular", auc: 0.78, sensitive: false, base: 0.03 },
  { id: "depression", display_name: "Depression", plain_name: "depression", body_system: "mental_health", auc: 0.74, sensitive: true, base: 0.2 },
  { id: "asthma", display_name: "Asthma", plain_name: "asthma", body_system: "respiratory", auc: 0.66, sensitive: false, base: 0.14 },
];

function signalFor(auc: number): "strong" | "moderate" | "weak" {
  if (auc >= 0.8) return "strong";
  if (auc >= 0.7) return "moderate";
  return "weak";
}

function reasonFor(seed: CondSeed, enabled: boolean): string | null {
  if (seed.sensitive) return "Sensitive topic — only population patterns are shown, never a personal number.";
  if (!enabled) return "Below the 0.70 accuracy gate, so no personal estimate is shown.";
  return null;
}

export const DEMO_CONDITIONS: Condition[] = COND_SEEDS.map((s) => {
  const enabled = !s.sensitive && s.auc >= 0.7;
  return {
    id: s.id,
    display_name: s.display_name,
    plain_name: s.plain_name,
    body_system: s.body_system,
    tier: 1,
    description: `Survey-reported ${s.plain_name}.`,
    sensitive: s.sensitive,
    prediction_enabled: enabled,
    signal_strength: signalFor(s.auc),
    reason: reasonFor(s, enabled),
  };
});

const GROUPS: Record<string, string[]> = {
  age_band: ["18-34", "35-49", "50-64", "65+"],
  bmi_band: ["under 18.5", "18.5-24.9", "25-29.9", "30+"],
  phys_active: ["active", "inactive"],
  sex: ["female", "male"],
};

function factors(by: string, id: string): number[] {
  if (by === "age_band") {
    if (id === "asthma") return [1.15, 1.05, 0.95, 0.9];
    if (id === "depression") return [1.25, 1.15, 1.0, 0.8];
    return [0.35, 0.75, 1.35, 1.95];
  }
  if (by === "bmi_band") return [0.7, 0.8, 1.15, 1.65];
  if (by === "phys_active") return [0.78, 1.3];
  if (by === "sex") {
    if (id === "depression") return [1.25, 0.8];
    if (id === "heart_disease") return [0.8, 1.2];
    return [1.0, 1.0];
  }
  return GROUPS[by]?.map(() => 1) ?? [];
}

function demoPrevalence(conditionId: string, by: string): Prevalence {
  const seed = COND_SEEDS.find((c) => c.id === conditionId) ?? COND_SEEDS[2];
  const labels = GROUPS[by] ?? GROUPS.age_band;
  const fac = factors(by, seed.id);
  const groups: PrevalenceGroup[] = labels.map((group, i) => {
    const prevalence = Math.min(0.9, Math.max(0.005, seed.base * (fac[i] ?? 1)));
    return { group, prevalence: Math.round(prevalence * 1000) / 1000, n: 48000 - i * 6000 };
  });
  return {
    condition: conditionId,
    by,
    source: "sample",
    note: "Illustrative sample data for the demo build.",
    groups,
  };
}

function demoModels(conditionId: string): ModelsResponse | undefined {
  const seed = COND_SEEDS.find((c) => c.id === conditionId);
  if (!seed) return undefined;
  const auc = seed.auc;
  const noSkill = Math.round(seed.base * (1 - seed.base) * 1000) / 1000;
  const brier = Math.round(noSkill * 0.82 * 1000) / 1000;
  const recall = Math.round(Math.min(0.9, 0.55 + (auc - 0.66) * 1.3) * 100) / 100;
  const precision = Math.round((0.3 + (auc - 0.66) * 0.5) * 100) / 100;
  return {
    condition: conditionId,
    metrics: {
      condition: conditionId,
      best_model: "logreg",
      selection: { criterion: "validation_roc_auc" },
      models: {
        logreg: {
          model: "logreg",
          metrics: {
            default: {
              roc_auc: auc,
              pr_auc: Math.round((auc - 0.12) * 100) / 100,
              brier,
              brier_no_skill: noSkill,
              accuracy: Math.round((auc - 0.04) * 100) / 100,
            },
            recall_oriented: { recall, precision, threshold: 0.3 },
            target_recall: 0.8,
          },
        },
      },
    },
  };
}

/** The demo stand-in for a backend GET. Returns the payload, or undefined if unknown. */
export function resolveDemo(path: string, params?: Record<string, unknown>): unknown {
  if (path === "/conditions") {
    return { items: DEMO_CONDITIONS } as Items<Condition>;
  }
  if (path === "/stats/prevalence") {
    return demoPrevalence(String(params?.condition ?? "diabetes"), String(params?.by ?? "age_band"));
  }
  if (path === "/models") {
    return demoModels(String(params?.condition ?? ""));
  }
  return undefined;
}
