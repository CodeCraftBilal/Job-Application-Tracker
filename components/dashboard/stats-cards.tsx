import {
  Award,
  BriefcaseBusiness,
  CheckCircle2,
  Clock,
  Send,
  XCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { DashboardDataDTO } from "@/types";

interface StatsCardsProps {
  stats: DashboardDataDTO["stats"];
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      label: "Total Applications",
      value: stats.total,
      icon: BriefcaseBusiness,
      accent:
        "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
    },
    {
      label: "Applied",
      value: stats.applied,
      icon: Send,
      accent:
        "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
    },
    {
      label: "Interviewing",
      value: stats.interviewing,
      icon: CheckCircle2,
      accent:
        "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
    },
    {
      label: "Selected",
      value: stats.selected,
      icon: Award,
      accent:
        "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
    },
    {
      label: "Rejected",
      value: stats.rejected,
      icon: XCircle,
      accent:
        "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400",
    },
    {
      label: "No Response",
      value: stats.noResponse,
      icon: Clock,
      accent:
        "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="gap-3 py-4">
            <CardContent className="flex items-start justify-between gap-2 px-4">
              <div className="space-y-1 min-w-0">
                <p className="truncate text-xs font-medium text-muted-foreground">
                  {item.label}
                </p>
                <p className="text-2xl font-bold tracking-tight">
                  {item.value}
                </p>
              </div>
              <div
                className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${item.accent}`}
              >
                <Icon className="size-4" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
