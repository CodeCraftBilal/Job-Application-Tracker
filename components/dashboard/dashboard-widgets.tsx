import Link from "next/link";
import { ArrowRight, Bell, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FolderIcon } from "@/components/layout/folder-icon";
import { StatusBadge } from "@/components/applications/status-badge";
import { formatDate } from "@/lib/utils";
import type { FolderDTO, JobApplicationSummaryDTO } from "@/types";

export function FolderOverviewCard({
  folders,
  uncategorizedCount,
}: {
  folders: FolderDTO[];
  uncategorizedCount: number;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Folder Overview</CardTitle>
          <CardDescription>Applications grouped by folder</CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/folders">
            <span>Manage</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {folders.map((folder) => (
          <Link
            key={folder.id}
            href={`/applications?folderId=${encodeURIComponent(folder.id)}`}
            className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <FolderIcon
                name={folder.icon}
                color={folder.color}
                className="size-4 shrink-0"
              />
              <span className="truncate font-medium">{folder.name}</span>
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">
              {folder.applicationCount}
            </span>
          </Link>
        ))}

        {uncategorizedCount > 0 && (
          <Link
            href="/applications?folderId=uncategorized"
            className="flex items-center justify-between rounded-lg border border-dashed px-3 py-2 text-sm transition-colors hover:bg-accent"
          >
            <span className="flex items-center gap-2.5 text-muted-foreground">
              <FolderIcon name="folder" className="size-4 shrink-0 opacity-60" />
              <span>Uncategorized</span>
            </span>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">
              {uncategorizedCount}
            </span>
          </Link>
        )}
      </CardContent>
    </Card>
  );
}

export function UpcomingScheduleCards({
  interviews,
  followUps,
}: {
  interviews: JobApplicationSummaryDTO[];
  followUps: JobApplicationSummaryDTO[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock
              className="size-4 text-blue-600 dark:text-blue-400"
              aria-hidden="true"
            />
            <span>Upcoming Interviews</span>
          </CardTitle>
          <CardDescription>
            Scheduled interviews from today onward
          </CardDescription>
        </CardHeader>
        <CardContent>
          {interviews.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No upcoming interviews scheduled.
            </p>
          ) : (
            <div className="divide-y">
              {interviews.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/applications/${app.id}`}
                      className="block truncate text-sm font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {app.jobTitle}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {app.companyName} • {formatDate(app.interviewDate)}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell
              className="size-4 text-amber-600 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>Upcoming Follow-ups</span>
          </CardTitle>
          <CardDescription>
            Planned recruiter check-ins and follow-ups
          </CardDescription>
        </CardHeader>
        <CardContent>
          {followUps.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              No upcoming follow-ups scheduled.
            </p>
          ) : (
            <div className="divide-y">
              {followUps.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <Link
                      href={`/applications/${app.id}`}
                      className="block truncate text-sm font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {app.jobTitle}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {app.companyName} • Follow up{" "}
                      {formatDate(app.followUpDate)}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
