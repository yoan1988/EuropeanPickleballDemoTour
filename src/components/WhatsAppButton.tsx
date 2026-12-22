import { MessageCircle } from "lucide-react";

export default function WhatsAppButton({
  href,
  label,
  className,
}: {
  href: string | null;
  label: string;
  className?: string;
}) {
  if (!href) {
    return (
      <span
        className={`${className ?? "btn"} btn-wrap cursor-not-allowed border-dashed opacity-80`}
        title="Add your WhatsApp number in the admin settings"
        aria-disabled="true"
      >
        <MessageCircle size={18} />
        {label} — number to configure
      </span>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className ?? "btn btn-primary"}
    >
      <MessageCircle size={18} />
      {label}
    </a>
  );
}
