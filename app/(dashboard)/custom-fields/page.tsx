import { Suspense } from "react";
import type { Metadata } from "next";
import { requireCurrentUser } from "@/lib/auth";
import { getUserCustomFields } from "@/lib/services/custom-field.service";
import { CustomFieldBuilder } from "@/components/custom-fields/custom-field-builder";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Custom Fields",
  robots: { index: false, follow: false },
};

function CustomFieldsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-9 w-40" />
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

async function CustomFieldsContent() {
  const user = await requireCurrentUser();
  const fields = await getUserCustomFields(user.id);

  return <CustomFieldBuilder initialFields={fields} />;
}

export default function CustomFieldsPage() {
  return (
    <Suspense fallback={<CustomFieldsSkeleton />}>
      <CustomFieldsContent />
    </Suspense>
  );
}
