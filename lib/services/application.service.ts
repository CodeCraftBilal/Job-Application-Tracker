import "server-only";
import {
  ApplicationStatus,
  CustomFieldType,
  EmploymentType,
  Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { mapCustomField, getUserCustomFields } from "@/lib/services/custom-field.service";
import {
  validateCustomFieldValues,
  type ApplicationFormValues,
} from "@/lib/validations/application";
import type {
  CustomFieldDTO,
  CustomFieldInputValue,
  CustomFieldValueDTO,
  JobApplicationDetailDTO,
  JobApplicationSummaryDTO,
  PaginatedApplicationsResult,
} from "@/types";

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

export function mapApplicationSummary(app: {
  id: string;
  folderId: string | null;
  folder: { id: string; name: string; color: string; icon: string } | null;
  resumeId: string | null;
  resume: { id: string; fileName: string; fileSize: number; createdAt: Date } | null;
  jobTitle: string;
  companyName: string;
  jobPostUrl: string | null;
  applicationDate: Date;
  status: ApplicationStatus;
  companyWebsite: string | null;
  location: string | null;
  salary: Prisma.Decimal | null;
  salaryCurrency: string;
  employmentType: EmploymentType | null;
  contactPerson: string | null;
  contactEmail: string | null;
  interviewDate: Date | null;
  followUpDate: Date | null;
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
    jobPostUrl: app.jobPostUrl,
    applicationDate: app.applicationDate.toISOString(),
    status: app.status,
    companyWebsite: app.companyWebsite,
    location: app.location,
    salary: app.salary ? Number(app.salary) : null,
    salaryCurrency: app.salaryCurrency,
    employmentType: app.employmentType,
    contactPerson: app.contactPerson,
    contactEmail: app.contactEmail,
    interviewDate: app.interviewDate ? app.interviewDate.toISOString() : null,
    followUpDate: app.followUpDate ? app.followUpDate.toISOString() : null,
    createdAt: app.createdAt.toISOString(),
    updatedAt: app.updatedAt.toISOString(),
  };
}

function extractCustomFieldValue(
  type: CustomFieldType,
  row: {
    valueText: string | null;
    valueNumber: Prisma.Decimal | null;
    valueBoolean: boolean | null;
    valueDate: Date | null;
    valueJson: unknown;
  }
): CustomFieldInputValue {
  switch (type) {
    case CustomFieldType.NUMBER:
    case CustomFieldType.CURRENCY:
      return row.valueNumber !== null ? Number(row.valueNumber) : null;
    case CustomFieldType.CHECKBOX:
      return row.valueBoolean ?? false;
    case CustomFieldType.DATE:
    case CustomFieldType.DATETIME:
      return row.valueDate ? row.valueDate.toISOString() : null;
    case CustomFieldType.MULTI_SELECT:
      return Array.isArray(row.valueJson)
        ? row.valueJson.map((v) => String(v))
        : [];
    default:
      return row.valueText ?? null;
  }
}

function buildCustomFieldValueColumns(
  field: CustomFieldDTO,
  value: CustomFieldInputValue
) {
  const base = {
    valueText: null as string | null,
    valueNumber: null as Prisma.Decimal | null,
    valueBoolean: null as boolean | null,
    valueDate: null as Date | null,
    valueJson: Prisma.JsonNull as typeof Prisma.JsonNull | Prisma.InputJsonValue,
  };

  if (value === null || value === undefined) {
    return base;
  }

  switch (field.type) {
    case CustomFieldType.NUMBER:
    case CustomFieldType.CURRENCY:
      return {
        ...base,
        valueNumber: new Prisma.Decimal(Number(value)),
      };
    case CustomFieldType.CHECKBOX:
      return {
        ...base,
        valueBoolean: Boolean(value),
      };
    case CustomFieldType.DATE:
    case CustomFieldType.DATETIME:
      return {
        ...base,
        valueDate: new Date(String(value)),
      };
    case CustomFieldType.MULTI_SELECT:
      return {
        ...base,
        valueJson: Array.isArray(value) ? value : [],
      };
    default:
      return {
        ...base,
        valueText: String(value),
      };
  }
}

export async function listApplications(
  userId: string,
  query: ListApplicationsQuery
): Promise<PaginatedApplicationsResult> {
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

  if (query.status && query.status !== "ALL") {
    where.status = query.status;
  }

  if (query.employmentType && query.employmentType !== "ALL") {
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
  const app = await prisma.jobApplication.findFirst({
    where: { id: applicationId, userId },
    include: {
      folder: {
        select: { id: true, name: true, color: true, icon: true },
      },
      resume: {
        select: { id: true, fileName: true, fileSize: true, createdAt: true },
      },
      customFieldValues: {
        include: {
          customField: true,
        },
        orderBy: {
          customField: { order: "asc" },
        },
      },
      statusHistory: {
        orderBy: { changedAt: "desc" },
      },
    },
  });

  if (!app) return null;

  const customFieldValues: CustomFieldValueDTO[] = app.customFieldValues.map(
    (entry) => ({
      id: entry.id,
      customFieldId: entry.customFieldId,
      customField: mapCustomField(entry.customField),
      value: extractCustomFieldValue(entry.customField.type, entry),
    })
  );

  return {
    ...mapApplicationSummary(app),
    jobDescription: app.jobDescription,
    notes: app.notes,
    customFieldValues,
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

  const customFields = await getUserCustomFields(userId);
  const validation = validateCustomFieldValues(
    customFields,
    data.customValues ?? {}
  );
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || "Invalid custom field value");
  }

  const created = await prisma.$transaction(async (tx) => {
    const app = await tx.jobApplication.create({
      data: {
        userId,
        folderId: data.folderId ?? null,
        resumeId: data.resumeId ?? null,
        jobTitle: data.jobTitle,
        companyName: data.companyName,
        jobPostUrl: data.jobPostUrl ?? null,
        applicationDate: new Date(data.applicationDate),
        status: data.status,
        jobDescription: data.jobDescription ?? null,
        companyWebsite: data.companyWebsite ?? null,
        location: data.location ?? null,
        salary:
          data.salary !== null && data.salary !== undefined
            ? new Prisma.Decimal(data.salary)
            : null,
        salaryCurrency: data.salaryCurrency ?? "USD",
        employmentType: data.employmentType ?? null,
        notes: data.notes ?? null,
        contactPerson: data.contactPerson ?? null,
        contactEmail: data.contactEmail ?? null,
        interviewDate: data.interviewDate ? new Date(data.interviewDate) : null,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: app.id,
        previousStatus: null,
        newStatus: data.status,
        note: "Application created",
      },
    });

    for (const field of customFields) {
      const value = validation.normalized[field.id];
      if (
        value === null ||
        value === undefined ||
        (Array.isArray(value) && value.length === 0)
      ) {
        if (field.type !== CustomFieldType.CHECKBOX) continue;
      }

      const cols = buildCustomFieldValueColumns(field, value);
      await tx.customFieldValue.create({
        data: {
          applicationId: app.id,
          customFieldId: field.id,
          ...cols,
        },
      });
    }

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

  const customFields = await getUserCustomFields(userId);
  const validation = validateCustomFieldValues(
    customFields,
    data.customValues ?? {}
  );
  if (!validation.valid) {
    const firstError = Object.values(validation.errors)[0];
    throw new Error(firstError || "Invalid custom field value");
  }

  await prisma.$transaction(async (tx) => {
    await tx.jobApplication.update({
      where: { id: applicationId },
      data: {
        folderId: data.folderId ?? null,
        resumeId: data.resumeId ?? null,
        jobTitle: data.jobTitle,
        companyName: data.companyName,
        jobPostUrl: data.jobPostUrl ?? null,
        applicationDate: new Date(data.applicationDate),
        status: data.status,
        jobDescription: data.jobDescription ?? null,
        companyWebsite: data.companyWebsite ?? null,
        location: data.location ?? null,
        salary:
          data.salary !== null && data.salary !== undefined
            ? new Prisma.Decimal(data.salary)
            : null,
        salaryCurrency: data.salaryCurrency ?? "USD",
        employmentType: data.employmentType ?? null,
        notes: data.notes ?? null,
        contactPerson: data.contactPerson ?? null,
        contactEmail: data.contactEmail ?? null,
        interviewDate: data.interviewDate ? new Date(data.interviewDate) : null,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : null,
      },
    });

    if (existing.status !== data.status) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          previousStatus: existing.status,
          newStatus: data.status,
        },
      });
    }

    for (const field of customFields) {
      const value = validation.normalized[field.id];
      const isEmpty =
        value === null ||
        value === undefined ||
        (Array.isArray(value) && value.length === 0);

      if (isEmpty && field.type !== CustomFieldType.CHECKBOX) {
        await tx.customFieldValue.deleteMany({
          where: { applicationId, customFieldId: field.id },
        });
        continue;
      }

      const cols = buildCustomFieldValueColumns(field, value);
      await tx.customFieldValue.upsert({
        where: {
          applicationId_customFieldId: {
            applicationId,
            customFieldId: field.id,
          },
        },
        update: cols,
        create: {
          applicationId,
          customFieldId: field.id,
          ...cols,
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

  const updated = await prisma.$transaction(async (tx) => {
    const app = await tx.jobApplication.update({
      where: { id: applicationId },
      data: { status },
      include: {
        folder: {
          select: { id: true, name: true, color: true, icon: true },
        },
        resume: {
          select: { id: true, fileName: true, fileSize: true, createdAt: true },
        },
      },
    });

    if (existing.status !== status) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId,
          previousStatus: existing.status,
          newStatus: status,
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
