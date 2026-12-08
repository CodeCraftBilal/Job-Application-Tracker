import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  deleteResume,
  ResumeStorageError,
} from "@/lib/services/resume.service";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const storage = await deleteResume(user.id, id);
    return NextResponse.json({ success: true, storage });
  } catch (error) {
    if (error instanceof ResumeStorageError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to delete resume";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
