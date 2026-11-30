import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FolderIcon } from "@/components/layout/folder-icon";
import type { FolderDTO } from "@/types";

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
