"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderPlus, Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FolderIcon } from "@/components/layout/folder-icon";
import { DeleteFolderDialog } from "@/components/folders/delete-folder-dialog";
import { FolderDialog } from "@/components/folders/folder-dialog";
import type { FolderDTO } from "@/types";

interface FolderManagerProps {
  folders: FolderDTO[];
  uncategorizedCount: number;
}

export function FolderManager({
  folders,
  uncategorizedCount,
}: FolderManagerProps) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<FolderDTO | null>(null);
  const [deletingFolder, setDeletingFolder] = useState<FolderDTO | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Folders</h1>
          <p className="text-sm text-muted-foreground">
            Organize your job applications by role type, work arrangement, or
            priority.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingFolder(null);
            setDialogOpen(true);
          }}
          className="bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <FolderPlus className="size-4" />
          <span>New Folder</span>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {folders.map((folder) => (
          <Card key={folder.id} className="justify-between">
            <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg border"
                  style={{ backgroundColor: `${folder.color}18` }}
                >
                  <FolderIcon
                    name={folder.icon}
                    color={folder.color}
                    className="size-5"
                  />
                </div>
                <div className="min-w-0">
                  <CardTitle className="truncate text-base">
                    {folder.name}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {folder.applicationCount}{" "}
                    {folder.applicationCount === 1
                      ? "application"
                      : "applications"}
                  </p>
                </div>
              </div>
              {folder.isDefault && (
                <Badge variant="secondary" className="text-[10px]">
                  Starter
                </Badge>
              )}
            </CardHeader>

            <CardFooter className="justify-between border-t pt-3">
              <Button asChild variant="ghost" size="sm" className="px-2">
                <Link
                  href={`/applications?folderId=${encodeURIComponent(folder.id)}`}
                >
                  <span>View Jobs</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>

              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  aria-label={`Edit ${folder.name}`}
                  onClick={() => {
                    setEditingFolder(folder);
                    setDialogOpen(true);
                  }}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:text-destructive"
                  aria-label={`Delete ${folder.name}`}
                  onClick={() => setDeletingFolder(folder)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </CardFooter>
          </Card>
        ))}

        <Card className="border-dashed justify-between">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg border bg-muted">
                <FolderIcon
                  name="folder"
                  className="size-5 text-muted-foreground"
                />
              </div>
              <div>
                <CardTitle className="text-base">Uncategorized</CardTitle>
                <p className="mt-1 text-xs text-muted-foreground">
                  {uncategorizedCount}{" "}
                  {uncategorizedCount === 1 ? "application" : "applications"}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Fallback bucket for applications without an assigned folder.
          </CardContent>
          <CardFooter className="border-t pt-3">
            <Button asChild variant="ghost" size="sm" className="px-2">
              <Link href="/applications?folderId=uncategorized">
                <span>View Uncategorized</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>

      <FolderDialog
        key={editingFolder?.id ?? (dialogOpen ? "new-open" : "new-closed")}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        folder={editingFolder}
        onSaved={() => router.refresh()}
      />

      <DeleteFolderDialog
        key={deletingFolder?.id ?? "none"}
        folder={deletingFolder}
        otherFolders={folders.filter((f) => f.id !== deletingFolder?.id)}
        onClose={() => setDeletingFolder(null)}
        onDeleted={() => router.refresh()}
      />
    </div>
  );
}
