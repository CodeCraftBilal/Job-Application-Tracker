"use client";

import Link from "next/link";
import type { ApplicationStatus } from "@prisma/client";
import {
  Briefcase,
  Calendar,
  ExternalLink,
  FileText,
  FolderInput,
  Globe,
  Mail,
  MapPin,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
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
import { FolderIcon } from "@/components/layout/folder-icon";
import { StatusBadge } from "@/components/applications/status-badge";
import {
  APPLICATION_STATUS_LIST,
  getEmploymentTypeLabel,
} from "@/lib/config/application-status";
import { formatCurrency, formatDate, sanitizeHttpUrl } from "@/lib/utils";
import type { FolderDTO, JobApplicationSummaryDTO } from "@/types";

interface ApplicationCardProps {
  application: JobApplicationSummaryDTO;
  folders: FolderDTO[];
  onStatusChange: (id: string, status: ApplicationStatus) => void;
  onMoveFolder: (id: string, folderId: string | null) => void;
  onEdit: (application: JobApplicationSummaryDTO) => void;
  onDelete: (application: JobApplicationSummaryDTO) => void;
}

export function ApplicationCard({
  application,
  folders,
  onStatusChange,
  onMoveFolder,
  onEdit,
  onDelete,
}: ApplicationCardProps) {
  const safePostUrl = sanitizeHttpUrl(application.jobPostUrl);
  const safeCompanyUrl = sanitizeHttpUrl(application.companyWebsite);

  return (
    <Card className="flex flex-col justify-between gap-4 transition-shadow hover:shadow-md">
      <CardHeader className="space-y-3 pb-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <Link
              href={`/applications/${application.id}`}
              className="block truncate text-base font-semibold tracking-tight hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              {application.jobTitle}
            </Link>
            <p className="truncate text-sm font-medium text-muted-foreground">
              {application.companyName}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                aria-label={`Actions for ${application.jobTitle}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem asChild>
                <Link href={`/applications/${application.id}`}>
                  View Details
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(application)}>
                <Pencil className="size-4" />
                <span>Edit</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Move to Folder</DropdownMenuLabel>
              <DropdownMenuItem
                onClick={() => onMoveFolder(application.id, null)}
              >
                <FolderInput className="size-4 opacity-60" />
                <span>Uncategorized</span>
              </DropdownMenuItem>
              {folders.map((folder) => (
                <DropdownMenuItem
                  key={folder.id}
                  onClick={() => onMoveFolder(application.id, folder.id)}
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
                onClick={() => onDelete(application)}
              >
                <Trash2 className="size-4" />
                <span>Delete</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={application.status}
            onValueChange={(value) =>
              onStatusChange(application.id, value as ApplicationStatus)
            }
          >
            <SelectTrigger
              aria-label="Change application status"
              className="h-auto w-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0 [&>svg]:ml-1 [&>svg]:size-3"
            >
              <StatusBadge status={application.status} />
            </SelectTrigger>
            <SelectContent>
              {APPLICATION_STATUS_LIST.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {application.folder ? (
            <Badge variant="outline" className="gap-1.5 font-normal">
              <FolderIcon
                name={application.folder.icon}
                color={application.folder.color}
                className="size-3"
              />
              <span>{application.folder.name}</span>
            </Badge>
          ) : (
            <Badge
              variant="outline"
              className="font-normal text-muted-foreground"
            >
              Uncategorized
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="size-3.5" aria-hidden="true" />
            Applied {formatDate(application.applicationDate)}
          </span>
          {application.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3.5" aria-hidden="true" />
              {application.location}
            </span>
          )}
          {application.employmentType && (
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="size-3.5" aria-hidden="true" />
              {getEmploymentTypeLabel(application.employmentType)}
            </span>
          )}
        </div>

        {application.salary !== null && (
          <p className="text-sm font-medium text-foreground">
            {formatCurrency(application.salary, application.salaryCurrency)}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {safePostUrl && (
            <a
              href={safePostUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <span>View Job Posting</span>
              <ExternalLink className="size-3" aria-hidden="true" />
            </a>
          )}
          {safeCompanyUrl && (
            <a
              href={safeCompanyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <Globe className="size-3" aria-hidden="true" />
              <span>Visit Website</span>
            </a>
          )}
          {application.contactEmail && (
            <a
              href={`mailto:${application.contactEmail}`}
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <Mail className="size-3" aria-hidden="true" />
              <span>Email Contact</span>
            </a>
          )}
          {application.resume && (
            <a
              href={`/api/resumes/${application.resume.id}/download?redirect=1`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              <FileText className="size-3" aria-hidden="true" />
              <span>Resume PDF</span>
            </a>
          )}
        </div>
      </CardContent>

      <CardFooter className="border-t pt-3">
        <Button asChild variant="outline" size="sm" className="w-full">
          <Link href={`/applications/${application.id}`}>
            View Application Details
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
