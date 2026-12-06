import type { PatientDashboard, TrendSeries } from "./demo";
import type { Medication, Observation, PatientRecord } from "./types";

// BRFSS codes general health 1 (excellent) to 5 (poor).
const GENERAL_HEALTH: Record<number, string> = {
  1: "Excellent",
  2: "Very good",
  3: "Good",
  4: "Fair",
  5: "Poor",
};

function monthLabel(date: string): string {
  return new Date(date).toLocaleString("en-CA", { month: "short", year: "2-digit" });
}

function trend(
  obs: Observation[],
  key: "systolic_bp" | "hba1c" | "bmi",
  label: string,
  unit: string,
  target: string,
): TrendSeries {
  return {
    key,
    label,
    unit,
    target,
    betterWhen: "down",
    points: obs.slice(-6).map((o) => ({ date: monthLabel(o.date), value: o[key] })),
  };
}

/** Turns the backend's record, medications and observations into the dashboard shape. */
export function toPatientDashboard(
  record: PatientRecord,
  medications: Medication[],
  observations: Observation[],
): PatientDashboard {
  const obs = [...observations].sort((a, b) => a.date.localeCompare(b.date));
  return {
    firstName: record.name.split(" ")[0],
    age: record.age,
    sex: record.sex === "F" ? "Female" : record.sex === "M" ? "Male" : record.sex,
    bmi: record.bmi,
    generalHealth: GENERAL_HEALTH[record.general_health] ?? String(record.general_health),
    risks: [], // filled in a later step from /patients/{id}/risk-context
    trends: [
      trend(obs, "systolic_bp", "Blood pressure (systolic)", "mmHg", "under 130"),
      trend(obs, "hba1c", "HbA1c", "%", "under 5.7"),
      trend(obs, "bmi", "BMI", "", "under 25"),
    ],
    medications: medications.map((m) => ({
      name: m.name,
      dose: m.dose,
      frequency: m.frequency,
      forCondition: `since ${m.started}`,
    })),
    peopleLikeYou: { rate: 0, n: 0, ageBand: "", bmiBand: "" }, // later step
  };
}