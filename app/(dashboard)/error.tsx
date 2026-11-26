"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard error:", error);
  }, [error]);

  return (
    <Card className="mx-auto my-12 max-w-md text-center">
      <CardContent className="flex flex-col items-center space-y-4 pt-6">
        <div className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
          <AlertTriangle className="size-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Something went wrong</h2>
          <p className="text-sm text-muted-foreground">
            We could not load this workspace view. Please check your database
            connection or try again.
          </p>
        </div>
        <Button onClick={reset} variant="outline">
          <RefreshCcw className="size-4" />
          <span>Try Again</span>
        </Button>
      </CardContent>
    </Card>
  );
}
