"use client";

import Link from "next/link";
import type { ApplicationStatus } from "@prisma/client";
import {
  ExternalLink,
  FileText,
  FolderInput,
  Globe,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FolderIcon } from "@/components/layout/folder-icon";
import { StatusBadge } from "@/components/applications/status-badge";
import { APPLICATION_STATUS_LIST } from "@/lib/config/application-status";
import { formatDate, sanitizeHttpUrl } from "@/lib/utils";
import type { FolderDTO, JobApplicationSummaryDTO } from "@/types";

interface ApplicationTableProps {
  applications: JobApplicationSummaryDTO[];
  folders: FolderDTO[];
  onStatusChange: (id: string, status: ApplicationStatus) => void;
  onMoveFolder: (id: string, folderId: string | null) => void;
  onEdit: (application: JobApplicationSummaryDTO) => void;
  onDelete: (application: JobApplicationSummaryDTO) => void;
}

export function ApplicationTable({
  applications,
  folders,
  onStatusChange,
  onMoveFolder,
  onEdit,
  onDelete,
}: ApplicationTableProps) {
  return (
    <div className="rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Job Title</TableHead>
            <TableHead>Company Name</TableHead>
            <TableHead>Folder</TableHead>
            <TableHead>Application Date</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Location</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {applications.map((app) => {
            const safePostUrl = sanitizeHttpUrl(app.jobPostUrl);
            const safeCompanyUrl = sanitizeHttpUrl(app.companyWebsite);

            return (
              <TableRow key={app.id}>
                <TableCell className="max-w-[240px]">
                  <div className="flex flex-col gap-0.5">
                    <Link
                      href={`/applications/${app.id}`}
                      className="truncate font-medium text-foreground hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {app.jobTitle}
                    </Link>
                    {safePostUrl && (
                      <a
                        href={safePostUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1 text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        <span>View Job Posting</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </a>
                    )}
                    {app.resume && (
                      <a
                        href={`/api/resumes/${app.resume.id}/download?redirect=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
                      >
                        <FileText className="size-3" aria-hidden="true" />
                        <span className="max-w-[180px] truncate">
                          {app.resume.fileName}
                        </span>
                      </a>
                    )}
                  </div>
                </TableCell>

                <TableCell className="max-w-[180px]">
                  <div className="flex flex-col gap-0.5">
                    <span className="truncate font-medium">
                      {app.companyName}
                    </span>
                    {safeCompanyUrl && (
                      <a
                        href={safeCompanyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
                      >
                        <Globe className="size-3" aria-hidden="true" />
                        <span>Visit Company Website</span>
                      </a>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  {app.folder ? (
                    <span className="inline-flex items-center gap-1.5 text-sm">
                      <FolderIcon
                        name={app.folder.icon}
                        color={app.folder.color}
                        className="size-3.5 shrink-0"
                      />
                      <span className="max-w-[130px] truncate">
                        {app.folder.name}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Uncategorized
                    </span>
                  )}
                </TableCell>

                <TableCell className="text-muted-foreground">
                  {formatDate(app.applicationDate)}
                </TableCell>

                <TableCell>
                  <Select
                    value={app.status}
                    onValueChange={(val) =>
                      onStatusChange(app.id, val as ApplicationStatus)
                    }
                  >
                    <SelectTrigger
                      aria-label={`Status for ${app.jobTitle}`}
                      className="h-auto w-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 [&>svg]:ml-1 [&>svg]:size-3"
                    >
                      <StatusBadge status={app.status} />
                    </SelectTrigger>
                    <SelectContent>
                      {APPLICATION_STATUS_LIST.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>

                <TableCell className="max-w-[150px] truncate text-muted-foreground">
                  {app.location || "—"}
                </TableCell>

                <TableCell className="text-right">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => onEdit(app)}
                      aria-label={`Edit ${app.jobTitle}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`More actions for ${app.jobTitle}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem asChild>
                          <Link href={`/applications/${app.id}`}>
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onEdit(app)}>
                          <Pencil className="size-4" />
                          <span>Edit Application</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuLabel>Move to Folder</DropdownMenuLabel>
                        <DropdownMenuItem
                          onClick={() => onMoveFolder(app.id, null)}
                        >
                          <FolderInput className="size-4 opacity-60" />
                          <span>Uncategorized</span>
                        </DropdownMenuItem>
                        {folders.map((folder) => (
                          <DropdownMenuItem
                            key={folder.id}
                            onClick={() => onMoveFolder(app.id, folder.id)}
                          >
                            <FolderIcon
                              name={folder.icon}
                              color={folder.color}
                              className="size-4"
                            />
                            <span className="truncate">{folder.name}</span>
                          </DropdownMenuItem>
                        ))}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onDelete(app)}
                        >
                          <Trash2 className="size-4" />
                          <span>Delete</span>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
