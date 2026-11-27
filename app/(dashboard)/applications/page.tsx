import { Suspense } from "react";
import type { Metadata } from "next";
import type { ApplicationStatus, EmploymentType } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import { listApplications } from "@/lib/services/application.service";
import { getUserCustomFields } from "@/lib/services/custom-field.service";
import { getUserFolders } from "@/lib/services/folder.service";
import { listUserResumes } from "@/lib/services/resume.service";
import { ApplicationsWorkspace } from "@/components/applications/applications-workspace";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "All Applications",
  robots: { index: false, follow: false },
};

function ApplicationsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="h-28 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}

async function ApplicationsContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireCurrentUser();
  const raw = await searchParams;

  const getParam = (key: string): string => {
    const val = raw[key];
    return Array.isArray(val) ? val[0] ?? "" : val ?? "";
  };

  const search = getParam("search");
  const folderId = getParam("folderId") || "ALL";
  const status = getParam("status") || "ALL";
  const employmentType = getParam("employmentType") || "ALL";
  const dateFrom = getParam("dateFrom");
  const dateTo = getParam("dateTo");
  const sortBy = (getParam("sortBy") || "newest") as
    | "newest"
    | "oldest"
    | "company"
    | "title"
    | "status";
  const page = Math.max(1, Number(getParam("page") || "1") || 1);
  const openCreateInitially = getParam("new") === "1";

  const [result, folders, customFields, resumes] = await Promise.all([
    listApplications(user.id, {
      search: search || undefined,
      folderId,
      status: status as ApplicationStatus | "ALL",
      employmentType: employmentType as EmploymentType | "ALL",
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      sortBy,
      page,
      pageSize: 12,
    }),
    getUserFolders(user.id),
    getUserCustomFields(user.id),
    listUserResumes(user.id),
  ]);

  return (
    <ApplicationsWorkspace
      initialResult={result}
      initialFilters={{
        search,
        folderId,
        status,
        employmentType,
        dateFrom,
        dateTo,
        sortBy,
      }}
      folders={folders}
      customFields={customFields}
      initialResumes={resumes}
      openCreateInitially={openCreateInitially}
    />
  );
}

export default function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense fallback={<ApplicationsSkeleton />}>
      <ApplicationsContent searchParams={searchParams} />
    </Suspense>
  );
}
