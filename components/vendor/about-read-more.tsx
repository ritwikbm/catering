"use client";
import { useState } from "react";

export function AboutReadMore({ text, maxChars = 180 }: { text: string; maxChars?: number }) {
  const [expanded, setExpanded] = useState(false);
  const needsToggle = text.length > maxChars;

  if (!needsToggle) {
    return <p className="mt-1 text-xs leading-relaxed text-charcoal whitespace-pre-line">{text}</p>;
  }

  return (
    <div>
      <p className="mt-1 text-xs leading-relaxed text-charcoal whitespace-pre-line">
        {expanded ? text : text.slice(0, maxChars).trimEnd() + "…"}
      </p>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-1 text-xs font-medium text-terracotta hover:underline"
      >
        {expanded ? "Read Less ∧" : "Read More ∨"}
      </button>
    </div>
  );
}