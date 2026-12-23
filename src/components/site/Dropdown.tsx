"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown } from "lucide-react";

type Option = { value: string; label: string };
type Props = {
  id: string;
  /** sent with the form under this name */
  name: string;
  options: Option[];
  placeholder: string;
} & (
  | { multiple?: false; value: string; onChange: (value: string) => void; /** picking the current answer again clears it */ clearable?: boolean }
  | { multiple: true; value: string[]; onChange: (value: string[]) => void; /** how several answers travel as one field */ joinWith: string }
);

/** The site's own dropdown. Works like a native one from the keyboard: arrows, Home/End, Enter, Escape, or type to find. */
export function Dropdown(props: Props) {
  const { id, name, options, placeholder } = props;
  const picked = props.multiple ? props.value : props.value ? [props.value] : [];
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [active, setActive] = useState(0);
  const button = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const listId = useId();

  const show = () => {
    const box = button.current!.getBoundingClientRect(), below = innerHeight - box.bottom;
    setUp(below < Math.min(320, options.length * 46 + 24) && box.top - 90 > below);
    setActive(Math.max(0, options.findIndex((o) => picked.includes(o.value))));
    setOpen(true);
  };
  const choose = (value: string) => {
    if (props.multiple) { props.onChange(picked.includes(value) ? picked.filter((p) => p !== value) : [...picked, value]); return; }
    props.onChange(props.clearable && value === props.value ? "" : value);
    setOpen(false);
  };

  // keep the highlighted answer in view without moving the page
  useEffect(() => {
    const box = list.current, item = box?.children[active] as HTMLElement | undefined;
    if (!open || !box || !item) return;
    if (item.offsetTop < box.scrollTop) box.scrollTop = item.offsetTop - 6;
    else if (item.offsetTop + item.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = item.offsetTop + item.offsetHeight - box.clientHeight + 6;
  }, [open, active]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const last = options.length - 1;
    const now = Date.now(), typing = now - typed.current.at < 700 && typed.current.text !== "";
    if (e.key === "Escape") { if (open) { e.preventDefault(); setOpen(false); } return; }
    if (e.key === "Enter" || (e.key === " " && !typing)) { e.preventDefault(); if (open) choose(options[active].value); else show(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) show(); else setActive((a) => Math.min(last, Math.max(0, a + (e.key === "ArrowDown" ? 1 : -1))));
      return;
    }
    if (open && (e.key === "Home" || e.key === "End")) { e.preventDefault(); setActive(e.key === "Home" ? 0 : last); return; }
    if (e.key.length === 1) {
      e.preventDefault();
      typed.current = { text: (typing ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const found = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (!open) show();
      if (found >= 0) setActive(found);
    }
  };

  const text = props.multiple
    ? picked.length > 1 ? `${picked.length} chosen` : options.find((o) => o.value === picked[0])?.label
    : options.find((o) => o.value === props.value)?.label;

  return (
    <div className="dropdown" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <input type="hidden" name={name} value={props.multiple ? picked.join(props.joinWith) : props.value} />
      <button
        ref={button} id={id} type="button" role="combobox" className="input dropdown__button"
        aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => { button.current?.focus(); if (open) setOpen(false); else show(); }} onKeyDown={onKeyDown}
      >
        <span className={`truncate ${text ? "" : "text-muted"}`}>{text ?? placeholder}</span>
        <ChevronDown size={18} className="dropdown__chevron" aria-hidden="true" />
      </button>
      <ul
        ref={list} id={listId} role="listbox" aria-labelledby={id} aria-multiselectable={props.multiple || undefined} hidden={!open}
        className={`dropdown__list ${up ? "is-up" : ""}`} onMouseDown={(e) => e.preventDefault()}
      >
        {options.map((o, i) => {
          const on = picked.includes(o.value);
          return (
            <li key={o.value} id={`${listId}-${i}`} role="option" aria-selected={on} className={`dropdown__option ${i === active ? "is-active" : ""}`} onMouseMove={() => setActive(i)} onClick={() => choose(o.value)}>
              <span>{o.label}</span>
              {on && <Check size={17} className="shrink-0 text-ember" aria-hidden="true" />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
