"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ApplicationStatus } from "@prisma/client";
import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { ApplicationCard } from "@/components/applications/application-card";
import {
  ApplicationFilters,
  type FilterState,
} from "@/components/applications/application-filters";
import { ApplicationTable } from "@/components/applications/application-table";
import type {
  FolderDTO,
  JobApplicationSummaryDTO,
  PaginatedApplicationsResult,
  ResumeDTO,
} from "@/types";

const VIEW_STORAGE_KEY = "jobtrack:applications-view";
const VIEW_CHANGE_EVENT = "jobtrack:view-mode-change";
export const ADD_APPLICATION_ROW_EVENT = "jobtrack:add-application-row";

function subscribeViewMode(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(VIEW_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(VIEW_CHANGE_EVENT, callback);
  };
}

function getViewModeSnapshot(): "table" | "card" {
  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    return saved === "card" ? "card" : "table";
  } catch {
    return "table";
  }
}

interface ApplicationsWorkspaceProps {
  initialResult: PaginatedApplicationsResult;
  initialFilters: FilterState;
  folders: FolderDTO[];
  initialResumes: ResumeDTO[];
  openCreateInitially?: boolean;
}

export function ApplicationsWorkspace({
  initialResult,
  initialFilters,
  folders,
  initialResumes,
  openCreateInitially = false,
}: ApplicationsWorkspaceProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [resumes, setResumes] = useState<ResumeDTO[]>(initialResumes);
  const [prevInitialResumes, setPrevInitialResumes] = useState(initialResumes);
  if (initialResumes !== prevInitialResumes) {
    setPrevInitialResumes(initialResumes);
    setResumes(initialResumes);
  }

  const viewMode = useSyncExternalStore(
    subscribeViewMode,
    getViewModeSnapshot,
    () => "table" as const
  );

  const [searchInput, setSearchInput] = useState(initialFilters.search);
  const [prevUrlSearch, setPrevUrlSearch] = useState(initialFilters.search);
  if (initialFilters.search !== prevUrlSearch) {
    setPrevUrlSearch(initialFilters.search);
    setSearchInput(initialFilters.search);
  }

  const [optimisticUpdates, setOptimisticUpdates] = useState<
    Record<string, Partial<JobApplicationSummaryDTO>>
  >({});
  const [prevInitialResult, setPrevInitialResult] = useState(initialResult);
  if (initialResult !== prevInitialResult) {
    setPrevInitialResult(initialResult);
    setOptimisticUpdates({});
  }

  const [isAddingRow, setIsAddingRow] = useState(openCreateInitially);
  const urlNewParam = searchParams.get("new");
  const [prevUrlNewParam, setPrevUrlNewParam] = useState(urlNewParam);
  if (urlNewParam !== prevUrlNewParam) {
    setPrevUrlNewParam(urlNewParam);
    if (urlNewParam === "1") {
      setIsAddingRow(true);
    }
  }
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<JobApplicationSummaryDTO | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filters: FilterState = {
    ...initialFilters,
    search: searchInput,
  };

  const items = initialResult.items.map((item) =>
    optimisticUpdates[item.id] ? { ...item, ...optimisticUpdates[item.id] } : item
  );

  const handleViewModeChange = (mode: "table" | "card") => {
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, mode);
      window.dispatchEvent(new Event(VIEW_CHANGE_EVENT));
    } catch {
      // Ignore storage access errors
    }
  };

  const handleStartAddRow = () => {
    setEditingId(null);
    if (viewMode !== "table") {
      handleViewModeChange("table");
    }
    setIsAddingRow(true);
  };

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      handleViewModeChange("table");
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete("new");
      const qs = nextParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    const onAddEvent = () => {
      handleStartAddRow();
    };
    window.addEventListener(ADD_APPLICATION_ROW_EVENT, onAddEvent);
    return () => {
      window.removeEventListener(ADD_APPLICATION_ROW_EVENT, onAddEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

  const navigateWithFilters = (nextFilters: FilterState, nextPage = 1) => {
    const params = new URLSearchParams();
    if (nextFilters.search.trim())
      params.set("search", nextFilters.search.trim());
    if (nextFilters.folderId !== "ALL")
      params.set("folderId", nextFilters.folderId);
    if (nextFilters.status !== "ALL") params.set("status", nextFilters.status);
    if (nextFilters.employmentType !== "ALL")
      params.set("employmentType", nextFilters.employmentType);
    if (nextFilters.dateFrom) params.set("dateFrom", nextFilters.dateFrom);
    if (nextFilters.dateTo) params.set("dateTo", nextFilters.dateTo);
    if (nextFilters.sortBy !== "newest")
      params.set("sortBy", nextFilters.sortBy);
    if (nextPage > 1) params.set("page", String(nextPage));

    const queryString = params.toString();
    router.push(queryString ? `${pathname}?${queryString}` : pathname);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      const urlSearch = searchParams.get("search") ?? "";
      if (searchInput !== urlSearch) {
        navigateWithFilters({ ...initialFilters, search: searchInput }, 1);
      }
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const handleFilterChange = (patch: Partial<FilterState>) => {
    if ("search" in patch) {
      setSearchInput(patch.search ?? "");
      return;
    }
    const next = { ...filters, ...patch };
    navigateWithFilters(next, 1);
  };

  const handleReset = () => {
    setSearchInput("");
    navigateWithFilters(
      {
        search: "",
        folderId: "ALL",
        status: "ALL",
        employmentType: "ALL",
        dateFrom: "",
        dateTo: "",
        sortBy: "newest",
      },
      1
    );
  };

  const handleStartEditFromCard = (summary: JobApplicationSummaryDTO) => {
    setIsAddingRow(false);
    if (viewMode !== "table") {
      handleViewModeChange("table");
    }
    setEditingId(summary.id);
  };

  const handleStatusChange = async (
    id: string,
    status: ApplicationStatus
  ) => {
    try {
      const res = await fetch(`/api/applications/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      setOptimisticUpdates((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          status: data.application.status,
          statusUpdatedAt: data.application.statusUpdatedAt,
        },
      }));
      toast.success("Status updated");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status"
      );
    }
  };

  const handleMoveFolder = async (id: string, folderId: string | null) => {
    try {
      const res = await fetch(`/api/applications/${id}/folder`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to move application");

      setOptimisticUpdates((prev) => ({
        ...prev,
        [id]: {
          ...prev[id],
          folderId: data.application.folderId,
          folder: data.application.folder,
        },
      }));
      toast.success("Application moved");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to move application"
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/applications/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete application");
      }
      toast.success("Application deleted");
      setDeleteTarget(null);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete application"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const activeFolderId = searchParams.get("folderId") ?? filters.folderId;
  const defaultFolderForCreate =
    activeFolderId &&
    activeFolderId !== "ALL" &&
    activeFolderId !== "uncategorized"
      ? activeFolderId
      : null;

  const showTable =
    isAddingRow || Boolean(editingId) || viewMode === "table";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Applications</h1>
          <p className="text-sm text-muted-foreground">
            {initialResult.total}{" "}
            {initialResult.total === 1 ? "application" : "applications"} tracked
          </p>
        </div>

        <Button
          onClick={handleStartAddRow}
          className="bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="size-4" />
          <span>Add Application</span>
        </Button>
      </div>

      <ApplicationFilters
        filters={filters}
        folders={folders}
        viewMode={showTable ? "table" : "card"}
        onViewModeChange={handleViewModeChange}
        onFilterChange={handleFilterChange}
        onReset={handleReset}
      />

      {items.length === 0 && !isAddingRow ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <BriefcaseBusiness className="size-6" />
          </div>
          <h2 className="text-lg font-semibold">No job applications found</h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Start tracking your job search by adding a new row directly in the
            table or adjusting your active filters.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button
              onClick={handleStartAddRow}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Plus className="size-4" />
              <span>Add Application Row</span>
            </Button>
            {(filters.search ||
              filters.folderId !== "ALL" ||
              filters.status !== "ALL" ||
              filters.employmentType !== "ALL") && (
              <Button variant="outline" onClick={handleReset}>
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      ) : showTable ? (
        <ApplicationTable
          applications={items}
          folders={folders}
          resumes={resumes}
          onResumesChange={setResumes}
          isAddingRow={isAddingRow}
          editingId={editingId}
          defaultFolderId={defaultFolderForCreate}
          onStartAddRow={handleStartAddRow}
          onCancelAddRow={() => setIsAddingRow(false)}
          onStartEditRow={(id) => {
            setIsAddingRow(false);
            setEditingId(id);
          }}
          onCancelEditRow={() => setEditingId(null)}
          onRowSaved={() => {
            router.refresh();
          }}
          onStatusChange={handleStatusChange}
          onMoveFolder={handleMoveFolder}
          onDelete={setDeleteTarget}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((app) => (
            <ApplicationCard
              key={app.id}
              application={app}
              folders={folders}
              onStatusChange={handleStatusChange}
              onMoveFolder={handleMoveFolder}
              onEdit={handleStartEditFromCard}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {initialResult.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-xl border bg-card px-4 py-3 text-sm">
          <p className="text-muted-foreground">
            Page {initialResult.page} of {initialResult.totalPages} (
            {initialResult.total} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={initialResult.page <= 1}
              onClick={() =>
                navigateWithFilters(filters, initialResult.page - 1)
              }
            >
              <ChevronLeft className="size-4" />
              <span>Previous</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={initialResult.page >= initialResult.totalPages}
              onClick={() =>
                navigateWithFilters(filters, initialResult.page + 1)
              }
            >
              <span>Next</span>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.jobTitle}
              </span>{" "}
              at{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.companyName}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
