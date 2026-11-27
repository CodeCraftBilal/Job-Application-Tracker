"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ApplicationStatus } from "@prisma/client";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Clock,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  MapPin,
  Pencil,
  Trash2,
  User,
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApplicationFormDialog } from "@/components/applications/application-form";
import { ApplicationStatusTimeline } from "@/components/applications/application-status-timeline";
import {
  ClickableEmailLink,
  SafeExternalLink,
} from "@/components/applications/safe-external-link";
import { StatusBadge } from "@/components/applications/status-badge";
import { CustomFieldRenderer } from "@/components/custom-fields/custom-field-renderer";
import { FolderIcon } from "@/components/layout/folder-icon";
import {
  APPLICATION_STATUS_LIST,
  getEmploymentTypeLabel,
} from "@/lib/config/application-status";
import { formatCurrency, formatDate, formatFileSize } from "@/lib/utils";
import type {
  CustomFieldDTO,
  FolderDTO,
  JobApplicationDetailDTO,
  ResumeDTO,
} from "@/types";

interface ApplicationDetailsProps {
  initialApplication: JobApplicationDetailDTO;
  folders: FolderDTO[];
  customFields: CustomFieldDTO[];
  initialResumes: ResumeDTO[];
}

export function ApplicationDetails({
  initialApplication,
  folders,
  customFields,
  initialResumes,
}: ApplicationDetailsProps) {
  const router = useRouter();
  const [application, setApplication] = useState(initialApplication);
  const [resumes, setResumes] = useState(initialResumes);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const customFieldValueMap = new Map(
    application.customFieldValues.map((item) => [item.customFieldId, item.value])
  );

  const handleStatusChange = async (nextStatus: ApplicationStatus) => {
    try {
      const res = await fetch(`/api/applications/${application.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      const detailRes = await fetch(`/api/applications/${application.id}`);
      const detailData = await detailRes.json();
      if (detailRes.ok && detailData.application) {
        setApplication(detailData.application);
      }
      toast.success("Application status updated");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update status"
      );
    }
  };

  const handleFolderChange = async (folderValue: string) => {
    const folderId = folderValue === "none" ? null : folderValue;
    try {
      const res = await fetch(`/api/applications/${application.id}/folder`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folderId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to move application");

      setApplication((prev) => ({
        ...prev,
        folderId: data.application.folderId,
        folder: data.application.folder,
      }));
      toast.success("Folder updated");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to move application"
      );
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/applications/${application.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete application");
      }
      toast.success("Application deleted");
      router.push("/applications");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete application"
      );
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            href="/applications"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Applications</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {application.jobTitle}
            </h1>
            <StatusBadge status={application.status} />
          </div>

          <p className="text-base font-medium text-muted-foreground">
            {application.companyName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
            <span>Edit</span>
          </Button>
          <Button
            variant="destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Role & Contact Details</CardTitle>
              <CardDescription>
                Core metadata, external links, and key dates
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Application Date
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span>{formatDate(application.applicationDate)}</span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Employment Type
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <Briefcase className="size-4 text-muted-foreground" />
                  <span>
                    {application.employmentType
                      ? getEmploymentTypeLabel(application.employmentType)
                      : "Not specified"}
                  </span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Location
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <MapPin className="size-4 text-muted-foreground" />
                  <span>{application.location || "Not specified"}</span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Salary
                </p>
                <p className="text-sm font-medium">
                  {application.salary !== null
                    ? formatCurrency(
                      application.salary,
                      application.salaryCurrency
                    )
                    : "Not specified"}
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Job Post Link
                </p>
                {application.jobPostUrl ? (
                  <SafeExternalLink
                    href={application.jobPostUrl}
                    label="View Job Posting"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">Not provided</p>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Company Website
                </p>
                {application.companyWebsite ? (
                  <SafeExternalLink
                    href={application.companyWebsite}
                    label="Visit Company Website"
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">Not provided</p>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Contact Person
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <User className="size-4 text-muted-foreground" />
                  <span>{application.contactPerson || "Not provided"}</span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Contact Email
                </p>
                {application.contactEmail ? (
                  <ClickableEmailLink email={application.contactEmail} />
                ) : (
                  <p className="text-sm text-muted-foreground">Not provided</p>
                )}
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Interview Date
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <Clock className="size-4 text-muted-foreground" />
                  <span>
                    {application.interviewDate
                      ? formatDate(application.interviewDate)
                      : "Not scheduled"}
                  </span>
                </p>
              </div>

              <div className="space-y-1">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Follow-up Date
                </p>
                <p className="inline-flex items-center gap-1.5 text-sm font-medium">
                  <Calendar className="size-4 text-muted-foreground" />
                  <span>
                    {application.followUpDate
                      ? formatDate(application.followUpDate)
                      : "Not scheduled"}
                  </span>
                </p>
              </div>

              <div className="space-y-1 sm:col-span-2">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Resume (PDF)
                </p>
                {application.resume ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3.5 py-2.5">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {application.resume.fileName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          PDF • {formatFileSize(application.resume.fileSize)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <a
                        href={`/api/resumes/${application.resume.id}/download?redirect=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 underline-offset-4 hover:underline dark:text-indigo-400"
                      >
                        <span>View PDF</span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                      <a
                        href={`/api/resumes/${application.resume.id}/download?redirect=1&download=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                        <span>Download</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No resume attached
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {customFields.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Custom Fields</CardTitle>
                <CardDescription>
                  Additional tracking fields tailored to your job search
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                {customFields.map((field) => (
                  <div
                    key={field.id}
                    className={
                      field.type === "LONG_TEXT" ||
                        field.type === "MULTI_SELECT"
                        ? "space-y-1 sm:col-span-2"
                        : "space-y-1"
                    }
                  >
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {field.name}
                    </p>
                    <CustomFieldRenderer
                      field={field}
                      value={customFieldValueMap.get(field.id) ?? null}
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Job Description</CardTitle>
            </CardHeader>
            <CardContent>
              {application.jobDescription ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {application.jobDescription}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No job description added.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              {application.notes ? (
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                  {application.notes}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No personal notes added yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Controls</CardTitle>
              <CardDescription>
                Update status or move this application to another folder
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Status
                </p>
                <Select
                  value={application.status}
                  onValueChange={(val) =>
                    handleStatusChange(val as ApplicationStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {APPLICATION_STATUS_LIST.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Folder
                </p>
                <Select
                  value={application.folderId ?? "none"}
                  onValueChange={handleFolderChange}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      <span className="inline-flex items-center gap-2">
                        <FolderOpen className="size-3.5 opacity-60" />
                        <span>Uncategorized</span>
                      </span>
                    </SelectItem>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        <span className="inline-flex items-center gap-2">
                          <FolderIcon
                            name={folder.icon}
                            color={folder.color}
                            className="size-3.5"
                          />
                          <span>{folder.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status History</CardTitle>
              <CardDescription>
                Timeline of stage transitions for this application
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ApplicationStatusTimeline history={application.statusHistory} />
            </CardContent>
          </Card>
        </div>
      </div>

      <ApplicationFormDialog
        key={`${application.id}-${application.updatedAt}-${editOpen ? "open" : "closed"}`}
        open={editOpen}
        onOpenChange={setEditOpen}
        folders={folders}
        customFields={customFields}
        resumes={resumes}
        onResumesChange={setResumes}
        initialData={application}
        onSaved={(saved) => {
          setApplication(saved);
          router.refresh();
        }}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this application?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete your application for{" "}
              <span className="font-medium text-foreground">
                {application.jobTitle}
              </span>{" "}
              at{" "}
              <span className="font-medium text-foreground">
                {application.companyName}
              </span>{" "}
              including its status history and custom field values.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Application"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
