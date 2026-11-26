"use client";

import type { ReactNode } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import type { FolderDTO } from "@/types";

interface DashboardShellProps {
  folders: FolderDTO[];
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  children: ReactNode;
}

export function DashboardShell({
  folders,
  user,
  children,
}: DashboardShellProps) {
  return (
    <div className="flex min-h-screen w-full bg-muted/25">
      <div className="hidden lg:block lg:shrink-0">
        <div className="sticky top-0 h-screen">
          <Sidebar folders={folders} user={user} />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header folders={folders} user={user} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
