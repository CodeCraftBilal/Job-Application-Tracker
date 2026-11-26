import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { folderSchema } from "@/lib/validations/folder";
import { createFolder, getUserFolders } from "@/lib/services/folder.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const folders = await getUserFolders(user.id);
  return NextResponse.json({ folders });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = folderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid folder payload" },
        { status: 400 }
      );
    }

    const folder = await createFolder(user.id, parsed.data);
    return NextResponse.json({ folder }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create folder";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
