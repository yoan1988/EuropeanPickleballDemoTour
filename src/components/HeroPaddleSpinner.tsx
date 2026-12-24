"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { useI18n } from "@/components/I18nProvider";
import {
  AudioWaveform,
  Check,
  Orbit,
  Target,
  Zap,
  type LucideIcon,
} from "lucide-react";

const TARGET_ANGLES = [0, 90, 180, 270] as const;

const LABEL_DEFS: {
  angle: number;
  key: string;
  icon: LucideIcon;
  position: string;
}[] = [
  {
    angle: 180,
    key: "hero.power",
    icon: Zap,
    position: "left-1/2 top-0 -translate-x-1/2",
  },
  {
    angle: 270,
    key: "hero.pop",
    icon: AudioWaveform,
    position: "right-0 top-1/2 -translate-y-1/2",
  },
  {
    angle: 0,
    key: "hero.spin",
    icon: Orbit,
    position: "bottom-0 left-1/2 -translate-x-1/2",
  },
  {
    angle: 90,
    key: "hero.control",
    icon: Target,
    position: "left-0 top-1/2 -translate-y-1/2",
  },
];

const RAY_ANGLES = [45, 135, 225, 315];

export default function HeroPaddleSpinner() {
  const { t } = useI18n();
  const labels = LABEL_DEFS.map((item) => ({ ...item, label: t(item.key) }));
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

      const choices = TARGET_ANGLES.filter((angle) => angle !== lastTarget);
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

        setActiveTarget(target);
        holdTimer = window.setTimeout(() => {
          if (cancelled) return;
          setActiveTarget(null);
          run();
        }, 1100);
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
      aria-label={t("hero.spinnerAria")}
    >
      {labels.map(({ angle, label, icon: Icon, position }) => {
        const isActive = activeTarget === angle;
        return (
          <span
            key={label}
            className={`test-label absolute z-10 flex h-[5.5rem] w-[5.5rem] flex-col items-center justify-center gap-1 rounded-full px-1 font-display text-[1.05rem] font-800 uppercase leading-none tracking-[0.02em] ${position} ${
              isActive ? "test-label-active text-navy" : "text-navy"
            }`}
          >
            {isActive ? (
              <span aria-hidden="true" className="label-check is-visible">
                <span>{t("hero.test")}</span>
                <Check size={11} strokeWidth={3.5} />
              </span>
            ) : (
              <span className="flex items-center gap-1 whitespace-nowrap">
                <Icon size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>{label}</span>
              </span>
            )}
            {isActive && (
              <span aria-hidden="true" className="pointer-events-none absolute inset-0">
                {RAY_ANGLES.map((rayAngle) => (
                  <span
                    key={rayAngle}
                    className="burst-ray"
                    style={{ "--ray-angle": `${rayAngle}deg` } as CSSProperties}
                  />
                ))}
              </span>
            )}
          </span>
        );
      })}

      <div
        ref={rotorRef}
        className="flex h-[58%] w-[58%] items-center justify-center overflow-hidden rounded-[38%] bg-white will-change-transform sm:h-[68%] sm:w-[68%]"
      >
        <Image
          src="/images/black-pickleball-paddle-minimalist.webp"
          alt={t("hero.paddleAlt")}
          width={1254}
          height={1254}
          priority
          sizes="(min-width: 640px) 300px, 72vw"
          unoptimized
          className="h-auto w-[82%] object-contain"
        />
      </div>
    </div>
  );
}
