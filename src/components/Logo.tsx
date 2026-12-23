import Image from "next/image";

export default function Logo({
  variant = "dark",
  alt,
}: {
  variant?: "dark" | "light";
  alt: string;
}) {
  const image = (
    <Image
      src="/images/logo-pickleball-demo-tour.webp"
      alt={alt}
      width={676}
      height={162}
      priority
      className="h-7 w-auto sm:h-8 md:h-9 lg:h-10"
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
