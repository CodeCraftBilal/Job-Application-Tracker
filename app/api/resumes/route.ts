import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { confirmResumeUploadSchema } from "@/lib/validations/resume";
import {
  confirmResumeUpload,
  getUserResumesWithStorage,
  ResumeStorageError,
} from "@/lib/services/resume.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { resumes, storage } = await getUserResumesWithStorage(user.id);
  return NextResponse.json({ resumes, storage });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = confirmResumeUploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid resume payload" },
        { status: 400 }
      );
    }

    const { resume, storage } = await confirmResumeUpload(user.id, parsed.data);
    return NextResponse.json({ resume, storage }, { status: 201 });
  } catch (error) {
    if (error instanceof ResumeStorageError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to register resume";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
