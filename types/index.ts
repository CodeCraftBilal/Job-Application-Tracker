import type { ApplicationStatus, EmploymentType } from "@prisma/client";

export interface FolderDTO {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
  order: number;
  applicationCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StatusHistoryDTO {
  id: string;
  previousStatus: ApplicationStatus | null;
  newStatus: ApplicationStatus;
  changedAt: string;
  note: string | null;
}

export interface ResumeDTO {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
  applicationCount?: number;
}

export interface UserStorageUsageDTO {
  usedBytes: number;
  quotaBytes: number;
  remainingBytes: number;
  usagePercent: number;
  resumeCount: number;
}

export interface JobApplicationSummaryDTO {
  id: string;
  folderId: string | null;
  folder: {
    id: string;
    name: string;
    color: string;
    icon: string;
  } | null;
  resumeId: string | null;
  resume: {
    id: string;
    fileName: string;
    fileSize: number;
    createdAt: string;
  } | null;
  jobTitle: string;
  companyName: string;
  status: ApplicationStatus;
  statusUpdatedAt: string;
  applicationDate: string;
  employmentType: EmploymentType;
  location: string | null;
  jobPostUrl: string | null;
  companyWebsite: string | null;
  contactEmail: string | null;
  jobDescription: string | null;
  notes: string | null;
  coverLetter: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobApplicationDetailDTO extends JobApplicationSummaryDTO {
  statusHistory: StatusHistoryDTO[];
}

export interface PaginatedApplicationsResult {
  items: JobApplicationSummaryDTO[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface DashboardDataDTO {
  stats: {
    total: number;
    applied: number;
    interviewing: number;
    selected: number;
    rejected: number;
    noResponse: number;
  };
  statusBreakdown: Array<{
    status: ApplicationStatus;
    label: string;
    count: number;
    color: string;
  }>;
  activityTimeline: Array<{
    date: string;
    label: string;
    count: number;
  }>;
  recentApplications: JobApplicationSummaryDTO[];
  folderOverview: FolderDTO[];
  uncategorizedCount: number;
}
