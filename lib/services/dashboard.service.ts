import "server-only";
import { ApplicationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { APPLICATION_STATUS_LIST } from "@/lib/config/application-status";
import { mapApplicationSummary } from "@/lib/services/application.service";
import { getUserFolders } from "@/lib/services/folder.service";
import type { DashboardDataDTO } from "@/types";

export async function getDashboardData(
  userId: string
): Promise<DashboardDataDTO> {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    0,
    0,
    0,
    0
  );

  const fourteenDaysAgo = new Date(startOfToday);
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);

  const [
    statusCounts,
    recentApps,
    folders,
    uncategorizedCount,
    upcomingInterviews,
    upcomingFollowUps,
    recentActivityApps,
  ] = await Promise.all([
    prisma.jobApplication.groupBy({
      by: ["status"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.jobApplication.findMany({
      where: { userId },
      orderBy: [{ applicationDate: "desc" }, { createdAt: "desc" }],
      take: 5,
      include: {
        folder: { select: { id: true, name: true, color: true, icon: true } },
        resume: { select: { id: true, fileName: true, fileSize: true, createdAt: true } },
      },
    }),
    getUserFolders(userId),
    prisma.jobApplication.count({
      where: { userId, folderId: null },
    }),
    prisma.jobApplication.findMany({
      where: {
        userId,
        interviewDate: { gte: startOfToday },
        status: {
          notIn: [ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN],
        },
      },
      orderBy: { interviewDate: "asc" },
      take: 5,
      include: {
        folder: { select: { id: true, name: true, color: true, icon: true } },
        resume: { select: { id: true, fileName: true, fileSize: true, createdAt: true } },
      },
    }),
    prisma.jobApplication.findMany({
      where: {
        userId,
        followUpDate: { gte: startOfToday },
        status: {
          notIn: [
            ApplicationStatus.REJECTED,
            ApplicationStatus.WITHDRAWN,
            ApplicationStatus.OFFER_ACCEPTED,
          ],
        },
      },
      orderBy: { followUpDate: "asc" },
      take: 5,
      include: {
        folder: { select: { id: true, name: true, color: true, icon: true } },
        resume: { select: { id: true, fileName: true, fileSize: true, createdAt: true } },
      },
    }),
    prisma.jobApplication.findMany({
      where: {
        userId,
        applicationDate: { gte: fourteenDaysAgo },
      },
      select: { applicationDate: true },
    }),
  ]);

  const countMap = new Map<ApplicationStatus, number>();
  let total = 0;
  for (const row of statusCounts) {
    countMap.set(row.status, row._count._all);
    total += row._count._all;
  }

  const getCount = (...statuses: ApplicationStatus[]) =>
    statuses.reduce((sum, status) => sum + (countMap.get(status) ?? 0), 0);

  const stats = {
    total,
    saved: getCount(ApplicationStatus.SAVED),
    applied: getCount(ApplicationStatus.APPLIED),
    underReview: getCount(
      ApplicationStatus.UNDER_REVIEW,
      ApplicationStatus.SHORTLISTED
    ),
    interviewing: getCount(
      ApplicationStatus.ASSESSMENT,
      ApplicationStatus.INTERVIEW_SCHEDULED,
      ApplicationStatus.INTERVIEWING
    ),
    offersReceived: getCount(
      ApplicationStatus.OFFER_RECEIVED,
      ApplicationStatus.OFFER_ACCEPTED
    ),
    rejected: getCount(ApplicationStatus.REJECTED),
  };

  const statusBreakdown = APPLICATION_STATUS_LIST.map((meta) => ({
    status: meta.value,
    label: meta.label,
    count: countMap.get(meta.value) ?? 0,
    color: meta.chartColor,
  })).filter((entry) => entry.count > 0);

  const activityByDay = new Map<string, number>();
  for (let i = 0; i < 14; i++) {
    const day = new Date(fourteenDaysAgo);
    day.setDate(fourteenDaysAgo.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    activityByDay.set(key, 0);
  }

  for (const item of recentActivityApps) {
    const key = item.applicationDate.toISOString().slice(0, 10);
    if (activityByDay.has(key)) {
      activityByDay.set(key, (activityByDay.get(key) ?? 0) + 1);
    }
  }

  const activityTimeline = Array.from(activityByDay.entries()).map(
    ([date, count]) => {
      const parsed = new Date(`${date}T00:00:00`);
      return {
        date,
        label: new Intl.DateTimeFormat("en-US", {
          month: "short",
          day: "numeric",
        }).format(parsed),
        count,
      };
    }
  );

  return {
    stats,
    statusBreakdown,
    activityTimeline,
    recentApplications: recentApps.map(mapApplicationSummary),
    folderOverview: folders,
    uncategorizedCount,
    upcomingInterviews: upcomingInterviews.map(mapApplicationSummary),
    upcomingFollowUps: upcomingFollowUps.map(mapApplicationSummary),
  };
}
