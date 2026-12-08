import "server-only";
import {
  ApplicationStatus,
  EmploymentType,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ApplicationFormValues } from "@/lib/validations/application";
import type {
  JobApplicationDetailDTO,
  JobApplicationSummaryDTO,
  PaginatedApplicationsResult,
} from "@/types";

export const STALE_NO_RESPONSE_AFTER_DAYS = 14;
export const AUTO_REJECT_AFTER_DAYS = STALE_NO_RESPONSE_AFTER_DAYS;
const STALE_NO_RESPONSE_MS = STALE_NO_RESPONSE_AFTER_DAYS * 24 * 60 * 60 * 1000;

const STALE_ELIGIBLE_STATUSES: ApplicationStatus[] = [
  ApplicationStatus.APPLIED,
  ApplicationStatus.INTERVIEWING,
];

export interface ListApplicationsQuery {
  search?: string;
  folderId?: string;
  status?: ApplicationStatus | "ALL";
  employmentType?: EmploymentType | "ALL";
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "newest" | "oldest" | "company" | "title" | "status";
  page?: number;
  pageSize?: number;
}

export async function markStaleApplicationsNoResponse(
  userId?: string
): Promise<number> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - STALE_NO_RESPONSE_MS);

  return prisma.$transaction(
    async (tx) => {
      // Lock the stale rows so a concurrent status change can't slip in between
      // selecting and updating. Postgres re-checks the WHERE clause on rows that
      // were modified concurrently, and SKIP LOCKED avoids blocking page loads.
      const staleApps = await tx.$queryRaw<
        Array<{ id: string; status: ApplicationStatus }>
      >`
        SELECT "id", "status"
        FROM "JobApplication"
        WHERE "status"::text IN (${Prisma.join(STALE_ELIGIBLE_STATUSES)})
          AND "statusUpdatedAt" <= ${cutoff}
          ${userId ? Prisma.sql`AND "userId" = ${userId}` : Prisma.empty}
        FOR UPDATE SKIP LOCKED
      `;

      if (staleApps.length === 0) {
        return 0;
      }

      await tx.jobApplication.updateMany({
        where: { id: { in: staleApps.map((app) => app.id) } },
        data: {
          status: ApplicationStatus.NO_RESPONSE,
          statusUpdatedAt: now,
        },
      });

      await tx.applicationStatusHistory.createMany({
        data: staleApps.map((app) => ({
          applicationId: app.id,
          previousStatus: app.status,
          newStatus: ApplicationStatus.NO_RESPONSE,
          changedAt: now,
          note: `Automatically marked as No Response after ${STALE_NO_RESPONSE_AFTER_DAYS} days without a status update`,
        })),
      });

      return staleApps.length;
    },
    { timeout: 20_000 }
  );
}

export const autoRejectStaleApplications = markStaleApplicationsNoResponse;

export function mapApplicationSummary(app: {
  id: string;
  folderId: string | null;
  folder: { id: string; name: string; color: string; icon: string } | null;
  resumeId: string | null;
  resume: { id: string; fileName: string; fileSize: number; createdAt: Date } | null;
  jobTitle: string;
  companyName: string;
  status: ApplicationStatus;
  statusUpdatedAt: Date;
  applicationDate: Date;
  employmentType: EmploymentType;
  location: string | null;
  jobPostUrl: string | null;
  companyWebsite: string | null;
  contactEmail: string | null;
  jobDescription: string | null;
  notes: string | null;
  coverLetter: string | null;
  createdAt: Date;
  updatedAt: Date;
}): JobApplicationSummaryDTO {
  return {
    id: app.id,
    folderId: app.folderId,
    folder: app.folder,
    resumeId: app.resumeId,
    resume: app.resume
      ? {
        id: app.resume.id,
        fileName: app.resume.fileName,
        fileSize: app.resume.fileSize,
        createdAt: app.resume.createdAt.toISOString(),
      }
      : null,
    jobTitle: app.jobTitle,
    companyName: app.companyName,
    status: app.status,
    statusUpdatedAt: app.statusUpdatedAt.toISOString(),
    applicationDate: app.applicationDate.toISOString(),
    employmentType: app.employmentType,
    location: app.location,
    jobPostUrl: app.jobPostUrl,
    companyWebsite: app.companyWebsite,
    contactEmail: app.contactEmail,
    jobDescription: app.jobDescription,
    notes: app.notes,
    coverLetter: app.coverLetter,
    createdAt: app.createdAt.toISOString(),
    updatedAt: app.updatedAt.toISOString(),
  };
}

export async function listApplications(
  userId: string,
  query: ListApplicationsQuery
): Promise<PaginatedApplicationsResult> {
  await markStaleApplicationsNoResponse(userId);

  const page = Math.max(1, query.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, query.pageSize ?? 12));

  const where: Prisma.JobApplicationWhereInput = { userId };

  if (query.search?.trim()) {
    const term = query.search.trim();
    where.OR = [
      { jobTitle: { contains: term, mode: "insensitive" } },
      { companyName: { contains: term, mode: "insensitive" } },
      { location: { contains: term, mode: "insensitive" } },
    ];
  }

  if (query.folderId === "uncategorized") {
    where.folderId = null;
  } else if (query.folderId && query.folderId !== "ALL") {
    where.folderId = query.folderId;
  }

  const validStatuses = Object.values(ApplicationStatus) as string[];
  if (
    query.status &&
    query.status !== "ALL" &&
    validStatuses.includes(query.status)
  ) {
    where.status = query.status;
  }

  const validTypes = Object.values(EmploymentType) as string[];
  if (
    query.employmentType &&
    query.employmentType !== "ALL" &&
    validTypes.includes(query.employmentType)
  ) {
    where.employmentType = query.employmentType;
  }

  if (query.dateFrom || query.dateTo) {
    where.applicationDate = {};
    if (query.dateFrom && !Number.isNaN(Date.parse(query.dateFrom))) {
      where.applicationDate.gte = new Date(query.dateFrom);
    }
    if (query.dateTo && !Number.isNaN(Date.parse(query.dateTo))) {
      const end = new Date(query.dateTo);
      end.setHours(23, 59, 59, 999);
      where.applicationDate.lte = end;
    }
  }

  let orderBy: Prisma.JobApplicationOrderByWithRelationInput[] = [
    { applicationDate: "desc" },
    { createdAt: "desc" },
  ];

  switch (query.sortBy) {
    case "oldest":
      orderBy = [{ applicationDate: "asc" }, { createdAt: "asc" }];
      break;
    case "company":
      orderBy = [{ companyName: "asc" }, { applicationDate: "desc" }];
      break;
    case "title":
      orderBy = [{ jobTitle: "asc" }, { applicationDate: "desc" }];
      break;
    case "status":
      orderBy = [{ status: "asc" }, { applicationDate: "desc" }];
      break;
  }

  const [total, items] = await prisma.$transaction([
    prisma.jobApplication.count({ where }),
    prisma.jobApplication.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        folder: {
          select: { id: true, name: true, color: true, icon: true },
        },
        resume: {
          select: { id: true, fileName: true, fileSize: true, createdAt: true },
        },
      },
    }),
  ]);

  return {
    items: items.map(mapApplicationSummary),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getApplicationById(
  userId: string,
  applicationId: string
): Promise<JobApplicationDetailDTO | null> {
  await markStaleApplicationsNoResponse(userId);

  const app = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
    include: {
      folder: {
        select: { id: true, name: true, color: true, icon: true },
      },
      resume: {
        select: { id: true, fileName: true, fileSize: true, createdAt: true },
      },
      statusHistory: {
        orderBy: { changedAt: "desc" },
      },
    },
  });

  if (!app) return null;

  return {
    ...mapApplicationSummary(app),
    statusHistory: app.statusHistory.map((item) => ({
      id: item.id,
      previousStatus: item.previousStatus,
      newStatus: item.newStatus,
      changedAt: item.changedAt.toISOString(),
      note: item.note,
    })),
  };
}

export async function createApplication(
  userId: string,
  data: ApplicationFormValues
): Promise<JobApplicationDetailDTO> {
  if (data.folderId) {
    const folder = await prisma.folder.findFirst({
      where: { id: data.folderId, userId },
    });
    if (!folder) {
      throw new Error("Selected folder not found");
    }
  }

  if (data.resumeId) {
    const resume = await prisma.resume.findFirst({
      where: { id: data.resumeId, userId },
    });
    if (!resume) {
      throw new Error("Selected resume not found");
    }
  }

  const now = new Date();

  const created = await prisma.$transaction(async (tx) => {
    const app = await tx.jobApplication.create({
      data: {
        userId,
        folderId: data.folderId ?? null,
        resumeId: data.resumeId ?? null,
        jobTitle: data.jobTitle,
        companyName: data.companyName,
        status: data.status,
        statusUpdatedAt: now,
        applicationDate: new Date(data.applicationDate),
        employmentType: data.employmentType,
        location: data.location ?? null,
        jobPostUrl: data.jobPostUrl ?? null,
        companyWebsite: data.companyWebsite ?? null,
        contactEmail: data.contactEmail ?? null,
        jobDescription: data.jobDescription ?? null,
        notes: data.notes ?? null,
        coverLetter: data.coverLetter ?? null,
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        previousStatus: null,
        newStatus: data.status,
        changedAt: now,
        note: "Application created",
      },
    });

    return app;
  });

  const detail = await getApplicationById(userId, created.id);
  if (!detail) {
    throw new Error("Failed to load created application");
  }
  return detail;
}

export async function updateApplication(
  userId: string,
  applicationId: string,
  data: ApplicationFormValues
): Promise<JobApplicationDetailDTO> {
  const existing = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });
  if (!existing) {
    throw new Error("Application not found");
  }

  if (data.folderId) {
    const folder = await prisma.folder.findFirst({
      where: { id: data.folderId, userId },
    });
    if (!folder) {
      throw new Error("Selected folder not found");
    }
  }

  if (data.resumeId) {
    const resume = await prisma.resume.findFirst({
      where: { id: data.resumeId, userId },
    });
    if (!resume) {
      throw new Error("Selected resume not found");
    }
  }

  const statusChanged = existing.status !== data.status;
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.jobApplication.update({
      where: { id: applicationId },
      data: {
        folderId: data.folderId ?? null,
        resumeId: data.resumeId ?? null,
        jobTitle: data.jobTitle,
        companyName: data.companyName,
        status: data.status,
        ...(statusChanged ? { statusUpdatedAt: now } : {}),
        applicationDate: new Date(data.applicationDate),
        employmentType: data.employmentType,
        location: data.location ?? null,
        jobPostUrl: data.jobPostUrl ?? null,
        companyWebsite: data.companyWebsite ?? null,
        contactEmail: data.contactEmail ?? null,
        jobDescription: data.jobDescription ?? null,
        notes: data.notes ?? null,
        coverLetter: data.coverLetter ?? null,
      },
    });

    if (statusChanged) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          previousStatus: existing.status,
          newStatus: data.status,
          changedAt: now,
        },
      });
    }
  });

  const detail = await getApplicationById(userId, applicationId);
  if (!detail) {
    throw new Error("Failed to load updated application");
  }
  return detail;
}

export async function updateApplicationStatus(
  userId: string,
  applicationId: string,
  status: ApplicationStatus,
  note?: string | null
): Promise<JobApplicationSummaryDTO> {
  const existing = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });
  if (!existing) {
    throw new Error("Application not found");
  }

  const statusChanged = existing.status !== status;
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const app = await tx.jobApplication.update({
      where: { id: applicationId },
      data: {
        status,
        ...(statusChanged ? { statusUpdatedAt: now } : {}),
      },
      include: {
        folder: {
          select: { id: true, name: true, color: true, icon: true },
        },
        resume: {
          select: { id: true, fileName: true, fileSize: true, createdAt: true },
        },
      },
    });

    if (statusChanged) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          previousStatus: existing.status,
          newStatus: status,
          changedAt: now,
          note: note ?? null,
        },
      });
    }

    return app;
  });

  return mapApplicationSummary(updated);
}

export async function moveApplicationToFolder(
  userId: string,
  applicationId: string,
  folderId: string | null
): Promise<JobApplicationSummaryDTO> {
  const existing = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });
  if (!existing) {
    throw new Error("Application not found");
  }

  if (folderId) {
    const folder = await prisma.folder.findFirst({
      where: { id: folderId, userId },
    });
    if (!folder) {
      throw new Error("Folder not found");
    }
  }

  const updated = await prisma.jobApplication.update({
    where: { id: applicationId },
    data: { folderId },
    include: {
      folder: {
        select: { id: true, name: true, color: true, icon: true },
      },
      resume: {
        select: { id: true, fileName: true, fileSize: true, createdAt: true },
      },
    },
  });

  return mapApplicationSummary(updated);
}

export async function deleteApplication(
  userId: string,
  applicationId: string
): Promise<void> {
  const existing = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
  });
  if (!existing) {
    throw new Error("Application not found");
  }

  await prisma.jobApplication.delete({
    where: { id: applicationId },
  });
}
