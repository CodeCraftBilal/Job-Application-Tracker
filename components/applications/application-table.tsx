"use client";

import Link from "next/link";
import type { ApplicationStatus } from "@prisma/client";
import {
  ExternalLink,
  FileText,
  FolderInput,
  Globe,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
import { InlineApplicationRow } from "@/components/applications/inline-application-row";
import { StatusBadge } from "@/components/applications/status-badge";
import {
  APPLICATION_STATUS_LIST,
  getEmploymentTypeLabel,
} from "@/lib/config/application-status";
import { formatDate, sanitizeHttpUrl } from "@/lib/utils";
import type {
  FolderDTO,
  JobApplicationDetailDTO,
  JobApplicationSummaryDTO,
  ResumeDTO,
} from "@/types";

interface ApplicationTableProps {
  applications: JobApplicationSummaryDTO[];
  folders: FolderDTO[];
  resumes: ResumeDTO[];
  onResumesChange: (resumes: ResumeDTO[]) => void;
  isAddingRow: boolean;
  editingId: string | null;
  defaultFolderId: string | null;
  onStartAddRow: () => void;
  onCancelAddRow: () => void;
  onStartEditRow: (id: string) => void;
  onCancelEditRow: () => void;
  onRowSaved: (saved: JobApplicationDetailDTO) => void;
  onStatusChange: (id: string, status: ApplicationStatus) => void;
  onMoveFolder: (id: string, folderId: string | null) => void;
  onDelete: (application: JobApplicationSummaryDTO) => void;
}

function RequiredAsterisk() {
  return (
    <span className="ml-0.5 font-semibold text-red-500" aria-hidden="true">
      *
    </span>
  );
}

function TextPreviewCell({
  title,
  text,
}: {
  title: string;
  text: string | null;
}) {
  if (!text) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="max-w-[190px] truncate text-left text-xs text-foreground/90 underline-offset-4 hover:text-indigo-600 hover:underline dark:hover:text-indigo-400 cursor-pointer"
          title="Click to view full text"
        >
          {text}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-96 max-h-80 overflow-y-auto p-3.5">
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
        <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
          {text}
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function ApplicationTable({
  applications,
  folders,
  resumes,
  onResumesChange,
  isAddingRow,
  editingId,
  defaultFolderId,
  onStartAddRow,
  onCancelAddRow,
  onStartEditRow,
  onCancelEditRow,
  onRowSaved,
  onStatusChange,
  onMoveFolder,
  onDelete,
}: ApplicationTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30">
            <TableHead className="min-w-[200px]">
              Job Title
              <RequiredAsterisk />
            </TableHead>
            <TableHead className="min-w-[180px]">
              Company Name
              <RequiredAsterisk />
            </TableHead>
            <TableHead className="min-w-[155px]">
              Application Status
              <RequiredAsterisk />
            </TableHead>
            <TableHead className="min-w-[155px]">
              Application Date
              <RequiredAsterisk />
            </TableHead>
            <TableHead className="min-w-[150px]">
              Employment Type
              <RequiredAsterisk />
            </TableHead>
            <TableHead className="min-w-[170px]">Folder</TableHead>
            <TableHead className="min-w-[160px]">Location</TableHead>
            <TableHead className="min-w-[190px]">Post Link</TableHead>
            <TableHead className="min-w-[180px]">Company Website</TableHead>
            <TableHead className="min-w-[185px]">Contact Mail</TableHead>
            <TableHead className="min-w-[210px]">Job Description</TableHead>
            <TableHead className="min-w-[210px]">Notes</TableHead>
            <TableHead className="min-w-[185px]">Resume</TableHead>
            <TableHead className="min-w-[210px]">Cover Letter</TableHead>
            <TableHead className="sticky right-0 z-10 bg-muted/90 backdrop-blur-xs text-right shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {applications.map((app) => {
            if (editingId === app.id) {
              return (
                <InlineApplicationRow
                  key={`edit-${app.id}`}
                  mode="edit"
                  initialApplication={app}
                  folders={folders}
                  resumes={resumes}
                  onResumesChange={onResumesChange}
                  onSaved={(saved) => {
                    onCancelEditRow();
                    onRowSaved(saved);
                  }}
                  onCancel={onCancelEditRow}
                />
              );
            }

            const safePostUrl = sanitizeHttpUrl(app.jobPostUrl);
            const safeCompanyUrl = sanitizeHttpUrl(app.companyWebsite);

            return (
              <TableRow key={app.id}>
                {/* 1. Job Title * */}
                <TableCell className="max-w-[220px]">
                  <Link
                    href={`/applications/${app.id}`}
                    className="block truncate font-medium text-foreground hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    {app.jobTitle}
                  </Link>
                </TableCell>

                {/* 2. Company Name * */}
                <TableCell className="max-w-[190px]">
                  <span className="block truncate font-medium">
                    {app.companyName}
                  </span>
                </TableCell>

                {/* 3. Application Status * */}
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

                {/* 4. Application Date * */}
                <TableCell className="text-muted-foreground">
                  {formatDate(app.applicationDate)}
                </TableCell>

                {/* 5. Employment Type * */}
                <TableCell className="text-muted-foreground">
                  {getEmploymentTypeLabel(app.employmentType)}
                </TableCell>

                {/* 6. Folder */}
                <TableCell>
                  <Select
                    value={app.folderId ?? "none"}
                    onValueChange={(val) =>
                      onMoveFolder(app.id, val === "none" ? null : val)
                    }
                  >
                    <SelectTrigger
                      aria-label={`Folder for ${app.jobTitle}`}
                      className="h-auto w-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 [&>svg]:ml-1 [&>svg]:size-3"
                    >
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
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Uncategorized</SelectItem>
                      {folders.map((folder) => (
                        <SelectItem key={folder.id} value={folder.id}>
                          <span className="inline-flex items-center gap-1.5">
                            <FolderIcon
                              name={folder.icon}
                              color={folder.color}
                              className="size-3.5 shrink-0"
                            />
                            <span className="truncate">{folder.name}</span>
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </TableCell>

                {/* 7. Location */}
                <TableCell className="max-w-[160px] truncate text-muted-foreground">
                  {app.location || "—"}
                </TableCell>

                {/* 8. Post Link */}
                <TableCell className="max-w-[190px]">
                  {safePostUrl ? (
                    <a
                      href={safePostUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-[175px] items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <span className="truncate">View Post</span>
                      <ExternalLink className="size-3 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 9. Company Website */}
                <TableCell className="max-w-[180px]">
                  {safeCompanyUrl ? (
                    <a
                      href={safeCompanyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-[165px] items-center gap-1 text-xs text-muted-foreground hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
                    >
                      <Globe className="size-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">Website</span>
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 10. Contact Mail */}
                <TableCell className="max-w-[185px]">
                  {app.contactEmail ? (
                    <a
                      href={`mailto:${app.contactEmail}`}
                      className="inline-flex max-w-[175px] items-center gap-1 text-xs text-muted-foreground hover:text-indigo-600 hover:underline dark:hover:text-indigo-400"
                    >
                      <Mail className="size-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{app.contactEmail}</span>
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 11. Job Description */}
                <TableCell className="max-w-[210px]">
                  <TextPreviewCell
                    title="Job Description"
                    text={app.jobDescription}
                  />
                </TableCell>

                {/* 12. Notes */}
                <TableCell className="max-w-[210px]">
                  <TextPreviewCell title="Notes" text={app.notes} />
                </TableCell>

                {/* 13. Resume */}
                <TableCell className="max-w-[185px]">
                  {app.resume ? (
                    <a
                      href={`/api/resumes/${app.resume.id}/download?redirect=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-[175px] items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      <FileText className="size-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{app.resume.fileName}</span>
                    </a>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                {/* 14. Cover Letter */}
                <TableCell className="max-w-[210px]">
                  <TextPreviewCell
                    title="Cover Letter"
                    text={app.coverLetter}
                  />
                </TableCell>

                {/* Sticky Actions */}
                <TableCell className="sticky right-0 z-10 bg-card/95 backdrop-blur-xs text-right shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => onStartEditRow(app.id)}
                      aria-label={`Edit ${app.jobTitle}`}
                      title="Edit row inline"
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
                        <DropdownMenuItem
                          onClick={() => onStartEditRow(app.id)}
                        >
                          <Pencil className="size-4" />
                          <span>Edit Row</span>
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

          {/* New inline row added directly below current available rows */}
          {isAddingRow && (
            <InlineApplicationRow
              key="new-inline-application-row"
              mode="create"
              defaultFolderId={defaultFolderId}
              folders={folders}
              resumes={resumes}
              onResumesChange={onResumesChange}
              onSaved={(saved) => {
                onCancelAddRow();
                onRowSaved(saved);
              }}
              onCancel={onCancelAddRow}
            />
          )}
        </TableBody>
      </Table>

      {!isAddingRow && (
        <div className="border-t bg-muted/15 px-3 py-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onStartAddRow}
            className="h-8 gap-1.5 text-xs font-medium text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
          >
            <Plus className="size-3.5" />
            <span>Add new job row</span>
          </Button>
        </div>
      )}
    </div>
  );
}
