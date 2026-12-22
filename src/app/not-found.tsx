import Link from "next/link";
import Logo from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ice px-5 text-center">
      <Logo />
      <p className="mt-8 font-display text-sm font-700 uppercase tracking-[0.2em] text-brand">
        404
      </p>
      <h1 className="mt-2 font-display text-4xl font-800 uppercase text-navy sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">
        The page you’re looking for doesn’t exist or has been moved.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Back to home
      </Link>
    </main>
  );
}
