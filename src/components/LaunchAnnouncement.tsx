export default function LaunchAnnouncement({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  return (
    <div className={`flex justify-center py-5 sm:py-7 ${className}`}>
      <p className="max-w-2xl text-center text-base font-400 leading-relaxed text-muted sm:text-lg">
        {text}
      </p>
    </div>
  );
}
