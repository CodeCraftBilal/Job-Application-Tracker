import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { autoRejectStaleApplications } from "@/lib/services/application.service";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");

  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    const updatedCount = await autoRejectStaleApplications();
    return NextResponse.json({ success: true, updatedCount });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const updatedCount = await autoRejectStaleApplications(user.id);
  return NextResponse.json({ success: true, updatedCount });
}

export async function POST(request: Request) {
  return GET(request);
}
