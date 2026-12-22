export default function Logo({ variant = "dark" }: { variant?: "dark" | "light" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === "light" ? "/logo-white.svg" : "/logo.svg"}
      alt="European Pickleball Demo Tour"
      width={286}
      height={56}
      className="h-10 w-auto md:h-11"
    />
  );
}
