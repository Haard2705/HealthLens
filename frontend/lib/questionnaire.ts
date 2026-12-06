// The base-user questionnaire: question options and the conversion to a /predict body.
// Field names match the ML schema (ml/src/schema.py); the backend validates every value.
 
export type YesNo = "" | "yes" | "no";
 
export interface Answers {
  ageBand: string;
  sex: "" | "female" | "male";
  heightCm: string;
  weightKg: string;
  smoker: "" | "daily" | "some_days" | "former" | "never";
  genHealth: string;
  physActive: YesNo;
  heavyAlcohol: YesNo;
  fruitDaily: YesNo;
  vegDaily: YesNo;
  highChol: YesNo;
}
 
export const EMPTY_ANSWERS: Answers = {
  ageBand: "", sex: "", heightCm: "", weightKg: "", smoker: "", genHealth: "",
  physActive: "", heavyAlcohol: "", fruitDaily: "", vegDaily: "", highChol: "",
};
 
// BRFSS five-year age bands: 1 = 18-24, then 25-29 ... 75-79, and 13 = 80 or older.
export const AGE_BANDS: { value: string; label: string }[] = [
  { value: "1", label: "18–24" },
  ...Array.from({ length: 11 }, (_, i) => {
    const low = 25 + i * 5;
    return { value: String(i + 2), label: `${low}–${low + 4}` };
  }),
  { value: "13", label: "80 or older" },
];
 
export const SMOKER_OPTIONS = [
  { value: "never", label: "Never smoked" },
  { value: "former", label: "Used to smoke" },
  { value: "some_days", label: "Smoke some days" },
  { value: "daily", label: "Smoke every day" },
] as const;
 
export const GEN_HEALTH_OPTIONS = [
  { value: "1", label: "Excellent" },
  { value: "2", label: "Very good" },
  { value: "3", label: "Good" },
  { value: "4", label: "Fair" },
  { value: "5", label: "Poor" },
] as const;
 
export const YES_NO_QUESTIONS: { key: keyof Answers; field: string; question: string }[] = [
  { key: "physActive", field: "phys_active", question: "Any exercise or physical activity in the past month, outside your job?" },
  { key: "heavyAlcohol", field: "heavy_alcohol", question: "More than 14 drinks a week (men) or 7 a week (women)?" },
  { key: "fruitDaily", field: "fruit_daily", question: "Do you eat fruit at least once a day?" },
  { key: "vegDaily", field: "veg_daily", question: "Do you eat vegetables at least once a day?" },
  { key: "highChol", field: "high_chol", question: "Has a health professional told you your cholesterol is high?" },
];
 
/** BMI from height in cm and weight in kg, or null if either is missing or out of range. */
export function bmiFrom(heightCm: string, weightKg: string): number | null {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!h || !w || h < 100 || h > 250 || w < 25 || w > 350) return null;
  const bmi = w / (h / 100) ** 2;
  return Math.round(bmi * 10) / 10;
}
 
/** Fields a person must answer before we ask for estimates (the backend requires these three). */
export function missingRequired(a: Answers): string[] {
  const missing: string[] = [];
  if (!a.ageBand) missing.push("age");
  if (!a.sex) missing.push("sex");
  if (bmiFrom(a.heightCm, a.weightKg) === null) missing.push("height and weight");
  return missing;
}
 
/** The answers as a /predict body (without "condition"). Unanswered questions are left out. */
export function toPredictAnswers(a: Answers): Record<string, string | number | boolean> {
  const body: Record<string, string | number | boolean> = {
    age_band: Number(a.ageBand),
    sex: a.sex,
    bmi: bmiFrom(a.heightCm, a.weightKg) ?? 0,
  };
  if (a.smoker) body.smoker = a.smoker;
  if (a.genHealth) body.gen_health = Number(a.genHealth);
  for (const q of YES_NO_QUESTIONS) {
    const value = a[q.key];
    if (value === "yes" || value === "no") body[q.field] = value === "yes";
  }
  return body;
}
 
/** What `GET /me/questionnaire` and `POST /me/questionnaire` answer with. */
export interface SavedQuestionnaire {
  answers: Record<string, string | number | boolean> | null;
  saved_at: string | null;
}
 
/** The body for `POST /me/questionnaire`: the /predict answers plus the typed height and weight. */
export function toSavedAnswers(a: Answers): Record<string, string | number | boolean> {
  return {
    ...toPredictAnswers(a),
    height_cm: Number(a.heightCm),
    weight_kg: Number(a.weightKg),
  };
}
 
function yesNo(value: unknown): YesNo {
  return value === true ? "yes" : value === false ? "no" : "";
}
 
function text(value: unknown): string {
  return value === undefined || value === null ? "" : String(value);
}
 
/** Saved answers back into form state, so the form opens exactly as it was left. */
export function fromSavedAnswers(saved: Record<string, unknown>): Answers {
  return {
    ageBand: text(saved.age_band),
    sex: saved.sex === "female" || saved.sex === "male" ? saved.sex : "",
    heightCm: text(saved.height_cm),
    weightKg: text(saved.weight_kg),
    smoker: SMOKER_OPTIONS.some((o) => o.value === saved.smoker)
      ? (saved.smoker as Answers["smoker"])
      : "",
    genHealth: text(saved.gen_health),
    physActive: yesNo(saved.phys_active),
    heavyAlcohol: yesNo(saved.heavy_alcohol),
    fruitDaily: yesNo(saved.fruit_daily),
    vegDaily: yesNo(saved.veg_daily),
    highChol: yesNo(saved.high_chol),
  };
}
 