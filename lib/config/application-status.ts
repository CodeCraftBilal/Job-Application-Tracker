import type { ApplicationStatus, EmploymentType } from "@prisma/client";

export type StatusColorKey =
  | "gray"
  | "yellow"
  | "green"
  | "blue"
  | "emerald"
  | "red";

export type StatusCategory =
  | "neutral"
  | "submitted"
  | "progress"
  | "scheduled"
  | "outcome"
  | "closed";

export interface ApplicationStatusMeta {
  value: ApplicationStatus;
  label: string;
  color: StatusColorKey;
  category: StatusCategory;
  badgeClass: string;
  dotClass: string;
  chartColor: string;
  order: number;
}

export const APPLICATION_STATUS_CONFIG: Record<
  ApplicationStatus,
  ApplicationStatusMeta
> = {
  SAVED: {
    value: "SAVED",
    label: "Saved",
    color: "gray",
    category: "neutral",
    badgeClass:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700",
    dotClass: "bg-zinc-500 dark:bg-zinc-400",
    chartColor: "#71717a",
    order: 1,
  },
  APPLIED: {
    value: "APPLIED",
    label: "Applied",
    color: "yellow",
    category: "submitted",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    chartColor: "#f59e0b",
    order: 2,
  },
  UNDER_REVIEW: {
    value: "UNDER_REVIEW",
    label: "Under Review",
    color: "green",
    category: "progress",
    badgeClass:
      "bg-green-50 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800/70",
    dotClass: "bg-green-500 dark:bg-green-400",
    chartColor: "#22c55e",
    order: 3,
  },
  SHORTLISTED: {
    value: "SHORTLISTED",
    label: "Shortlisted",
    color: "green",
    category: "progress",
    badgeClass:
      "bg-green-50 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800/70",
    dotClass: "bg-green-500 dark:bg-green-400",
    chartColor: "#16a34a",
    order: 4,
  },
  ASSESSMENT: {
    value: "ASSESSMENT",
    label: "Assessment",
    color: "blue",
    category: "scheduled",
    badgeClass:
      "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
    dotClass: "bg-blue-500 dark:bg-blue-400",
    chartColor: "#3b82f6",
    order: 5,
  },
  INTERVIEW_SCHEDULED: {
    value: "INTERVIEW_SCHEDULED",
    label: "Interview Scheduled",
    color: "blue",
    category: "scheduled",
    badgeClass:
      "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
    dotClass: "bg-blue-500 dark:bg-blue-400",
    chartColor: "#2563eb",
    order: 6,
  },
  INTERVIEWING: {
    value: "INTERVIEWING",
    label: "Interviewing",
    color: "green",
    category: "progress",
    badgeClass:
      "bg-green-50 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800/70",
    dotClass: "bg-green-500 dark:bg-green-400",
    chartColor: "#15803d",
    order: 7,
  },
  OFFER_RECEIVED: {
    value: "OFFER_RECEIVED",
    label: "Offer Received",
    color: "green",
    category: "progress",
    badgeClass:
      "bg-green-50 text-green-800 border-green-200 dark:bg-green-950/60 dark:text-green-300 dark:border-green-800/70",
    dotClass: "bg-green-500 dark:bg-green-400",
    chartColor: "#22c55e",
    order: 8,
  },
  OFFER_ACCEPTED: {
    value: "OFFER_ACCEPTED",
    label: "Offer Accepted",
    color: "emerald",
    category: "outcome",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
    chartColor: "#10b981",
    order: 9,
  },
  REJECTED: {
    value: "REJECTED",
    label: "Rejected / Not Selected",
    color: "red",
    category: "closed",
    badgeClass:
      "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70",
    dotClass: "bg-red-500 dark:bg-red-400",
    chartColor: "#ef4444",
    order: 10,
  },
  WITHDRAWN: {
    value: "WITHDRAWN",
    label: "Withdrawn",
    color: "red",
    category: "closed",
    badgeClass:
      "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70",
    dotClass: "bg-red-500 dark:bg-red-400",
    chartColor: "#dc2626",
    order: 11,
  },
  NO_RESPONSE: {
    value: "NO_RESPONSE",
    label: "No Response",
    color: "gray",
    category: "neutral",
    badgeClass:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700",
    dotClass: "bg-zinc-500 dark:bg-zinc-400",
    chartColor: "#a1a1aa",
    order: 12,
  },
};

export const APPLICATION_STATUS_LIST: ApplicationStatusMeta[] = Object.values(
  APPLICATION_STATUS_CONFIG
).sort((a, b) => a.order - b.order);

export function getStatusMeta(status: ApplicationStatus): ApplicationStatusMeta {
  return APPLICATION_STATUS_CONFIG[status] ?? APPLICATION_STATUS_CONFIG.SAVED;
}

export const EMPLOYMENT_TYPE_OPTIONS: Array<{
  value: EmploymentType;
  label: string;
}> = [
  { value: "FULL_TIME", label: "Full-Time" },
  { value: "PART_TIME", label: "Part-Time" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "CONTRACT", label: "Contract" },
  { value: "FREELANCE", label: "Freelance" },
  { value: "TEMPORARY", label: "Temporary" },
];

export function getEmploymentTypeLabel(
  type: EmploymentType | null | undefined
): string {
  if (!type) return "";
  return (
    EMPLOYMENT_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type
  );
}
