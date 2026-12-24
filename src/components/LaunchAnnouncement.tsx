import type { CSSProperties } from "react";

const HOLE_RINGS = [
  { radius: 33, count: 16, offset: 0 },
  { radius: 24, count: 13, offset: 0.35 },
  { radius: 15, count: 10, offset: 0.8 },
  { radius: 6.5, count: 7, offset: 0.2 },
];

const HOLES = [
  ...HOLE_RINGS.flatMap(({ radius, count, offset }) =>
    Array.from({ length: count }, (_, index) => {
      const angle = (index / count) * Math.PI * 2 + offset;
      return {
        cx: 48 + Math.cos(angle) * radius,
        cy: 48 + Math.sin(angle) * radius,
      };
    }),
  ),
  { cx: 46.2, cy: 48 },
  { cx: 49.8, cy: 48 },
];

export default function LaunchAnnouncement({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-2xl border border-line bg-ice px-6 py-12 text-center sm:py-14 ${className}`}
    >
      <span className="launch-pickleball" aria-hidden="true">
        <svg viewBox="0 0 96 96" className="h-14 w-14 sm:h-16 sm:w-16">
          <defs>
            <radialGradient id="pickleball-base" cx="34%" cy="28%" r="78%">
              <stop offset="0%" stopColor="#fff27a" />
              <stop offset="55%" stopColor="#e7dc3f" />
              <stop offset="100%" stopColor="#c9bb24" />
            </radialGradient>
          </defs>
          <circle
            cx="48"
            cy="48"
            r="42"
            fill="url(#pickleball-base)"
            stroke="#b7a91d"
            strokeWidth="2"
          />
          <circle
            cx="48"
            cy="48"
            r="36.5"
            fill="none"
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />
          {HOLES.map((hole, index) => (
            <circle
              key={index}
              cx={hole.cx}
              cy={hole.cy}
              r="2.35"
              fill="#e8edf2"
              stroke="rgba(20,32,56,0.16)"
              strokeWidth="0.75"
            />
          ))}
        </svg>
      </span>
      <p
        className="launch-text-pulse mt-6 max-w-2xl font-display text-2xl font-800 uppercase leading-tight text-navy sm:text-3xl"
        style={{ "--launch-delay": "0s" } as CSSProperties}
      >
        {text}
      </p>
    </div>
  );
}
