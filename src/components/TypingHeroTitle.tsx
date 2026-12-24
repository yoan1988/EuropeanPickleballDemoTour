"use client";

import { useEffect, useState } from "react";

export default function TypingHeroTitle({
  template,
  regions,
  className,
}: {
  template: string;
  regions: string[];
  className?: string;
}) {
  const [text, setText] = useState(regions[0] ?? "");
  const hasPlaceholder = template.includes("{region}");
  const [before = template, ...rest] = hasPlaceholder ? template.split("{region}") : [template];
  const after = rest.join("{region}");

  useEffect(() => {
    if (!hasPlaceholder || regions.length === 0) return;
    let index = 0;
    let chars = "";
    let phase: "typing" | "holding" | "deleting" = "typing";
    let timer = 0;

    const step = () => {
      const target = regions[index] ?? "";
      if (phase === "typing") {
        if (chars.length < target.length) {
          chars = target.slice(0, chars.length + 1);
          setText(chars);
          timer = window.setTimeout(step, 62);
        } else {
          phase = "holding";
          timer = window.setTimeout(step, 1000);
        }
      } else if (phase === "holding") {
        phase = "deleting";
        step();
      } else {
        if (chars.length > 0) {
          chars = chars.slice(0, -1);
          setText(chars);
          timer = window.setTimeout(step, 32);
        } else {
          index = (index + 1) % regions.length;
          phase = "typing";
          timer = window.setTimeout(step, 130);
        }
      }
    };

    timer = window.setTimeout(() => {
      chars = "";
      setText("");
      timer = window.setTimeout(step, 120);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [regions, hasPlaceholder]);

  if (!hasPlaceholder) {
    return <h1 className={`${className} min-w-0 [overflow-wrap:anywhere]`}>{template}</h1>;
  }

  const cursor = (
    <span className="ml-0.5 inline-block h-[0.82em] w-[0.07em] translate-y-[0.08em] animate-pulse bg-ball align-baseline" />
  );

  return (
    <h1 className={`${className} min-w-0 [overflow-wrap:anywhere]`}>
      <span className="sr-only">{template.replace("{region}", regions[0] ?? "")}</span>
      <span aria-hidden="true" className="grid w-full min-w-0">
        {regions.map((region, index) => (
          <span key={`${region}-${index}`} className="invisible col-start-1 row-start-1 min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
            {before}
            {region}
            {cursor}
            {after}
          </span>
        ))}
        <span className="col-start-1 row-start-1 min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]">
          {before}
          <span className="text-ball">{text}</span>
          {cursor}
          {after}
        </span>
      </span>
    </h1>
  );
}
