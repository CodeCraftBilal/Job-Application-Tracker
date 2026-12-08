import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getResumeSignedDownloadUrl,
  ResumeStorageError,
} from "@/lib/services/resume.service";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const { searchParams } = new URL(request.url);
    const download = searchParams.get("download") === "1";
    const shouldRedirect = searchParams.get("redirect") === "1";

    const result = await getResumeSignedDownloadUrl(user.id, id, download);
    if (shouldRedirect) {
      return NextResponse.redirect(result.url);
    }

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ResumeStorageError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.statusCode }
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to access resume";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
