import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { requireCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/services/dashboard.service";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { ApplicationCharts } from "@/components/dashboard/application-charts";
import { RecentApplications } from "@/components/dashboard/recent-applications";
import {
  FolderOverviewCard,
  UpcomingScheduleCards,
} from "@/components/dashboard/dashboard-widgets";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {Array.from({ length: 7 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-80 rounded-xl" />
        <Skeleton className="h-80 rounded-xl" />
      </div>
    </div>
  );
}

async function DashboardContent() {
  const user = await requireCurrentUser();
  const data = await getDashboardData(user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back{user.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time overview of your job search pipeline and upcoming
            milestones.
          </p>
        </div>

        <Button
          asChild
          className="bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Link href="/applications?new=1">
            <Plus className="size-4" />
            <span>Add Application</span>
          </Link>
        </Button>
      </div>

      <StatsCards stats={data.stats} />

      <ApplicationCharts
        statusBreakdown={data.statusBreakdown}
        activityTimeline={data.activityTimeline}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <RecentApplications applications={data.recentApplications} />
        </div>
        <FolderOverviewCard
          folders={data.folderOverview}
          uncategorizedCount={data.uncategorizedCount}
        />
      </div>

      <UpcomingScheduleCards
        interviews={data.upcomingInterviews}
        followUps={data.upcomingFollowUps}
      />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
