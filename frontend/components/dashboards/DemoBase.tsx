"use client";

import Link from "next/link";
import { BASE } from "@/lib/demo";
import { StatTile, WidgetCard } from "@/components/widgets";

export function DemoBase() {
  const b = BASE;

  return (
    <div className="dash">
      <div className="dash-head">
        <span className="eyebrow">Welcome</span>
        <h1>You&apos;re in, {b.firstName}.</h1>
        <p className="muted">
          Your account is ready. One short questionnaire turns the national survey into your own
          risk picture — or explore the population data right now without answering a thing.
        </p>
      </div>

      <div className="w-grid">
        <WidgetCard
          title="Finish setting up"
          hint={`${b.questionsTotal} quick questions · about ${b.minutes} minute`}
          span={2}
          action={
            <Link className="btn primary" href="/explore">
              Start questionnaire
            </Link>
          }
        >
          <div className="meter" aria-hidden="true">
            <div className="f" style={{ width: "15%" }} />
          </div>
          <div className="row between small muted">
            <span>Account created</span>
            <span>Questionnaire next → your risk picture</span>
          </div>
          <div className="w-tiles" style={{ marginTop: 4 }}>
            {b.unlocks.map((u) => (
              <div className="w-tile" key={u.title}>
                <span className="w-tile-l" style={{ color: "var(--ink)", fontWeight: 600 }}>
                  {u.title}
                </span>
                <span className="small muted">{u.body}</span>
              </div>
            ))}
          </div>
        </WidgetCard>

        <WidgetCard title="Explore now" hint="No questionnaire needed" span={2}>
          <div className="w-tiles">
            {b.explore.map((e) => (
              <StatTile key={e.title} label={e.title} value={e.stat} sub={e.body} tone="accent" />
            ))}
          </div>
          <Link className="btn" href="/explore" style={{ alignSelf: "flex-start", marginTop: 4 }}>
            Open Explore
          </Link>
        </WidgetCard>
      </div>

      <div className="alert">
        <strong>What you can see.</strong> A new account starts with a limited view — population
        patterns and your own questionnaire results. Doctor and admin access is granted by a super
        admin, never self-assigned.
      </div>
    </div>
  );
}
