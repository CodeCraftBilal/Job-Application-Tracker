import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BriefcaseBusiness, CheckCircle2, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to JobTrack with your Google account.",
  robots: {
    index: false,
    follow: false,
  },
};

const ERROR_MESSAGES: Record<string, string> = {
  OAuthSignin: "Could not start Google sign-in. Please try again.",
  OAuthCallback: "Google sign-in could not be completed. Please try again.",
  OAuthAccountNotLinked:
    "This email is already linked with a different sign-in method.",
  AccessDenied: "Access was denied. Please authorize Google sign-in to continue.",
  Default: "An authentication error occurred. Please try again.",
};

async function LoginCardContent({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const callbackUrl =
    params.callbackUrl && params.callbackUrl.startsWith("/")
      ? params.callbackUrl
      : "/dashboard";

  if (user) {
    redirect(callbackUrl);
  }

  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.Default
    : null;

  return (
    <Card className="w-full max-w-md border-border/80 shadow-lg">
      <CardHeader className="space-y-3 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
          <BriefcaseBusiness className="size-6" />
        </div>
        <div className="space-y-1">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Sign in to JobTrack
          </CardTitle>
          <CardDescription>
            Organize your job applications, interviews, and custom tracking
            fields in one workspace.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <GoogleSignInButton callbackUrl={callbackUrl} />

        <div className="space-y-2.5 rounded-lg bg-muted/50 p-3.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Secured with Google OAuth 2.0 and isolated per-user storage.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>
              Starter folders are automatically prepared on your first sign-in.
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-zinc-50 via-background to-zinc-100/70 px-4 py-12 dark:from-zinc-950 dark:via-background dark:to-zinc-900/40">
      <div className="mb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <span aria-hidden="true">&larr;</span> Back to JobTrack Home
        </Link>
      </div>

      <Suspense
        fallback={
          <Card className="w-full max-w-md p-6">
            <div className="space-y-4">
              <Skeleton className="mx-auto size-12 rounded-xl" />
              <Skeleton className="mx-auto h-7 w-48" />
              <Skeleton className="mx-auto h-4 w-72" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          </Card>
        }
      >
        <LoginCardContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
