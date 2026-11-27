import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { confirmResumeUploadSchema } from "@/lib/validations/resume";
import {
  confirmResumeUpload,
  listUserResumes,
} from "@/lib/services/resume.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const resumes = await listUserResumes(user.id);
  return NextResponse.json({ resumes });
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

    const resume = await confirmResumeUpload(user.id, parsed.data);
    return NextResponse.json({ resume }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to register resume";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
