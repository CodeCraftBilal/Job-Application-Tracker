"use client";

import { useSyncExternalStore } from "react";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { LogOut, Monitor, Moon, ShieldCheck, Sun } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const emptySubscribe = () => () => {};

interface SettingsPanelProps {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  stats: {
    applicationsCount: number;
    foldersCount: number;
    customFieldsCount: number;
  };
}

export function SettingsPanel({ user, stats }: SettingsPanelProps) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your Google account session, workspace preferences, and theme.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Google Account</CardTitle>
            <CardDescription>
              Authenticated via NextAuth.js v4 and Google OAuth 2.0
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                {user.image && (
                  <AvatarImage
                    src={user.image}
                    alt={user.name ?? "User profile"}
                  />
                )}
                <AvatarFallback className="text-base">
                  {(user.name || user.email || "JT").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">
                  {user.name ?? "JobTrack User"}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Your folders, applications, and custom fields are isolated to
                your account.
              </span>
            </div>

            <Button
              variant="destructive"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="size-4" />
              <span>Sign Out</span>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Choose how JobTrack looks across light and dark modes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Button
                type="button"
                variant={mounted && theme === "light" ? "default" : "outline"}
                className="justify-start gap-2"
                onClick={() => setTheme("light")}
              >
                <Sun className="size-4" />
                <span>Light</span>
              </Button>
              <Button
                type="button"
                variant={mounted && theme === "dark" ? "default" : "outline"}
                className="justify-start gap-2"
                onClick={() => setTheme("dark")}
              >
                <Moon className="size-4" />
                <span>Dark</span>
              </Button>
              <Button
                type="button"
                variant={mounted && theme === "system" ? "default" : "outline"}
                className="justify-start gap-2"
                onClick={() => setTheme("system")}
              >
                <Monitor className="size-4" />
                <span>System</span>
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 text-center">
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold">{stats.applicationsCount}</p>
                <p className="text-xs text-muted-foreground">Applications</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold">{stats.foldersCount}</p>
                <p className="text-xs text-muted-foreground">Folders</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold">{stats.customFieldsCount}</p>
                <p className="text-xs text-muted-foreground">Custom Fields</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
