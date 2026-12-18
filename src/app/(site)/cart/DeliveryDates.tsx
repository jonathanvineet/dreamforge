"use client";

import { useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { addDays, istDay, MAX_DAYS_AHEAD, prettyDay, type Estimate } from "@/lib/schedule";

// "When do you need it?" at checkout: when the order would be ready from the real print queue, and two optional dates.
// The inputs are named `due` and `earliest`, so the checkout form sends them; the server checks them again.

export function DeliveryDates({ hours, disabled }: { hours: number; disabled?: boolean }) {
  const [earliest, setEarliest] = useState("");
  const [due, setDue] = useState("");
  const [est, setEst] = useState<Estimate | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ hours: String(hours), ...(earliest ? { earliest } : {}) });
        const response = await fetch(`/api/queue?${query}`, { signal: controller.signal });
        if (!response.ok) throw new Error();
        setEst(await response.json());
        setFailed(false);
      } catch (cause) {
        if (!controller.signal.aborted) setFailed(true);
      }
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [hours, earliest]);

  const tomorrow = addDays(istDay(), 1);
  const last = addDays(istDay(), MAX_DAYS_AHEAD);
  const minDue = [tomorrow, est?.earliestDue ?? "", earliest].sort().at(-1)!;
  const tooSoon = !!due && due < minDue;

  return (
    <section aria-labelledby="dates" className="grid gap-5 rounded-[24px] border border-line-strong bg-surface p-5 sm:p-7">
      <div className="grid gap-1">
        <h2 id="dates" className="h3">When do you need it?</h2>
        <p className="text-sm text-muted">Both dates are optional. Orders with a date are printed first, so tell us only if it really matters.</p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-line bg-ground p-4" aria-live="polite">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ember-soft text-ember"><CalendarClock size={17} /></span>
        <div className="grid gap-0.5 text-sm">
          {est ? (
            <>
              <p className="font-medium">Ready around {prettyDay(est.ready)}</p>
              <p className="text-muted">
                {est.ahead ? `${est.ahead} ${est.ahead === 1 ? "order" : "orders"} ahead of you, about ${Math.ceil(est.hoursAhead)} h of printing.` : "The printer is free, so we can start right away."}
                {" "}The soonest date we can promise is {prettyDay(est.earliestDue)}.
              </p>
            </>
          ) : <p className="text-muted">{failed ? "We’ll confirm the date when we call." : "Checking the print queue…"}</p>}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="cart-earliest">Deliver no earlier than <span className="text-muted">(optional)</span></label>
          <input id="cart-earliest" name="earliest" type="date" className="input" min={tomorrow} max={due || last} value={earliest} disabled={disabled}
            onChange={(e) => setEarliest(e.target.value)} />
          <p className="text-xs text-muted">If you’re away until then. We print it in time and hold it for you.</p>
        </div>
        <div className="field">
          <label htmlFor="cart-due">Need it by <span className="text-muted">(optional)</span></label>
          <input id="cart-due" name="due" type="date" className="input" min={minDue} max={last} value={due} disabled={disabled}
            aria-invalid={tooSoon || undefined} aria-describedby="cart-due-note" onChange={(e) => setDue(e.target.value)} />
          <p id="cart-due-note" className={tooSoon ? "error text-xs" : "text-xs text-muted"}>
            {tooSoon ? `The queue is full until then. The soonest we can promise is ${prettyDay(minDue)}.` : `From ${prettyDay(minDue)}, based on the print queue right now.`}
          </p>
        </div>
      </div>
    </section>
  );
}
