"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyLink() {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* Clipboard blocked. */ }
  }
  return (
    <button type="button" onClick={copy} className="btn btn-ghost">
      {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Link copied" : "Copy link"}
    </button>
  );
}
