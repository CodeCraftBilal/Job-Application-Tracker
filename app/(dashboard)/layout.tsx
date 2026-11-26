import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { requireCurrentUser } from "@/lib/auth";
import { getUserFolders } from "@/lib/services/folder.service";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

function DashboardShellSkeleton() {
  return (
    <div className="flex min-h-screen w-full bg-muted/25">
      <div className="hidden w-64 border-r bg-card p-4 lg:block">
        <Skeleton className="mb-6 h-8 w-32" />
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-end gap-3 border-b bg-background px-6">
          <Skeleton className="h-8 w-32 rounded-md" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="p-6 space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

async function AuthenticatedDashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireCurrentUser();
  const folders = await getUserFolders(user.id);

  return (
    <DashboardShell folders={folders} user={user}>
      {children}
    </DashboardShell>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardShellSkeleton />}>
      <AuthenticatedDashboardLayout>{children}</AuthenticatedDashboardLayout>
    </Suspense>
  );
}
