"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

const TARGETS = [
  { angle: 0, label: "top" },
  { angle: 90, label: "right" },
  { angle: 180, label: "bottom" },
  { angle: 270, label: "left" },
] as const;

export default function HeroPaddleSpinner() {
  const rotorRef = useRef<HTMLDivElement>(null);
  const [activeTarget, setActiveTarget] = useState<number | null>(null);

  useEffect(() => {
    const rotor = rotorRef.current;
    if (!rotor) return;

    let cancelled = false;
    let holdTimer = 0;
    let currentAngle = 0;
    let lastTarget: number | null = null;

    const run = () => {
      if (cancelled) return;

      const choices = TARGETS.filter((item) => item.angle !== lastTarget);
      const target = choices[Math.floor(Math.random() * choices.length)].angle;
      lastTarget = target;

      const currentMod = ((currentAngle % 360) + 360) % 360;
      const delta = (target - currentMod + 360) % 360;
      const extraTurns = 2 + Math.floor(Math.random() * 3);
      const endAngle = currentAngle + extraTurns * 360 + delta;
      const duration = 3200 + Math.random() * 1600;

      const animation = rotor.animate(
        [
          { transform: `rotate(${currentAngle}deg)` },
          { transform: `rotate(${endAngle}deg)` },
        ],
        {
          duration,
          easing: "cubic-bezier(0.08, 0.72, 0.16, 1)",
          fill: "forwards",
        },
      );

      currentAngle = endAngle;

      animation.onfinish = () => {
        rotor.style.transform = `rotate(${endAngle}deg)`;
        animation.cancel();
        if (cancelled) return;

        setActiveTarget(target);
        holdTimer = window.setTimeout(() => {
          if (cancelled) return;
          setActiveTarget(null);
          run();
        }, 1050);
      };
    };

    run();

    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      rotor.getAnimations().forEach((animation) => animation.cancel());
    };
  }, []);

  const labelClass = (angle: number, position: string) =>
    `test-label absolute z-10 font-display text-xl font-700 ${position} ${
      activeTarget === angle ? "test-label-active" : "text-navy"
    }`;

  return (
    <div
      className="relative flex aspect-square w-full max-w-[440px] items-center justify-center"
      aria-label="Pickleball paddle pointing to TEST"
    >
      <span className={labelClass(0, "left-1/2 top-0 -translate-x-1/2")}>
        TEST
      </span>
      <span className={labelClass(90, "right-0 top-1/2 -translate-y-1/2")}>
        TEST
      </span>
      <span className={labelClass(180, "bottom-0 left-1/2 -translate-x-1/2")}>
        TEST
      </span>
      <span className={labelClass(270, "left-0 top-1/2 -translate-y-1/2")}>
        TEST
      </span>

      <div
        ref={rotorRef}
        className="flex h-[72%] w-[72%] items-center justify-center overflow-hidden rounded-[38%] bg-white will-change-transform"
      >
        <Image
          src="/images/black-pickleball-paddle-minimalist.webp"
          alt="Black minimalist pickleball paddle"
          width={1254}
          height={1254}
          priority
          sizes="(min-width: 1024px) 300px, 0px"
          className="h-auto w-[88%] object-contain"
        />
      </div>
    </div>
  );
}
