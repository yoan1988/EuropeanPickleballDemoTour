"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";

const TARGETS = [0, 90, 180, 270];

export default function HeroPaddleSpinner() {
  const rotorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rotor = rotorRef.current;
    if (!rotor) return;

    let cancelled = false;
    let holdTimer = 0;
    let currentAngle = 0;
    let lastTarget: number | null = null;

    const run = () => {
      if (cancelled) return;

      const choices = TARGETS.filter((angle) => angle !== lastTarget);
      const target = choices[Math.floor(Math.random() * choices.length)];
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
        holdTimer = window.setTimeout(run, 900);
      };
    };

    run();

    return () => {
      cancelled = true;
      window.clearTimeout(holdTimer);
      rotor.getAnimations().forEach((animation) => animation.cancel());
    };
  }, []);

  return (
    <div
      className="relative flex aspect-square w-full max-w-[440px] items-center justify-center"
      aria-label="Pickleball paddle pointing to Test"
    >
      <span className="absolute left-1/2 top-0 -translate-x-1/2 font-display text-xl font-700 text-navy">
        Test
      </span>
      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 font-display text-xl font-700 text-navy">
        Test
      </span>
      <span className="absolute left-0 top-1/2 -translate-y-1/2 font-display text-xl font-700 text-navy">
        Test
      </span>
      <span className="absolute right-0 top-1/2 -translate-y-1/2 font-display text-xl font-700 text-navy">
        Test
      </span>

      <div
        ref={rotorRef}
        className="flex h-[72%] w-[72%] items-center justify-center will-change-transform"
      >
        <Image
          src="/images/black-pickleball-paddle-white-background.webp"
          alt="Black pickleball paddle"
          width={1254}
          height={1254}
          priority
          sizes="(min-width: 1024px) 320px, 0px"
          className="h-auto w-full object-contain"
        />
      </div>
    </div>
  );
}
