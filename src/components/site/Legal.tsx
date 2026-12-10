import { Eyebrow } from "./ui";

/** A plain reading page for the policies: one column, numbered sections. */
export function Legal({ title, updated, sections }: { title: string; updated: string; sections: { h: string; p: string[] }[] }) {
  return (
    <section className="pb-[var(--rhythm)] pt-[calc(var(--rhythm)+24px)] md:pt-[calc(var(--rhythm)+48px)]">
      <div className="wrap grid gap-14 lg:grid-cols-12">
        <div className="grid content-start gap-6 lg:col-span-4">
          <Eyebrow>Policy</Eyebrow>
          <h1 className="h1">{title}</h1>
          <p className="mono text-[12px] text-faint">Updated {updated}</p>
        </div>
        <div className="grid gap-12 lg:col-span-7 lg:col-start-6">
          {sections.map((s, i) => (
            <div key={s.h} className="grid gap-4 border-t border-line pt-8">
              <h2 className="h3 flex gap-4"><span className="mono pt-1 text-[12px] text-ember">{String(i + 1).padStart(2, "0")}</span>{s.h}</h2>
              {s.p.map((t) => <p key={t} className="body">{t}</p>)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
