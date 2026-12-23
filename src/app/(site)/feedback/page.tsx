import { Suspense } from "react";
import type { Metadata } from "next";
import { DotStage } from "@/components/site/ui";
import { FeedbackForm } from "./FeedbackForm";

export const metadata: Metadata = {
  title: "Feedback",
  description: "Worked with DreamForge? Tell us how it went.",
  alternates: { canonical: "/feedback" },
};

export default function FeedbackPage() {
  return (
    <section className="pb-[var(--rhythm)] pt-[calc(var(--rhythm)+40px)]" aria-labelledby="feedback-title">
      <div className="wrap grid gap-12 lg:grid-cols-12">
        <div className="grid content-start gap-10 lg:col-span-7">
          <div className="grid gap-5">
            <h1 id="feedback-title" className="h1">How did we do?</h1>
            <p className="lead">Tell us what went well and what didn’t. The team reads every one.</p>
          </div>
          <Suspense fallback={<div className="min-h-[720px]" />}><FeedbackForm /></Suspense>
        </div>
        <DotStage shape="chat" className="h-[260px] max-lg:order-first lg:sticky lg:top-28 lg:col-span-5 lg:h-[min(60vh,520px)] lg:self-start" />
      </div>
    </section>
  );
}
