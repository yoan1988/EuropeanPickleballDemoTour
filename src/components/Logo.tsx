import Image from "next/image";

export default function Logo({
  variant = "dark",
}: {
  variant?: "dark" | "light";
}) {
  const image = (
    <Image
      src="/images/logo-pickleball-demo-tour.webp"
      alt="Pickleball Demo Tour"
      width={676}
      height={162}
      priority
      className="h-9 w-auto md:h-10"
    />
  );

  if (variant === "light") {
    return (
      <span className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5">
        {image}
      </span>
    );
  }

  return image;
}
