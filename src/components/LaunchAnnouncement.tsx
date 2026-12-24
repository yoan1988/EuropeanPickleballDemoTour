export default function LaunchAnnouncement({
  text,
  badge,
  className = "",
}: {
  text: string;
  badge: string;
  className?: string;
}) {
  return (
    <div
      className={`launch-panel relative isolate overflow-hidden rounded-3xl border border-white/10 px-6 py-14 text-center text-white shadow-card sm:px-12 sm:py-16 ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <span className="launch-orb launch-orb-a" />
        <span className="launch-orb launch-orb-b" />
        <span className="launch-grid" />
        <span className="launch-sweep" />
        <span className="launch-ball launch-ball-1" />
        <span className="launch-ball launch-ball-2" />
        <span className="launch-ball launch-ball-3" />
        <span className="launch-ring launch-ring-1" />
        <span className="launch-ring launch-ring-2" />
      </div>

      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center">
        <span className="launch-badge inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 font-display text-[0.7rem] font-700 uppercase tracking-[0.16em] text-white backdrop-blur-sm sm:text-xs">
          <span className="launch-ping relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ball opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ball" />
          </span>
          {badge}
        </span>
        <p className="mt-6 font-display text-2xl font-800 uppercase leading-[1.08] tracking-[0.01em] text-white sm:text-3xl md:text-4xl">
          {text}
        </p>
        <span aria-hidden="true" className="launch-underline mt-7 block h-1 w-36 rounded-full sm:w-48" />
      </div>
    </div>
  );
}
