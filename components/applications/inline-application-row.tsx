"use client";

import { useEffect, useRef, useState } from "react";
import { ApplicationStatus, EmploymentType } from "@prisma/client";
import {
  Check,
  Expand,
  FileText,
  Loader2,
  Paperclip,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  SelectValue,
} from "@/components/ui/select";
import { TableCell, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ResumePicker } from "@/components/applications/resume-picker";
import { FolderIcon } from "@/components/layout/folder-icon";
import {
  APPLICATION_STATUS_LIST,
  EMPLOYMENT_TYPE_OPTIONS,
} from "@/lib/config/application-status";
import { cn, toDateInputValue } from "@/lib/utils";
import { applicationSchema } from "@/lib/validations/application";
import type {
  FolderDTO,
  JobApplicationDetailDTO,
  JobApplicationSummaryDTO,
  ResumeDTO,
} from "@/types";

interface InlineRowFields {
  jobTitle: string;
  companyName: string;
  status: ApplicationStatus;
  applicationDate: string;
  employmentType: EmploymentType;
  folderId: string;
  location: string;
  jobPostUrl: string;
  companyWebsite: string;
  contactEmail: string;
  jobDescription: string;
  notes: string;
  resumeId: string | null;
  coverLetter: string;
}

interface InlineApplicationRowProps {
  mode: "create" | "edit";
  initialApplication?: JobApplicationSummaryDTO;
  defaultFolderId?: string | null;
  folders: FolderDTO[];
  resumes: ResumeDTO[];
  onResumesChange: (resumes: ResumeDTO[]) => void;
  onSaved: (saved: JobApplicationDetailDTO) => void;
  onCancel: () => void;
}

function buildInitialState(
  initialApplication?: JobApplicationSummaryDTO,
  defaultFolderId?: string | null
): InlineRowFields {
  return {
    jobTitle: initialApplication?.jobTitle ?? "",
    companyName: initialApplication?.companyName ?? "",
    status: initialApplication?.status ?? ApplicationStatus.APPLIED,
    applicationDate: initialApplication?.applicationDate
      ? toDateInputValue(initialApplication.applicationDate)
      : toDateInputValue(new Date()),
    employmentType:
      initialApplication?.employmentType ?? EmploymentType.FULL_TIME,
    folderId: initialApplication?.folderId ?? defaultFolderId ?? "none",
    location: initialApplication?.location ?? "",
    jobPostUrl: initialApplication?.jobPostUrl ?? "",
    companyWebsite: initialApplication?.companyWebsite ?? "",
    contactEmail: initialApplication?.contactEmail ?? "",
    jobDescription: initialApplication?.jobDescription ?? "",
    notes: initialApplication?.notes ?? "",
    resumeId: initialApplication?.resumeId ?? null,
    coverLetter: initialApplication?.coverLetter ?? "",
  };
}

function LongTextInlineCell({
  value,
  onChange,
  placeholder,
  label,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start gap-1 min-w-[200px]">
      <Textarea
        rows={1}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="min-h-8 max-h-24 resize-y py-1.5 text-xs leading-snug"
      />
      <Popover>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
            title={`Expand ${label}`}
            aria-label={`Expand ${label}`}
          >
            <Expand className="size-3.5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-96 space-y-2 p-3">
          <p className="text-xs font-semibold text-foreground">{label}</p>
          <Textarea
            rows={8}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="text-xs leading-relaxed"
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function InlineApplicationRow({
  mode,
  initialApplication,
  defaultFolderId,
  folders,
  resumes,
  onResumesChange,
  onSaved,
  onCancel,
}: InlineApplicationRowProps) {
  const rowRef = useRef<HTMLTableRowElement | null>(null);
  const jobTitleInputRef = useRef<HTMLInputElement | null>(null);

  const [fields, setFields] = useState<InlineRowFields>(() =>
    buildInitialState(initialApplication, defaultFolderId)
  );
  const [prevDefaultFolderId, setPrevDefaultFolderId] =
    useState(defaultFolderId);
  if (mode === "create" && defaultFolderId !== prevDefaultFolderId) {
    setPrevDefaultFolderId(defaultFolderId);
    setFields((prev) => ({
      ...prev,
      folderId: defaultFolderId ?? "none",
    }));
  }

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [resumePopoverOpen, setResumePopoverOpen] = useState(false);

  useEffect(() => {
    rowRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    const timer = setTimeout(() => {
      jobTitleInputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const updateField = <K extends keyof InlineRowFields>(
    key: K,
    value: InlineRowFields[K]
  ) => {
    setFields((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const selectedResume =
    resumes.find((item) => item.id === fields.resumeId) ?? null;

  const handleSave = async () => {
    setErrors({});

    const parsed = applicationSchema.safeParse({
      ...fields,
      folderId: fields.folderId === "none" ? null : fields.folderId,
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
      const firstMessage =
        parsed.error.issues[0]?.message ??
        "Please fill in all required (*) fields.";
      toast.error(firstMessage);
      return;
    }

    try {
      setIsSaving(true);
      const isEdit = mode === "edit" && initialApplication?.id;
      const endpoint = isEdit
        ? `/api/applications/${initialApplication.id}`
        : "/api/applications";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save job application");
      }

      toast.success(
        isEdit ? "Application updated" : "Job application added"
      );
      onSaved(data.application);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to save job application"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void handleSave();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onCancel();
    }
  };

  return (
    <TableRow
      ref={rowRef}
      className="bg-indigo-50/40 hover:bg-indigo-50/60 dark:bg-indigo-950/20 dark:hover:bg-indigo-950/30 align-top"
    >
      {/* 1. Job Title * */}
      <TableCell className="min-w-[200px] align-top">
        <div className="space-y-1">
          <Input
            ref={jobTitleInputRef}
            value={fields.jobTitle}
            disabled={isSaving}
            onChange={(e) => updateField("jobTitle", e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Job title *"
            aria-label="Job Title (required)"
            aria-invalid={Boolean(errors.jobTitle)}
            className={cn(
              "h-8 text-xs bg-background",
              errors.jobTitle && "border-red-500 focus-visible:ring-red-500"
            )}
          />
          {errors.jobTitle && (
            <p className="text-[11px] text-red-500 whitespace-normal">
              {errors.jobTitle}
            </p>
          )}
        </div>
      </TableCell>

      {/* 2. Company Name * */}
      <TableCell className="min-w-[180px] align-top">
        <div className="space-y-1">
          <Input
            value={fields.companyName}
            disabled={isSaving}
            onChange={(e) => updateField("companyName", e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Company name *"
            aria-label="Company Name (required)"
            aria-invalid={Boolean(errors.companyName)}
            className={cn(
              "h-8 text-xs bg-background",
              errors.companyName && "border-red-500 focus-visible:ring-red-500"
            )}
          />
          {errors.companyName && (
            <p className="text-[11px] text-red-500 whitespace-normal">
              {errors.companyName}
            </p>
          )}
        </div>
      </TableCell>

      {/* 3. Application Status * (default: APPLIED) */}
      <TableCell className="min-w-[155px] align-top">
        <Select
          value={fields.status}
          disabled={isSaving}
          onValueChange={(val) =>
            updateField("status", val as ApplicationStatus)
          }
        >
          <SelectTrigger
            aria-label="Application Status (required)"
            className="h-8 text-xs bg-background"
          >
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
      </TableCell>

      {/* 4. Application Date * (default: today) */}
      <TableCell className="min-w-[155px] align-top">
        <div className="space-y-1">
          <Input
            type="date"
            value={fields.applicationDate}
            disabled={isSaving}
            onChange={(e) => updateField("applicationDate", e.target.value)}
            onKeyDown={handleInputKeyDown}
            aria-label="Application Date (required)"
            aria-invalid={Boolean(errors.applicationDate)}
            className={cn(
              "h-8 text-xs bg-background",
              errors.applicationDate &&
                "border-red-500 focus-visible:ring-red-500"
            )}
          />
          {errors.applicationDate && (
            <p className="text-[11px] text-red-500 whitespace-normal">
              {errors.applicationDate}
            </p>
          )}
        </div>
      </TableCell>

      {/* 5. Employment Type * (default: FULL_TIME) */}
      <TableCell className="min-w-[150px] align-top">
        <Select
          value={fields.employmentType}
          disabled={isSaving}
          onValueChange={(val) =>
            updateField("employmentType", val as EmploymentType)
          }
        >
          <SelectTrigger
            aria-label="Employment Type (required)"
            className="h-8 text-xs bg-background"
          >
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
      </TableCell>

      {/* 6. Folder (auto-selected from active folder) */}
      <TableCell className="min-w-[170px] align-top">
        <Select
          value={fields.folderId}
          disabled={isSaving}
          onValueChange={(val) => updateField("folderId", val)}
        >
          <SelectTrigger
            aria-label="Folder"
            className="h-8 text-xs bg-background"
          >
            <SelectValue placeholder="Uncategorized" />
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
      <TableCell className="min-w-[160px] align-top">
        <Input
          value={fields.location}
          disabled={isSaving}
          onChange={(e) => updateField("location", e.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder="Remote / City"
          aria-label="Location"
          className="h-8 text-xs bg-background"
        />
      </TableCell>

      {/* 8. Post Link */}
      <TableCell className="min-w-[190px] align-top">
        <div className="space-y-1">
          <Input
            type="url"
            value={fields.jobPostUrl}
            disabled={isSaving}
            onChange={(e) => updateField("jobPostUrl", e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="https://company.com/job"
            aria-label="Post Link"
            aria-invalid={Boolean(errors.jobPostUrl)}
            className={cn(
              "h-8 text-xs bg-background",
              errors.jobPostUrl && "border-red-500 focus-visible:ring-red-500"
            )}
          />
          {errors.jobPostUrl && (
            <p className="text-[11px] text-red-500 whitespace-normal">
              {errors.jobPostUrl}
            </p>
          )}
        </div>
      </TableCell>

      {/* 9. Company Website */}
      <TableCell className="min-w-[180px] align-top">
        <div className="space-y-1">
          <Input
            type="url"
            value={fields.companyWebsite}
            disabled={isSaving}
            onChange={(e) => updateField("companyWebsite", e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="https://company.com"
            aria-label="Company Website"
            aria-invalid={Boolean(errors.companyWebsite)}
            className={cn(
              "h-8 text-xs bg-background",
              errors.companyWebsite &&
                "border-red-500 focus-visible:ring-red-500"
            )}
          />
          {errors.companyWebsite && (
            <p className="text-[11px] text-red-500 whitespace-normal">
              {errors.companyWebsite}
            </p>
          )}
        </div>
      </TableCell>

      {/* 10. Contact Mail */}
      <TableCell className="min-w-[185px] align-top">
        <div className="space-y-1">
          <Input
            type="email"
            value={fields.contactEmail}
            disabled={isSaving}
            onChange={(e) => updateField("contactEmail", e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="recruiter@company.com"
            aria-label="Contact Mail"
            aria-invalid={Boolean(errors.contactEmail)}
            className={cn(
              "h-8 text-xs bg-background",
              errors.contactEmail && "border-red-500 focus-visible:ring-red-500"
            )}
          />
          {errors.contactEmail && (
            <p className="text-[11px] text-red-500 whitespace-normal">
              {errors.contactEmail}
            </p>
          )}
        </div>
      </TableCell>

      {/* 11. Job Description */}
      <TableCell className="min-w-[210px] align-top">
        <LongTextInlineCell
          value={fields.jobDescription}
          onChange={(val) => updateField("jobDescription", val)}
          placeholder="Job description..."
          label="Job Description"
          disabled={isSaving}
        />
      </TableCell>

      {/* 12. Notes */}
      <TableCell className="min-w-[210px] align-top">
        <LongTextInlineCell
          value={fields.notes}
          onChange={(val) => updateField("notes", val)}
          placeholder="Notes..."
          label="Notes"
          disabled={isSaving}
        />
      </TableCell>

      {/* 13. Resume */}
      <TableCell className="min-w-[185px] align-top">
        <div className="flex items-center gap-1">
          <Popover open={resumePopoverOpen} onOpenChange={setResumePopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                className="h-8 max-w-[155px] justify-start gap-1.5 bg-background px-2.5 text-xs font-normal"
              >
                {selectedResume ? (
                  <>
                    <FileText className="size-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                    <span className="truncate">{selectedResume.fileName}</span>
                  </>
                ) : (
                  <>
                    <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="text-muted-foreground">Select / Upload</span>
                  </>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-[380px] p-2">
              <ResumePicker
                value={fields.resumeId}
                onChange={(id) => updateField("resumeId", id)}
                resumes={resumes}
                onResumeUploaded={(uploaded) => {
                  onResumesChange([uploaded, ...resumes]);
                }}
                onResumeDeleted={(deletedId) => {
                  onResumesChange(resumes.filter((r) => r.id !== deletedId));
                }}
              />
            </PopoverContent>
          </Popover>
          {selectedResume && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isSaving}
              onClick={() => updateField("resumeId", null)}
              className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
              title="Clear selected resume"
              aria-label="Clear selected resume"
            >
              <X className="size-3.5" />
            </Button>
          )}
        </div>
      </TableCell>

      {/* 14. Cover Letter */}
      <TableCell className="min-w-[210px] align-top">
        <LongTextInlineCell
          value={fields.coverLetter}
          onChange={(val) => updateField("coverLetter", val)}
          placeholder="Cover letter..."
          label="Cover Letter"
          disabled={isSaving}
        />
      </TableCell>

      {/* Sticky Actions */}
      <TableCell className="sticky right-0 z-10 bg-indigo-50/95 backdrop-blur-xs dark:bg-indigo-950/90 text-right align-top shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)]">
        <div className="inline-flex items-center justify-end gap-1">
          <Button
            type="button"
            size="sm"
            disabled={isSaving}
            onClick={handleSave}
            className="h-8 gap-1 bg-indigo-600 px-2.5 text-xs text-white hover:bg-indigo-700"
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Check className="size-3.5" />
            )}
            <span>Save</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={isSaving}
            onClick={onCancel}
            className="size-8 text-muted-foreground hover:text-foreground"
            title="Cancel"
            aria-label="Cancel"
          >
            <X className="size-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
