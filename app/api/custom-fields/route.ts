import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { customFieldSchema } from "@/lib/validations/custom-field";
import {
  createCustomField,
  getUserCustomFields,
} from "@/lib/services/custom-field.service";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const fields = await getUserCustomFields(user.id);
  return NextResponse.json({ fields });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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

    const field = await createCustomField(user.id, parsed.data);
    return NextResponse.json({ field }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create custom field";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
