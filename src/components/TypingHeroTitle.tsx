"use client";

import { useEffect, useRef, useState } from "react";

function noBreak(value: string): string {
  return value.replaceAll(" ", "\u00A0");
}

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
  const [regionIndex, setRegionIndex] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const hasPlaceholder = template.includes("{region}");
  const [before = template, ...rest] = hasPlaceholder ? template.split("{region}") : [template];
  const after = rest.join("{region}");
  const regionKey = regions.join("|");
  const currentRegion = regions[regionIndex] ?? regions[0] ?? "";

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
          setRegionIndex(index);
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

  // Fit the title to every screen size. The longest unbreakable unit is the
  // trailing word before {region} plus the region name itself.
  useEffect(() => {
    const el = headingRef.current;
    const probe = probeRef.current;
    if (!el || !probe) return;

    const fit = () => {
      el.style.fontSize = "";
      const available = el.clientWidth;
      if (!available) return;
      const baseSize = Number.parseFloat(window.getComputedStyle(el).fontSize);
      if (!Number.isFinite(baseSize) || baseSize <= 0) return;
      let maxWidth = 0;
      probe.querySelectorAll<HTMLElement>("[data-fit-token]").forEach((node) => {
        maxWidth = Math.max(maxWidth, node.getBoundingClientRect().width);
      });
      if (maxWidth <= 0) return;
      const scale = Math.min(1, available / maxWidth);
      if (scale < 0.999) {
        el.style.fontSize = `${Math.max(14, baseSize * scale)}px`;
      }
    };

    fit();
    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    observer?.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", fit);
      el.style.fontSize = "";
    };
  }, [template, regionKey]);

  if (!hasPlaceholder) {
    return (
      <h1 ref={headingRef} className={`${className} relative min-w-0 [overflow-wrap:anywhere]`}>
        {template}
      </h1>
    );
  }

  const cursor = (
    <span className="ml-0.5 inline-block h-[0.82em] w-[0.07em] translate-y-[0.08em] animate-pulse bg-ball align-baseline" />
  );

  return (
    <h1 ref={headingRef} className={`${className} relative min-w-0`}>
      <span className="sr-only">{template.replace("{region}", currentRegion)}</span>
      <span
        ref={probeRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute -left-[9999px] top-0 h-0 overflow-visible"
      >
        {regions.map((region) => (
          <span key={region} data-fit-token className="inline-block whitespace-nowrap">
            {noBreak(region)}
          </span>
        ))}
      </span>
      <span aria-hidden="true" className="grid w-full min-w-0">
        <span className="invisible col-start-1 row-start-1 min-w-0 whitespace-pre-wrap [overflow-wrap:normal]">
          {before}
          <span className="whitespace-nowrap">{noBreak(currentRegion)}</span>
          {after}
        </span>
        <span className="col-start-1 row-start-1 min-w-0 whitespace-pre-wrap [overflow-wrap:normal]">
          {before}
          <span className="text-ball whitespace-nowrap">{noBreak(text)}</span>
          {cursor}
          {after}
        </span>
      </span>
    </h1>
  );
}
