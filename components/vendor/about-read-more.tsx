"use client";

import { useState } from "react";

export function AboutReadMore({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const canExpand = text.trim().length > 220;

  return (
    <div>
      <p
        className={`whitespace-pre-line text-sm leading-7 text-charcoal ${
          canExpand && !expanded ? "line-clamp-4" : ""
        }`}
      >
        {text}
      </p>
      {canExpand && (
        <button
          type="button"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
          className="mt-2 inline-flex min-h-9 items-center rounded-lg px-2 text-sm font-semibold text-[#B96748] transition-colors hover:bg-[#B96748]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B96748]"
        >
          {expanded ? "Read Less" : "Read More"}
        </button>
      )}
    </div>
  );
}
