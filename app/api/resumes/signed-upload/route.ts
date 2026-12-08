import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createResumeSignedUploadSchema } from "@/lib/validations/resume";
import {
  createResumeSignedUpload,
  ResumeStorageError,
} from "@/lib/services/resume.service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = createResumeSignedUploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid resume upload request",
        },
        { status: 400 }
      );
    }

    const signedUpload = await createResumeSignedUpload(user.id, parsed.data);
    return NextResponse.json(signedUpload);
  } catch (error) {
    if (error instanceof ResumeStorageError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    const message =
      error instanceof Error
        ? error.message
        : "Failed to create signed upload URL";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
