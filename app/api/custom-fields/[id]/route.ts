import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { customFieldSchema } from "@/lib/validations/custom-field";
import {
  deleteCustomField,
  updateCustomField,
} from "@/lib/services/custom-field.service";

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
    const parsed = customFieldSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid custom field payload",
        },
        { status: 400 }
      );
    }

    const field = await updateCustomField(user.id, id, parsed.data);
    return NextResponse.json({ field });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update custom field";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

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
    await deleteCustomField(user.id, id);
    return NextResponse.json({ success: true });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to delete custom field";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
