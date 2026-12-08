"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApplicationStatus, EmploymentType } from "@prisma/client";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  Check,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Loader2,
  MapPin,
  Pencil,
  Trash2,
  X,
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ApplicationStatusTimeline } from "@/components/applications/application-status-timeline";
import { ResumePicker } from "@/components/applications/resume-picker";
import {
  ClickableEmailLink,
  SafeExternalLink,
} from "@/components/applications/safe-external-link";
import { StatusBadge } from "@/components/applications/status-badge";
import { FolderIcon } from "@/components/layout/folder-icon";
import {
  APPLICATION_STATUS_LIST,
  EMPLOYMENT_TYPE_OPTIONS,
  getEmploymentTypeLabel,
} from "@/lib/config/application-status";
import { formatDate, formatFileSize, toDateInputValue } from "@/lib/utils";
import { applicationSchema } from "@/lib/validations/application";
import type {
  FolderDTO,
  JobApplicationDetailDTO,
  ResumeDTO,
} from "@/types";

interface ApplicationDetailsProps {
  initialApplication: JobApplicationDetailDTO;
  folders: FolderDTO[];
  initialResumes: ResumeDTO[];
}

export function ApplicationDetails({
  initialApplication,
  folders,
  initialResumes,
}: ApplicationDetailsProps) {
  const router = useRouter();
  const [application, setApplication] = useState(initialApplication);
  const [resumes, setResumes] = useState(initialResumes);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [editFields, setEditFields] = useState(() => ({
    jobTitle: initialApplication.jobTitle,
    companyName: initialApplication.companyName,
    status: initialApplication.status,
    applicationDate: toDateInputValue(initialApplication.applicationDate),
    employmentType: initialApplication.employmentType,
    folderId: initialApplication.folderId ?? "none",
    location: initialApplication.location ?? "",
    jobPostUrl: initialApplication.jobPostUrl ?? "",
    companyWebsite: initialApplication.companyWebsite ?? "",
    contactEmail: initialApplication.contactEmail ?? "",
    jobDescription: initialApplication.jobDescription ?? "",
    notes: initialApplication.notes ?? "",
    resumeId: initialApplication.resumeId,
    coverLetter: initialApplication.coverLetter ?? "",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});

  const startEditing = () => {
    setErrors({});
    setEditFields({
      jobTitle: application.jobTitle,
      companyName: application.companyName,
      status: application.status,
      applicationDate: toDateInputValue(application.applicationDate),
      employmentType: application.employmentType,
      folderId: application.folderId ?? "none",
      location: application.location ?? "",
      jobPostUrl: application.jobPostUrl ?? "",
      companyWebsite: application.companyWebsite ?? "",
      contactEmail: application.contactEmail ?? "",
      jobDescription: application.jobDescription ?? "",
      notes: application.notes ?? "",
      resumeId: application.resumeId,
      coverLetter: application.coverLetter ?? "",
    });
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    setErrors({});
    const parsed = applicationSchema.safeParse({
      ...editFields,
      folderId: editFields.folderId === "none" ? null : editFields.folderId,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      toast.error(
        parsed.error.issues[0]?.message ?? "Please fix validation errors"
      );
      return;
    }

    try {
      setIsSaving(true);
      const res = await fetch(`/api/applications/${application.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update application");

      setApplication(data.application);
      setIsEditing(false);
      toast.success("Application updated");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update application"
      );
    } finally {
      setIsSaving(false);
    }
  };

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
          {isEditing ? (
            <>
              <Button
                variant="outline"
                disabled={isSaving}
                onClick={() => setIsEditing(false)}
              >
                <X className="size-4" />
                <span>Cancel</span>
              </Button>
              <Button
                disabled={isSaving}
                onClick={handleSaveEdit}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {isSaving ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Check className="size-4" />
                )}
                <span>Save Changes</span>
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={startEditing}>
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
            </>
          )}
        </div>
      </div>

      {isEditing ? (
        <Card>
          <CardHeader>
            <CardTitle>Edit Job Application</CardTitle>
            <CardDescription>
              Required fields are listed first and marked with a red{" "}
              <span className="font-semibold text-red-500">*</span>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {/* 1. Job Title * */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-jobTitle">
                  Job Title <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-jobTitle"
                  value={editFields.jobTitle}
                  onChange={(e) =>
                    setEditFields((p) => ({ ...p, jobTitle: e.target.value }))
                  }
                />
                {errors.jobTitle && (
                  <p className="text-xs text-red-500">{errors.jobTitle}</p>
                )}
              </div>

              {/* 2. Company Name * */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-companyName">
                  Company Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-companyName"
                  value={editFields.companyName}
                  onChange={(e) =>
                    setEditFields((p) => ({
                      ...p,
                      companyName: e.target.value,
                    }))
                  }
                />
                {errors.companyName && (
                  <p className="text-xs text-red-500">{errors.companyName}</p>
                )}
              </div>

              {/* 3. Application Status * */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-status">
                  Application Status <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={editFields.status}
                  onValueChange={(val) =>
                    setEditFields((p) => ({
                      ...p,
                      status: val as ApplicationStatus,
                    }))
                  }
                >
                  <SelectTrigger id="edit-status">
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

              {/* 4. Application Date * */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-applicationDate">
                  Application Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="edit-applicationDate"
                  type="date"
                  value={editFields.applicationDate}
                  onChange={(e) =>
                    setEditFields((p) => ({
                      ...p,
                      applicationDate: e.target.value,
                    }))
                  }
                />
                {errors.applicationDate && (
                  <p className="text-xs text-red-500">
                    {errors.applicationDate}
                  </p>
                )}
              </div>

              {/* 5. Employment Type * */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-employmentType">
                  Employment Type <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={editFields.employmentType}
                  onValueChange={(val) =>
                    setEditFields((p) => ({
                      ...p,
                      employmentType: val as EmploymentType,
                    }))
                  }
                >
                  <SelectTrigger id="edit-employmentType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 6. Folder */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-folderId">Folder</Label>
                <Select
                  value={editFields.folderId}
                  onValueChange={(val) =>
                    setEditFields((p) => ({ ...p, folderId: val }))
                  }
                >
                  <SelectTrigger id="edit-folderId">
                    <SelectValue placeholder="Uncategorized" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Uncategorized</SelectItem>
                    {folders.map((folder) => (
                      <SelectItem key={folder.id} value={folder.id}>
                        {folder.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 7. Location */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-location">Location</Label>
                <Input
                  id="edit-location"
                  value={editFields.location}
                  onChange={(e) =>
                    setEditFields((p) => ({ ...p, location: e.target.value }))
                  }
                />
              </div>

              {/* 8. Post Link */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-jobPostUrl">Post Link</Label>
                <Input
                  id="edit-jobPostUrl"
                  type="url"
                  value={editFields.jobPostUrl}
                  onChange={(e) =>
                    setEditFields((p) => ({ ...p, jobPostUrl: e.target.value }))
                  }
                />
                {errors.jobPostUrl && (
                  <p className="text-xs text-red-500">{errors.jobPostUrl}</p>
                )}
              </div>

              {/* 9. Company Website */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-companyWebsite">Company Website</Label>
                <Input
                  id="edit-companyWebsite"
                  type="url"
                  value={editFields.companyWebsite}
                  onChange={(e) =>
                    setEditFields((p) => ({
                      ...p,
                      companyWebsite: e.target.value,
                    }))
                  }
                />
                {errors.companyWebsite && (
                  <p className="text-xs text-red-500">
                    {errors.companyWebsite}
                  </p>
                )}
              </div>

              {/* 10. Contact Mail */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-contactEmail">Contact Mail</Label>
                <Input
                  id="edit-contactEmail"
                  type="email"
                  value={editFields.contactEmail}
                  onChange={(e) =>
                    setEditFields((p) => ({
                      ...p,
                      contactEmail: e.target.value,
                    }))
                  }
                />
                {errors.contactEmail && (
                  <p className="text-xs text-red-500">{errors.contactEmail}</p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {/* 11. Job Description */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-jobDescription">Job Description</Label>
                <Textarea
                  id="edit-jobDescription"
                  rows={4}
                  value={editFields.jobDescription}
                  onChange={(e) =>
                    setEditFields((p) => ({
                      ...p,
                      jobDescription: e.target.value,
                    }))
                  }
                />
              </div>

              {/* 12. Notes */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  rows={3}
                  value={editFields.notes}
                  onChange={(e) =>
                    setEditFields((p) => ({ ...p, notes: e.target.value }))
                  }
                />
              </div>

              {/* 13. Resume */}
              <ResumePicker
                value={editFields.resumeId}
                onChange={(resumeId) =>
                  setEditFields((p) => ({ ...p, resumeId }))
                }
                resumes={resumes}
                onResumeUploaded={(uploaded) =>
                  setResumes((prev) => [uploaded, ...prev])
                }
                onResumeDeleted={(deletedId) =>
                  setResumes((prev) => prev.filter((r) => r.id !== deletedId))
                }
              />

              {/* 14. Cover Letter */}
              <div className="space-y-1.5">
                <Label htmlFor="edit-coverLetter">Cover Letter</Label>
                <Textarea
                  id="edit-coverLetter"
                  rows={5}
                  value={editFields.coverLetter}
                  onChange={(e) =>
                    setEditFields((p) => ({
                      ...p,
                      coverLetter: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Role & Contact Details</CardTitle>
                <CardDescription>
                  Core metadata, external links, and documents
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
                      {getEmploymentTypeLabel(application.employmentType)}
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
                    Contact Mail
                  </p>
                  {application.contactEmail ? (
                    <ClickableEmailLink email={application.contactEmail} />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Not provided
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Post Link
                  </p>
                  {application.jobPostUrl ? (
                    <SafeExternalLink
                      href={application.jobPostUrl}
                      label="View Job Posting"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Not provided
                    </p>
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
                    <p className="text-sm text-muted-foreground">
                      Not provided
                    </p>
                  )}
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
                          <ExternalLink
                            className="size-3.5"
                            aria-hidden="true"
                          />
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

            <Card>
              <CardHeader>
                <CardTitle>Cover Letter</CardTitle>
              </CardHeader>
              <CardContent>
                {application.coverLetter ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {application.coverLetter}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No cover letter added yet.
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
                  Update status or move this application to another folder.
                  Applications not updated within 14 days are automatically
                  marked as No Response.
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
                <ApplicationStatusTimeline
                  history={application.statusHistory}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      )}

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
              including its status history.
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
