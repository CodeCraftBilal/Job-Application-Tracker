import type { ApplicationStatus } from "@prisma/client";
import { getStatusMeta } from "@/lib/config/application-status";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: ApplicationStatus;
  className?: string;
  showDot?: boolean;
}

export function StatusBadge({
  status,
  className,
  showDot = true,
}: StatusBadgeProps) {
  const meta = getStatusMeta(status);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
        meta.badgeClass,
        className
      )}
    >
      {showDot && (
        <span
          className={cn("size-1.5 rounded-full shrink-0", meta.dotClass)}
          aria-hidden="true"
        />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
