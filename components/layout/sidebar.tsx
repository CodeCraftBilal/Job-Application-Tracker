"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BriefcaseBusiness,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Settings,
  SlidersHorizontal,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { FolderIcon } from "@/components/layout/folder-icon";
import { cn } from "@/lib/utils";
import type { FolderDTO } from "@/types";

export const MAIN_NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "All Applications", icon: ListChecks },
  { href: "/folders", label: "Folders", icon: FolderKanban },
  { href: "/custom-fields", label: "Custom Fields", icon: SlidersHorizontal },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

interface SidebarProps {
  folders: FolderDTO[];
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
  };
  onNavigate?: () => void;
  className?: string;
}

export function Sidebar({
  folders,
  user,
  onNavigate,
  className,
}: SidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeFolderId =
    pathname === "/applications" ? searchParams.get("folderId") : null;

  return (
    <aside
      className={cn(
        "flex h-full w-64 flex-col border-r bg-card text-card-foreground",
        className
      )}
    >
      <div className="flex h-14 items-center gap-2.5 border-b px-4">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2.5 font-semibold tracking-tight"
        >
          <span className="flex size-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <BriefcaseBusiness className="size-4" />
          </span>
          <span className="text-base">JobTrack</span>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <nav aria-label="Main navigation" className="space-y-1">
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/applications"
                ? pathname.startsWith("/applications") && !activeFolderId
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <Separator />

        <div className="space-y-2">
          <div className="flex items-center justify-between px-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Folders
            </span>
            <Link
              href="/folders"
              onClick={onNavigate}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Manage
            </Link>
          </div>

          <div className="space-y-0.5">
            {folders.map((folder) => {
              const isSelected = activeFolderId === folder.id;
              return (
                <Link
                  key={folder.id}
                  href={`/applications?folderId=${encodeURIComponent(folder.id)}`}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors",
                    isSelected
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <FolderIcon
                      name={folder.icon}
                      color={folder.color}
                      className="size-4 shrink-0"
                    />
                    <span className="truncate">{folder.name}</span>
                  </span>
                  <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {folder.applicationCount}
                  </span>
                </Link>
              );
            })}
            <Link
              href="/applications?folderId=uncategorized"
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-1.5 text-sm transition-colors",
                activeFolderId === "uncategorized"
                  ? "bg-accent font-medium text-foreground"
                  : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <FolderIcon name="folder" className="size-4 shrink-0 opacity-60" />
                <span className="truncate">Uncategorized</span>
              </span>
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t p-3">
        <div className="flex items-center gap-2.5 rounded-lg p-1.5">
          <Avatar className="size-8 shrink-0">
            {user.image && (
              <AvatarImage src={user.image} alt={user.name ?? "User avatar"} />
            )}
            <AvatarFallback>
              {(user.name || user.email || "JT").slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-foreground">
              {user.name ?? "JobTrack User"}
            </p>
            {user.email && (
              <p className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
            onClick={() => signOut({ callbackUrl: "/login" })}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="size-4" />
          </Button>
        </div>
      </div>
    </aside>
  );
}
