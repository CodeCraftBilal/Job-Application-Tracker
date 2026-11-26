"use client";

import { useState } from "react";
import Link from "next/link";
import { BriefcaseBusiness, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Sidebar } from "@/components/layout/sidebar";
import type { FolderDTO } from "@/types";

interface MobileNavigationProps {
  folders: FolderDTO[];
  user: {
    name: string | null;
    email: string | null;
    image: string | null;
  };
}

export function MobileNavigation({ folders, user }: MobileNavigationProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center gap-2 lg:hidden">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation menu"
            className="size-9"
          >
            <Menu className="size-5" />
          </Button>
        </DialogTrigger>
        <DialogContent className="top-0 left-0 h-full max-h-screen w-72 max-w-[85vw] translate-x-0 translate-y-0 rounded-none border-r p-0">
          <DialogTitle className="sr-only">Navigation Menu</DialogTitle>
          <Sidebar
            folders={folders}
            user={user}
            onNavigate={() => setOpen(false)}
            className="w-full border-r-0"
          />
        </DialogContent>
      </Dialog>

      <Link
        href="/dashboard"
        className="flex items-center gap-2 font-semibold tracking-tight"
      >
        <span className="flex size-7 items-center justify-center rounded-md bg-indigo-600 text-white">
          <BriefcaseBusiness className="size-4" />
        </span>
        <span className="text-sm">JobTrack</span>
      </Link>
    </div>
  );
}
