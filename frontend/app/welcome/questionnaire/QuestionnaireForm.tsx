"use client";

import { useState, type FormEvent } from "react";
import {
  AGE_BANDS,
  EMPTY_ANSWERS,
  GEN_HEALTH_OPTIONS,
  SMOKER_OPTIONS,
  YES_NO_QUESTIONS,
  bmiFrom,
  missingRequired,
  type Answers,
  type YesNo,
} from "@/lib/questionnaire";

interface Props {
  /** Called with complete answers (age, sex, height and weight are always present). */
  onSubmit: (answers: Answers) => void;
  busy?: boolean;
  /** Previously saved answers to start from; an empty form when left out. */
  initial?: Answers;
}

export function QuestionnaireForm({ onSubmit, busy = false, initial }: Props) {
  const [answers, setAnswers] = useState<Answers>(initial ?? EMPTY_ANSWERS);
  const [problem, setProblem] = useState<string | null>(null);

  function set<K extends keyof Answers>(key: K, value: Answers[K]) {
    setAnswers((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const missing = missingRequired(answers);
    if (missing.length > 0) {
      setProblem(`Please fill in your ${missing.join(", ")} first.`);
      return;
    }
    setProblem(null);
    onSubmit(answers);
  }

  const bmi = bmiFrom(answers.heightCm, answers.weightKg);

  return (
    <form className="stack" onSubmit={submit} noValidate>
      {problem && (
        <div className="alert bad" role="alert">
          {problem}
        </div>
      )}

      <div className="card stack">
        <h2 style={{ fontSize: 16, margin: 0 }}>About you</h2>
        <div className="grid">
          <label className="f">
            Age (required)
            <select value={answers.ageBand} onChange={(e) => set("ageBand", e.target.value)}>
              <option value="">Choose…</option>
              {AGE_BANDS.map((band) => (
                <option key={band.value} value={band.value}>
                  {band.label}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            Sex (required)
            <select
              value={answers.sex}
              onChange={(e) => set("sex", e.target.value as Answers["sex"])}
            >
              <option value="">Choose…</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </label>
          <label className="f">
            Height in cm (required)
            <input
              type="number"
              inputMode="decimal"
              min={100}
              max={250}
              value={answers.heightCm}
              onChange={(e) => set("heightCm", e.target.value)}
            />
          </label>
          <label className="f">
            Weight in kg (required)
            <input
              type="number"
              inputMode="decimal"
              min={25}
              max={350}
              value={answers.weightKg}
              onChange={(e) => set("weightKg", e.target.value)}
            />
          </label>
        </div>
        <p className="small muted" style={{ margin: 0 }} aria-live="polite">
          {bmi === null
            ? "Enter height and weight and we work out your BMI for you."
            : `Your BMI works out to ${bmi}.`}
        </p>
      </div>

      <div className="card stack">
        <h2 style={{ fontSize: 16, margin: 0 }}>Habits and health</h2>
        <p className="small muted" style={{ margin: 0 }}>
          Optional. Skip anything you would rather not answer.
        </p>
        <div className="grid">
          <label className="f">
            Smoking
            <select
              value={answers.smoker}
              onChange={(e) => set("smoker", e.target.value as Answers["smoker"])}
            >
              <option value="">Prefer not to say</option>
              {SMOKER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            General health
            <select value={answers.genHealth} onChange={(e) => set("genHealth", e.target.value)}>
              <option value="">Prefer not to say</option>
              {GEN_HEALTH_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {YES_NO_QUESTIONS.map((q) => (
          <div className="row between" key={q.key} style={{ gap: 12 }}>
            <span className="small" id={`q-${q.key}`}>
              {q.question}
            </span>
            <div className="seg" role="group" aria-labelledby={`q-${q.key}`}>
              {(["yes", "no"] as const).map((choice) => (
                <button
                  type="button"
                  key={choice}
                  aria-pressed={answers[q.key] === choice}
                  onClick={() =>
                    set(q.key, (answers[q.key] === choice ? "" : choice) as YesNo)
                  }
                >
                  {choice === "yes" ? "Yes" : "No"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button className="btn primary" type="submit" disabled={busy}>
        {busy ? "Working it out…" : "See my risk picture"}
      </button>
      <p className="small muted" style={{ margin: 0 }}>
        This is an estimate from survey patterns, not a diagnosis. Talk to a health professional
        about any concern.
      </p>
    </form>
  );
}
