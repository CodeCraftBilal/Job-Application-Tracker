import { Suspense } from "react";
import type { Metadata } from "next";
import { requireCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserFolders } from "@/lib/services/folder.service";
import { FolderManager } from "@/components/folders/folder-manager";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Folders",
  robots: { index: false, follow: false },
};

function FoldersSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

async function FoldersContent() {
  const user = await requireCurrentUser();
  const [folders, uncategorizedCount] = await Promise.all([
    getUserFolders(user.id),
    prisma.jobApplication.count({
      where: { userId: user.id, folderId: null },
    }),
  ]);

  return (
    <FolderManager folders={folders} uncategorizedCount={uncategorizedCount} />
  );
}

export default function FoldersPage() {
  return (
    <Suspense fallback={<FoldersSkeleton />}>
      <FoldersContent />
    </Suspense>
  );
}
