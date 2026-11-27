import type {
  ApplicationStatus,
  CustomFieldType,
  EmploymentType,
} from "@prisma/client";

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

export interface CustomFieldDTO {
  id: string;
  name: string;
  type: CustomFieldType;
  options: string[];
  isRequired: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type CustomFieldInputValue = string | number | boolean | string[] | null;

export interface CustomFieldValueDTO {
  id: string;
  customFieldId: string;
  customField: CustomFieldDTO;
  value: CustomFieldInputValue;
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
  jobPostUrl: string | null;
  applicationDate: string;
  status: ApplicationStatus;
  companyWebsite: string | null;
  location: string | null;
  salary: number | null;
  salaryCurrency: string;
  employmentType: EmploymentType | null;
  contactPerson: string | null;
  contactEmail: string | null;
  interviewDate: string | null;
  followUpDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobApplicationDetailDTO extends JobApplicationSummaryDTO {
  jobDescription: string | null;
  notes: string | null;
  customFieldValues: CustomFieldValueDTO[];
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
    saved: number;
    applied: number;
    underReview: number;
    interviewing: number;
    offersReceived: number;
    rejected: number;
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
  upcomingInterviews: JobApplicationSummaryDTO[];
  upcomingFollowUps: JobApplicationSummaryDTO[];
}
