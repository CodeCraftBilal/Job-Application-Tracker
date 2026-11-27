import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireCurrentUser } from "@/lib/auth";
import { getApplicationById } from "@/lib/services/application.service";
import { getUserCustomFields } from "@/lib/services/custom-field.service";
import { getUserFolders } from "@/lib/services/folder.service";
import { listUserResumes } from "@/lib/services/resume.service";
import { ApplicationDetails } from "@/components/applications/application-details";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Application Details",
  robots: { index: false, follow: false },
};

function ApplicationDetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-96 rounded-xl lg:col-span-2" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}

async function ApplicationDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  const { id } = await params;

  const [application, folders, customFields, resumes] = await Promise.all([
    getApplicationById(user.id, id),
    getUserFolders(user.id),
    getUserCustomFields(user.id),
    listUserResumes(user.id),
  ]);

  if (!application) {
    notFound();
  }

  return (
    <ApplicationDetails
      initialApplication={application}
      folders={folders}
      customFields={customFields}
      initialResumes={resumes}
    />
  );
}

export default function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<ApplicationDetailSkeleton />}>
      <ApplicationDetailContent params={params} />
    </Suspense>
  );
}
