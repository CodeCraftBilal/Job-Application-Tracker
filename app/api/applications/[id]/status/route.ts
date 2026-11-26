import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { applicationStatusUpdateSchema } from "@/lib/validations/application";
import { updateApplicationStatus } from "@/lib/services/application.service";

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
    const parsed = applicationStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status payload" },
        { status: 400 }
      );
    }

    const application = await updateApplicationStatus(
      user.id,
      id,
      parsed.data.status,
      parsed.data.note
    );
    return NextResponse.json({ application });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update status";
    const status = message.includes("not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
