"use client";
 
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/components/SessionProvider";
import type { Answers } from "@/lib/questionnaire";
import { QuestionnaireForm } from "./QuestionnaireForm";
import { QuestionnaireResults } from "./QuestionnaireResults";
 
export function QuestionnairePage() {
  const router = useRouter();
  const { user, loading, demo } = useSession();
  const [submitted, setSubmitted] = useState<Answers | null>(null);
 
  // Signed-out visitors go to the login page, the same as /welcome.
  useEffect(() => {
    if (!demo && !loading && !user) router.replace("/login");
  }, [demo, loading, user, router]);
 
  if (loading) return <p className="muted small">Loading…</p>;
  if (!user) return null;
 
  return (
    <div className="signcard stack">
      <div>
        <h1 className="pt">A few health questions</h1>
        <p className="muted">About a minute. Only age, sex, height and weight are required.</p>
      </div>
 
      <QuestionnaireForm onSubmit={setSubmitted} />
 
      {submitted && <QuestionnaireResults answers={submitted} />}
    </div>
  );
}
 