"use client";

import { useState } from "react";
import { WidgetCard } from "@/components/widgets";
import { apiSend, errorMessage } from "@/lib/api";

/** A small form to log one reading (BMI, systolic BP, HbA1c). Calls onAdded on success. */
export function AddReading({ onAdded }: { onAdded: () => void }) {
  const [bmi, setBmi] = useState("");
  const [systolic, setSystolic] = useState("");
  const [hba1c, setHba1c] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiSend("POST", "/me/observations", {
        bmi: Number(bmi),
        systolic_bp: Number(systolic),
        hba1c: Number(hba1c),
      });
      setBmi("");
      setSystolic("");
      setHba1c("");
      onAdded();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const ready = bmi !== "" && systolic !== "" && hba1c !== "";

  return (
    <WidgetCard title="Log a reading" hint="Add a check-up and watch your trend update">
      <form onSubmit={submit} className="stack" style={{ gap: 10 }}>
        <div className="grid">
          <label className="f">
            BMI
            <input
              type="number"
              step="0.1"
              min={10}
              max={100}
              value={bmi}
              onChange={(e) => setBmi(e.target.value)}
              required
            />
          </label>
          <label className="f">
            Systolic BP (mmHg)
            <input
              type="number"
              min={70}
              max={260}
              value={systolic}
              onChange={(e) => setSystolic(e.target.value)}
              required
            />
          </label>
          <label className="f">
            HbA1c (%)
            <input
              type="number"
              step="0.1"
              min={3}
              max={20}
              value={hba1c}
              onChange={(e) => setHba1c(e.target.value)}
              required
            />
          </label>
        </div>
        <button type="submit" className="btn" disabled={busy || !ready}>
          {busy ? "Saving…" : "Add reading"}
        </button>
        {error ? (
          <p className="small" style={{ color: "var(--up)" }}>
            {error}
          </p>
        ) : null}
      </form>
    </WidgetCard>
  );
}
