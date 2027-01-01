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
      src="/images/pickleball-demo-tour-official-logo.png"
      alt={alt}
      width={958}
      height={214}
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
