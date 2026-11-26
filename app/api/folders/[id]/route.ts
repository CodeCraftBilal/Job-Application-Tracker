import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { deleteFolderSchema, folderSchema } from "@/lib/validations/folder";
import { deleteFolder, updateFolder } from "@/lib/services/folder.service";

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
    const parsed = folderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid folder payload" },
        { status: 400 }
      );
    }

    const folder = await updateFolder(user.id, id, parsed.data);
    return NextResponse.json({ folder });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update folder";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    let body: unknown = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const parsed = deleteFolderSchema.safeParse(body);
    const targetFolderId = parsed.success ? parsed.data.targetFolderId : null;

    await deleteFolder(user.id, id, targetFolderId);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete folder";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
