"use client";

import { LayoutGrid, RotateCcw, Search, TableProperties } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  APPLICATION_STATUS_LIST,
  EMPLOYMENT_TYPE_OPTIONS,
} from "@/lib/config/application-status";
import type { FolderDTO } from "@/types";

export interface FilterState {
  search: string;
  folderId: string;
  status: string;
  employmentType: string;
  dateFrom: string;
  dateTo: string;
  sortBy: string;
}

interface ApplicationFiltersProps {
  filters: FilterState;
  folders: FolderDTO[];
  viewMode: "table" | "card";
  onViewModeChange: (mode: "table" | "card") => void;
  onFilterChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
}

export function ApplicationFilters({
  filters,
  folders,
  viewMode,
  onViewModeChange,
  onFilterChange,
  onReset,
}: ApplicationFiltersProps) {
  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.folderId !== "ALL" ||
    filters.status !== "ALL" ||
    filters.employmentType !== "ALL" ||
    Boolean(filters.dateFrom) ||
    Boolean(filters.dateTo) ||
    filters.sortBy !== "newest";

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            placeholder="Search by job title, company, or location..."
            className="pl-9"
            aria-label="Search applications"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={filters.sortBy}
            onValueChange={(value) => onFilterChange({ sortBy: value })}
          >
            <SelectTrigger className="w-[170px]" aria-label="Sort applications">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Sort: Newest First</SelectItem>
              <SelectItem value="oldest">Sort: Oldest First</SelectItem>
              <SelectItem value="company">Sort: Company (A-Z)</SelectItem>
              <SelectItem value="title">Sort: Job Title (A-Z)</SelectItem>
              <SelectItem value="status">Sort: Status</SelectItem>
            </SelectContent>
          </Select>

          <div
            className="inline-flex rounded-lg border bg-muted/40 p-0.5"
            role="group"
            aria-label="Application view mode"
          >
            <Button
              type="button"
              variant={viewMode === "table" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 gap-1.5 px-2.5"
              onClick={() => onViewModeChange("table")}
            >
              <TableProperties className="size-4" />
              <span className="hidden sm:inline">Table</span>
            </Button>
            <Button
              type="button"
              variant={viewMode === "card" ? "secondary" : "ghost"}
              size="sm"
              className="h-8 gap-1.5 px-2.5"
              onClick={() => onViewModeChange("card")}
            >
              <LayoutGrid className="size-4" />
              <span className="hidden sm:inline">Cards</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
        <Select
          value={filters.folderId}
          onValueChange={(value) => onFilterChange({ folderId: value })}
        >
          <SelectTrigger aria-label="Filter by folder">
            <SelectValue placeholder="All Folders" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Folders</SelectItem>
            <SelectItem value="uncategorized">Uncategorized</SelectItem>
            {folders.map((folder) => (
              <SelectItem key={folder.id} value={folder.id}>
                {folder.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.status}
          onValueChange={(value) => onFilterChange({ status: value })}
        >
          <SelectTrigger aria-label="Filter by status">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Statuses</SelectItem>
            {APPLICATION_STATUS_LIST.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={filters.employmentType}
          onValueChange={(value) => onFilterChange({ employmentType: value })}
        >
          <SelectTrigger aria-label="Filter by employment type">
            <SelectValue placeholder="All Employment Types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Employment Types</SelectItem>
            {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => onFilterChange({ dateFrom: e.target.value })}
          aria-label="Application date from"
          title="Applied from date"
        />

        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={filters.dateTo}
            onChange={(e) => onFilterChange({ dateTo: e.target.value })}
            aria-label="Application date to"
            title="Applied to date"
          />
          {hasActiveFilters && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={onReset}
              aria-label="Reset filters"
              title="Reset filters"
              className="shrink-0"
            >
              <RotateCcw className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
