import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { applicationFolderMoveSchema } from "@/lib/validations/application";
import { moveApplicationToFolder } from "@/lib/services/application.service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = applicationFolderMoveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid folder payload" },
        { status: 400 }
      );
    }

    const application = await moveApplicationToFolder(
      user.id,
      id,
      parsed.data.folderId
    );
    return NextResponse.json({ application });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to move application";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
