import Image from "next/image";

export default function Logo({
  variant = "dark",
}: {
  variant?: "dark" | "light";
}) {
  const image = (
    <Image
      src="/images/logo-epdt.jpg"
      alt="European Pickleball Demo Tour"
      width={800}
      height={299}
      priority
      className="h-10 w-auto md:h-12"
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
