"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import type { FolderDTO } from "@/types";

interface HeaderProps {
  folders: FolderDTO[];
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
  };
  onAddApplication?: () => void;
}

export function Header({ folders, user, onAddApplication }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur-sm sm:px-6">
      <div className="flex items-center gap-3">
        <MobileNavigation folders={folders} user={user} />
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {onAddApplication ? (
          <Button
            size="sm"
            onClick={onAddApplication}
            className="bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">Add Application</span>
            <span className="sm:hidden">Add</span>
          </Button>
        ) : (
          <Button
            asChild
            size="sm"
            className="bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Link href="/applications?new=1">
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add Application</span>
              <span className="sm:hidden">Add</span>
            </Link>
          </Button>
        )}
        <ThemeToggle />
        <UserMenu user={user} />
      </div>
    </header>
  );
}
