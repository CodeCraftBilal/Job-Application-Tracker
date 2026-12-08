import type { ApplicationStatus, EmploymentType } from "@prisma/client";

export type StatusColorKey = "gray" | "yellow" | "blue" | "emerald" | "red";

export type StatusCategory =
  | "neutral"
  | "submitted"
  | "progress"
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
  APPLIED: {
    value: "APPLIED",
    label: "Applied",
    color: "yellow",
    category: "submitted",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70",
    dotClass: "bg-amber-500 dark:bg-amber-400",
    chartColor: "#f59e0b",
    order: 1,
  },
  INTERVIEWING: {
    value: "INTERVIEWING",
    label: "Interviewing",
    color: "blue",
    category: "progress",
    badgeClass:
      "bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/70",
    dotClass: "bg-blue-500 dark:bg-blue-400",
    chartColor: "#3b82f6",
    order: 2,
  },
  REJECTED: {
    value: "REJECTED",
    label: "Rejected",
    color: "red",
    category: "closed",
    badgeClass:
      "bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/70",
    dotClass: "bg-red-500 dark:bg-red-400",
    chartColor: "#ef4444",
    order: 3,
  },
  SELECTED: {
    value: "SELECTED",
    label: "Selected",
    color: "emerald",
    category: "outcome",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70",
    dotClass: "bg-emerald-500 dark:bg-emerald-400",
    chartColor: "#10b981",
    order: 4,
  },
  NO_RESPONSE: {
    value: "NO_RESPONSE",
    label: "No Response",
    color: "gray",
    category: "closed",
    badgeClass:
      "bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800/80 dark:text-zinc-300 dark:border-zinc-700",
    dotClass: "bg-zinc-500 dark:bg-zinc-400",
    chartColor: "#71717a",
    order: 5,
  },
};

export const APPLICATION_STATUS_LIST: ApplicationStatusMeta[] = Object.values(
  APPLICATION_STATUS_CONFIG
).sort((a, b) => a.order - b.order);

export function getStatusMeta(
  status: ApplicationStatus
): ApplicationStatusMeta {
  return APPLICATION_STATUS_CONFIG[status] ?? APPLICATION_STATUS_CONFIG.APPLIED;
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
