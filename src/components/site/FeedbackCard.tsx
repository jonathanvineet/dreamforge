import Link from "next/link";
import { Star } from "lucide-react";

/** Asks for feedback. Each star opens the feedback page with that rating already chosen. */
export function FeedbackCard() {
  return (
    <div className="card grid items-center gap-8 p-7 sm:p-10 lg:grid-cols-[1fr_auto]">
      <div className="grid gap-3">
        <h2 className="h2">Had something made by us?</h2>
        <p className="body">Tell us how it went, good or bad. It takes a minute, and it helps us do the next one better.</p>
      </div>
      <div className="grid gap-5 lg:justify-items-end">
        <div className="rate-links" role="group" aria-label="Rate your experience">
          {[5, 4, 3, 2, 1].map((n) => (
            <Link key={n} href={`/feedback?rating=${n}`} aria-label={`${n} out of 5`}><Star size={30} strokeWidth={1.4} aria-hidden="true" /></Link>
          ))}
        </div>
        <Link href="/feedback" className="btn btn-ghost w-fit">Write feedback</Link>
      </div>
    </div>
  );
}
