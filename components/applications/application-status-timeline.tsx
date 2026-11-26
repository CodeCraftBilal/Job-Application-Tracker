import { ArrowRight, History } from "lucide-react";
import { StatusBadge } from "@/components/applications/status-badge";
import { formatDateTime } from "@/lib/utils";
import type { StatusHistoryDTO } from "@/types";

interface ApplicationStatusTimelineProps {
  history: StatusHistoryDTO[];
}

export function ApplicationStatusTimeline({
  history,
}: ApplicationStatusTimelineProps) {
  if (history.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No status changes recorded yet.
      </div>
    );
  }

  return (
    <ol className="relative space-y-5 border-l border-border pl-5">
      {history.map((entry) => (
        <li key={entry.id} className="relative">
          <span
            className="absolute -left-[25px] top-1.5 flex size-3 items-center justify-center rounded-full border-2 border-background bg-indigo-600"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center gap-2">
            {entry.previousStatus ? (
              <>
                <StatusBadge status={entry.previousStatus} />
                <ArrowRight
                  className="size-3.5 text-muted-foreground"
                  aria-hidden="true"
                />
                <StatusBadge status={entry.newStatus} />
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                  <History className="size-3.5" aria-hidden="true" />
                  Initial status:
                </span>
                <StatusBadge status={entry.newStatus} />
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatDateTime(entry.changedAt)}
          </p>
          {entry.note && (
            <p className="mt-1 text-xs text-foreground/80">{entry.note}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
