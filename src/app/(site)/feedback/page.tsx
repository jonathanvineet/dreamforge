import { Suspense } from "react";
import type { Metadata } from "next";
import { FeedbackForm } from "./FeedbackForm";

export const metadata: Metadata = {
  title: "Feedback",
  description: "Worked with DreamForge? Tell us how it went.",
  alternates: { canonical: "/feedback" },
};

const INTRO = (
  <div className="grid gap-5">
    <h1 id="feedback-title" className="h1">How did we do?</h1>
    <p className="lead">Tell us what went well and what didn’t. The team reads every one.</p>
  </div>
);

export default function FeedbackPage() {
  return (
    <section className="pb-[var(--rhythm)] pt-[calc(var(--rhythm)+40px)] max-lg:pt-28" aria-labelledby="feedback-title">
      <div className="wrap">
        <Suspense fallback={<div className="min-h-[900px] max-lg:pt-[340px]">{INTRO}</div>}><FeedbackForm intro={INTRO} /></Suspense>
      </div>
    </section>
  );
}
