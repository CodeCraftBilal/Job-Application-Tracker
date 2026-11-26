import { NextResponse } from "next/server";
import type { ApplicationStatus, EmploymentType } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { applicationSchema } from "@/lib/validations/application";
import {
  createApplication,
  listApplications,
} from "@/lib/services/application.service";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const result = await listApplications(user.id, {
    search: searchParams.get("search") ?? undefined,
    folderId: searchParams.get("folderId") ?? undefined,
    status: (searchParams.get("status") as ApplicationStatus | "ALL") ?? "ALL",
    employmentType:
      (searchParams.get("employmentType") as EmploymentType | "ALL") ?? "ALL",
    dateFrom: searchParams.get("dateFrom") ?? undefined,
    dateTo: searchParams.get("dateTo") ?? undefined,
    sortBy:
      (searchParams.get("sortBy") as
        | "newest"
        | "oldest"
        | "company"
        | "title"
        | "status") ?? "newest",
    page: Number(searchParams.get("page") ?? "1") || 1,
    pageSize: Number(searchParams.get("pageSize") ?? "12") || 12,
  });

  return NextResponse.json(result);
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = applicationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid application payload",
        },
        { status: 400 }
      );
    }

    const application = await createApplication(user.id, parsed.data);
    return NextResponse.json({ application }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create application";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
