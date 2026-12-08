import { Suspense } from "react";
import type { Metadata } from "next";
import { requireCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserResumesWithStorage } from "@/lib/services/resume.service";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false, follow: false },
};

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-36" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-60 rounded-xl" />
        <Skeleton className="h-60 rounded-xl" />
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  );
}

async function SettingsContent() {
  const user = await requireCurrentUser();
  const [applicationsCount, foldersCount, resumeData] = await Promise.all([
    prisma.jobApplication.count({ where: { userId: user.id } }),
    prisma.folder.count({ where: { userId: user.id } }),
    getUserResumesWithStorage(user.id),
  ]);

  return (
    <SettingsPanel
      user={user}
      stats={{ applicationsCount, foldersCount }}
      initialResumes={resumeData.resumes}
      initialStorage={resumeData.storage}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
