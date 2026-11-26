import { ExternalLink, Mail, Phone } from "lucide-react";
import { cn, sanitizeHttpUrl } from "@/lib/utils";

interface SafeExternalLinkProps {
  href: string | null | undefined;
  label: string;
  className?: string;
}

export function SafeExternalLink({
  href,
  label,
  className,
}: SafeExternalLinkProps) {
  const safeUrl = sanitizeHttpUrl(href);
  if (!safeUrl) return null;

  return (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400",
        className
      )}
    >
      <span>{label}</span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}

export function ClickableEmailLink({
  email,
  className,
}: {
  email: string | null | undefined;
  className?: string;
}) {
  if (!email?.trim()) return null;
  const cleaned = email.trim();
  return (
    <a
      href={`mailto:${cleaned}`}
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400 break-all",
        className
      )}
    >
      <Mail className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{cleaned}</span>
    </a>
  );
}

export function ClickablePhoneLink({
  phone,
  className,
}: {
  phone: string | null | undefined;
  className?: string;
}) {
  if (!phone?.trim()) return null;
  const cleaned = phone.trim();
  const telHref = `tel:${cleaned.replace(/[^\d+]/g, "")}`;
  return (
    <a
      href={telHref}
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400",
        className
      )}
    >
      <Phone className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{cleaned}</span>
    </a>
  );
}
