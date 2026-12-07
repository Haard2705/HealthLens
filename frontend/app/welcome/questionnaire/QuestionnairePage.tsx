"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import { ErrorNote, Loading } from "@/components/States";
import { ApiError, apiGet, apiSend, errorMessage } from "@/lib/api";
import { useResource } from "@/lib/useResource";
import {
  fromSavedAnswers,
  toSavedAnswers,
  type Answers,
  type SavedQuestionnaire,
} from "@/lib/questionnaire";
import { QuestionnaireForm } from "./QuestionnaireForm";
import { QuestionnaireResults } from "./QuestionnaireResults";

const SAVE_PATH = "/me/questionnaire";
const NOTHING_SAVED: SavedQuestionnaire = { answers: null, saved_at: null };

async function loadSaved(signal: AbortSignal): Promise<SavedQuestionnaire> {
  try {
    return await apiGet<SavedQuestionnaire>(SAVE_PATH, undefined, signal);
  } catch (error: unknown) {
    // The demo build has no backend to save to: start from an empty form.
    if (error instanceof ApiError && error.isNotFound) return NOTHING_SAVED;
    throw error;
  }
}

function savedLabel(savedAt: string | null): string | null {
  if (!savedAt) return null;
  const when = new Date(savedAt);
  return Number.isNaN(when.getTime())
    ? null
    : when.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function QuestionnairePage() {
  const router = useRouter();
  const { user, loading, demo, refresh } = useSession();
  const [submitted, setSubmitted] = useState<Answers | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Signed-out visitors go to the login page, the same as /welcome.
  useEffect(() => {
    if (!demo && !loading && !user) router.replace("/login");
  }, [demo, loading, user, router]);

  const load = useCallback((signal: AbortSignal) => loadSaved(signal), []);
  const saved = useResource(load);

  // Someone who answered before sees their risk picture straight away.
  useEffect(() => {
    if (saved.data?.answers) {
      setSubmitted(fromSavedAnswers(saved.data.answers));
      setSavedAt(saved.data.saved_at);
    }
  }, [saved.data]);

  async function submit(answers: Answers) {
    setSaving(true);
    setSaveError(null);
    try {
      const result = await apiSend<SavedQuestionnaire>("POST", SAVE_PATH, toSavedAnswers(answers));
      setSavedAt(result.saved_at);
      if (!demo) {
        // Saving promotes a base user to a patient; refresh the session so the app sees
        // the new role, then send them to their now-populated dashboard.
        await refresh();
        router.push("/me");
        return;
      }
    } catch (error: unknown) {
      // Still show the estimate: not being able to save should not hide the answer.
      setSaveError(errorMessage(error));
    } finally {
      setSaving(false);
      setSubmitted(answers);
    }
  }

  if (loading) return <p className="muted small">Loading…</p>;
  if (!user) return null;

  const when = savedLabel(savedAt);

  return (
    <div className="signcard stack">
      <div>
        <h1 className="pt">A few health questions</h1>
        <p className="muted">About a minute. Only age, sex, height and weight are required.</p>
      </div>

      {saved.loading && <Loading what="your saved answers" />}
      {saved.error && <ErrorNote message={saved.error} onRetry={saved.reload} />}

      {!saved.loading && !saved.error && (
        <QuestionnaireForm
          // Re-mount once saved answers arrive so the form starts from them.
          key={saved.data?.saved_at ?? "new"}
          initial={saved.data?.answers ? fromSavedAnswers(saved.data.answers) : undefined}
          onSubmit={submit}
          busy={saving}
        />
      )}

      {saveError && (
        <div className="alert warn small" role="status">
          Your answers could not be saved ({saveError}). The estimate below still uses them.
        </div>
      )}
      {when && !saveError && (
        <p className="small muted" style={{ margin: 0 }}>
          Answers saved {when}. Change anything above and submit again to update them.
        </p>
      )}

      {submitted && <QuestionnaireResults answers={submitted} />}
    </div>
  );
}
