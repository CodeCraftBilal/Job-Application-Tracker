import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { StatusBadge } from "@/components/applications/status-badge";
import { FolderIcon } from "@/components/layout/folder-icon";
import { formatDate, sanitizeHttpUrl } from "@/lib/utils";
import type { JobApplicationSummaryDTO } from "@/types";

interface RecentApplicationsProps {
  applications: JobApplicationSummaryDTO[];
}

export function RecentApplications({ applications }: RecentApplicationsProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Recent Applications</CardTitle>
          <CardDescription>
            Your latest tracked roles and current pipeline status
          </CardDescription>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link href="/applications">
            <span>View all</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </CardHeader>

      <CardContent>
        {applications.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm text-muted-foreground">
              No applications recorded yet.
            </p>
            <Button asChild size="sm" className="mt-3">
              <Link href="/applications?new=1">Add your first application</Link>
            </Button>
          </div>
        ) : (
          <div className="divide-y">
            {applications.map((app) => {
              const safeUrl = sanitizeHttpUrl(app.jobPostUrl);
              return (
                <div
                  key={app.id}
                  className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/applications/${app.id}`}
                        className="truncate font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        {app.jobTitle}
                      </Link>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`View job posting for ${app.jobTitle}`}
                          className="text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          <ExternalLink className="size-3.5" />
                        </a>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground/80">
                        {app.companyName}
                      </span>
                      <span>•</span>
                      <span>{formatDate(app.applicationDate)}</span>
                      {app.folder && (
                        <Badge variant="outline" className="gap-1 font-normal">
                          <FolderIcon
                            name={app.folder.icon}
                            color={app.folder.color}
                            className="size-3"
                          />
                          <span>{app.folder.name}</span>
                        </Badge>
                      )}
                    </div>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
