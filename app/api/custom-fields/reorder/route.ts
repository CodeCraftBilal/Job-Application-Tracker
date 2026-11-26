import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { reorderCustomFieldsSchema } from "@/lib/validations/custom-field";
import { reorderCustomFields } from "@/lib/services/custom-field.service";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = reorderCustomFieldsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reorder payload" },
        { status: 400 }
      );
    }

    const fields = await reorderCustomFields(user.id, parsed.data.orderedIds);
    return NextResponse.json({ fields });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to reorder custom fields";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
