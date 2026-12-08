import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { markStaleApplicationsNoResponse } from "@/lib/services/application.service";

function isValidCronRequest(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization");
  if (!cronSecret || !authHeader) return false;

  const expected = Buffer.from(`Bearer ${cronSecret}`);
  const received = Buffer.from(authHeader);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
}

// Vercel Cron calls this with GET + `Authorization: Bearer $CRON_SECRET` (see vercel.json).
// Marks stale applications as NO_RESPONSE; a signed-in user without the secret can only update their own.
export async function GET(request: Request) {
  if (isValidCronRequest(request)) {
    const updatedCount = await markStaleApplicationsNoResponse();
    return NextResponse.json({ success: true, updatedCount });
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const updatedCount = await markStaleApplicationsNoResponse(user.id);
  return NextResponse.json({ success: true, updatedCount });
}
