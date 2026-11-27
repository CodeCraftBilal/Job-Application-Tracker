"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ApplicationStatus, EmploymentType } from "@prisma/client";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { DynamicFieldInput } from "@/components/custom-fields/dynamic-field-input";
import { ResumePicker } from "@/components/applications/resume-picker";
import {
  APPLICATION_STATUS_LIST,
  EMPLOYMENT_TYPE_OPTIONS,
} from "@/lib/config/application-status";
import { toDateInputValue } from "@/lib/utils";
import {
  applicationSchema,
  validateCustomFieldValues,
} from "@/lib/validations/application";
import type {
  CustomFieldDTO,
  CustomFieldInputValue,
  FolderDTO,
  JobApplicationDetailDTO,
  ResumeDTO,
} from "@/types";

interface ApplicationFormFields {
  jobTitle: string;
  companyName: string;
  folderId: string;
  jobPostUrl: string;
  applicationDate: string;
  status: ApplicationStatus;
  jobDescription: string;
  companyWebsite: string;
  location: string;
  salary: string;
  salaryCurrency: string;
  employmentType: string;
  notes: string;
  contactPerson: string;
  contactEmail: string;
  interviewDate: string;
  followUpDate: string;
}

interface ApplicationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folders: FolderDTO[];
  customFields: CustomFieldDTO[];
  resumes: ResumeDTO[];
  onResumesChange?: (resumes: ResumeDTO[]) => void;
  initialData?: JobApplicationDetailDTO | null;
  defaultFolderId?: string | null;
  onSaved: (saved: JobApplicationDetailDTO) => void;
}

function buildDefaultFormValues(
  initialData?: JobApplicationDetailDTO | null,
  defaultFolderId?: string | null
): ApplicationFormFields {
  return {
    jobTitle: initialData?.jobTitle ?? "",
    companyName: initialData?.companyName ?? "",
    folderId: initialData?.folderId ?? defaultFolderId ?? "none",
    jobPostUrl: initialData?.jobPostUrl ?? "",
    applicationDate: initialData?.applicationDate
      ? toDateInputValue(initialData.applicationDate)
      : toDateInputValue(new Date()),
    status: initialData?.status ?? ApplicationStatus.SAVED,
    jobDescription: initialData?.jobDescription ?? "",
    companyWebsite: initialData?.companyWebsite ?? "",
    location: initialData?.location ?? "",
    salary:
      initialData?.salary !== null && initialData?.salary !== undefined
        ? String(initialData.salary)
        : "",
    salaryCurrency: initialData?.salaryCurrency ?? "USD",
    employmentType: initialData?.employmentType ?? "none",
    notes: initialData?.notes ?? "",
    contactPerson: initialData?.contactPerson ?? "",
    contactEmail: initialData?.contactEmail ?? "",
    interviewDate: initialData?.interviewDate
      ? toDateInputValue(initialData.interviewDate)
      : "",
    followUpDate: initialData?.followUpDate
      ? toDateInputValue(initialData.followUpDate)
      : "",
  };
}

function buildInitialCustomValues(
  customFields: CustomFieldDTO[],
  initialData?: JobApplicationDetailDTO | null
): Record<string, CustomFieldInputValue> {
  const map: Record<string, CustomFieldInputValue> = {};
  for (const field of customFields) {
    const existing = initialData?.customFieldValues.find(
      (item) => item.customFieldId === field.id
    );
    if (existing) {
      map[field.id] = existing.value;
    } else if (field.type === "CHECKBOX") {
      map[field.id] = false;
    } else if (field.type === "MULTI_SELECT") {
      map[field.id] = [];
    } else {
      map[field.id] = null;
    }
  }
  return map;
}

export function ApplicationFormDialog({
  open,
  onOpenChange,
  folders,
  customFields,
  resumes,
  onResumesChange,
  initialData,
  defaultFolderId,
  onSaved,
}: ApplicationFormDialogProps) {
  const isEditing = Boolean(initialData?.id);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resumeId, setResumeId] = useState<string | null>(
    initialData?.resumeId ?? null
  );
  const [localResumes, setLocalResumes] = useState<ResumeDTO[]>(resumes);
  const [customValues, setCustomValues] = useState<
    Record<string, CustomFieldInputValue>
  >(() => buildInitialCustomValues(customFields, initialData));
  const [customErrors, setCustomErrors] = useState<Record<string, string>>({});

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ApplicationFormFields>({
    defaultValues: buildDefaultFormValues(initialData, defaultFolderId),
  });

  const watchedFolder = useWatch({ control, name: "folderId" });
  const watchedStatus = useWatch({ control, name: "status" });
  const watchedEmploymentType = useWatch({ control, name: "employmentType" });

  const onSubmit = async (formValues: ApplicationFormFields) => {
    clearErrors();
    setCustomErrors({});

    const parsed = applicationSchema.safeParse({
      ...formValues,
      folderId: formValues.folderId === "none" ? null : formValues.folderId,
      resumeId,
      employmentType:
        formValues.employmentType === "none"
          ? null
          : (formValues.employmentType as EmploymentType),
      salary: formValues.salary === "" ? null : Number(formValues.salary),
      customValues,
    });

    const customValidation = validateCustomFieldValues(
      customFields,
      customValues
    );

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const fieldName = issue.path[0] as keyof ApplicationFormFields | undefined;
        if (fieldName) {
          setError(fieldName, { message: issue.message });
        }
      }
    }

    if (!customValidation.valid) {
      setCustomErrors(customValidation.errors);
    }

    if (!parsed.success || !customValidation.valid) {
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    try {
      setIsSubmitting(true);
      const endpoint = isEditing
        ? `/api/applications/${initialData!.id}`
        : "/api/applications";
      const method = isEditing ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...parsed.data,
          customValues: customValidation.normalized,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to save application");
      }

      toast.success(
        isEditing
          ? "Application updated successfully"
          : "Application created successfully"
      );
      onSaved(data.application);
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save application"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Job Application" : "Add Job Application"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update application details, status, dates, and custom fields."
              : "Track a new opportunity with default and custom fields."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="jobTitle">
                Job Title <span className="text-destructive">*</span>
              </Label>
              <Input
                id="jobTitle"
                placeholder="e.g. Senior Frontend Engineer"
                {...register("jobTitle")}
              />
              {errors.jobTitle && (
                <p className="text-xs text-destructive">
                  {errors.jobTitle.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="companyName">
                Company Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="companyName"
                placeholder="e.g. Linear"
                {...register("companyName")}
              />
              {errors.companyName && (
                <p className="text-xs text-destructive">
                  {errors.companyName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="status">Application Status</Label>
              <Select
                value={watchedStatus}
                onValueChange={(val) =>
                  setValue("status", val as ApplicationStatus)
                }
              >
                <SelectTrigger id="status">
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
              <Label htmlFor="folderId">Folder</Label>
              <Select
                value={watchedFolder}
                onValueChange={(val) => setValue("folderId", val)}
              >
                <SelectTrigger id="folderId">
                  <SelectValue placeholder="Select folder" />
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

            <div className="space-y-1.5">
              <Label htmlFor="applicationDate">
                Application Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="applicationDate"
                type="date"
                {...register("applicationDate")}
              />
              {errors.applicationDate && (
                <p className="text-xs text-destructive">
                  {errors.applicationDate.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="employmentType">Employment Type</Label>
              <Select
                value={watchedEmploymentType}
                onValueChange={(val) => setValue("employmentType", val)}
              >
                <SelectTrigger id="employmentType">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Not specified</SelectItem>
                  {EMPLOYMENT_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                placeholder="e.g. Remote / San Francisco, CA"
                {...register("location")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="salary">Salary (USD)</Label>
              <Input
                id="salary"
                type="number"
                min="0"
                step="any"
                placeholder="e.g. 145000"
                {...register("salary")}
              />
              {errors.salary && (
                <p className="text-xs text-destructive">
                  {errors.salary.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="jobPostUrl">Job Post Link</Label>
              <Input
                id="jobPostUrl"
                type="url"
                placeholder="https://company.com/careers/role"
                {...register("jobPostUrl")}
              />
              {errors.jobPostUrl && (
                <p className="text-xs text-destructive">
                  {errors.jobPostUrl.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="companyWebsite">Company Website</Label>
              <Input
                id="companyWebsite"
                type="url"
                placeholder="https://company.com"
                {...register("companyWebsite")}
              />
              {errors.companyWebsite && (
                <p className="text-xs text-destructive">
                  {errors.companyWebsite.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contactPerson">Contact Person</Label>
              <Input
                id="contactPerson"
                placeholder="e.g. Alex Rivera (Recruiter)"
                {...register("contactPerson")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="contactEmail">Contact Email</Label>
              <Input
                id="contactEmail"
                type="email"
                placeholder="recruiter@company.com"
                {...register("contactEmail")}
              />
              {errors.contactEmail && (
                <p className="text-xs text-destructive">
                  {errors.contactEmail.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="interviewDate">Interview Date</Label>
              <Input
                id="interviewDate"
                type="date"
                {...register("interviewDate")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="followUpDate">Follow-up Date</Label>
              <Input
                id="followUpDate"
                type="date"
                {...register("followUpDate")}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="jobDescription">Job Description</Label>
              <Textarea
                id="jobDescription"
                rows={3}
                placeholder="Paste role requirements, responsibilities, or key highlights..."
                {...register("jobDescription")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                rows={3}
                placeholder="Interview prep notes, referral details, or next steps..."
                {...register("notes")}
              />
            </div>

            <ResumePicker
              value={resumeId}
              onChange={setResumeId}
              resumes={localResumes}
              onResumeUploaded={(uploaded) => {
                const next = [uploaded, ...localResumes];
                setLocalResumes(next);
                onResumesChange?.(next);
              }}
              onResumeDeleted={(deletedId) => {
                const next = localResumes.filter((r) => r.id !== deletedId);
                setLocalResumes(next);
                onResumesChange?.(next);
              }}
            />
          </div>

          {customFields.length > 0 && (
            <>
              <Separator />
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold">Custom Fields</h3>
                  <p className="text-xs text-muted-foreground">
                    Your personalized tracking fields
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {customFields.map((field) => (
                    <div
                      key={field.id}
                      className={
                        field.type === "LONG_TEXT" ||
                        field.type === "MULTI_SELECT"
                          ? "sm:col-span-2"
                          : ""
                      }
                    >
                      <DynamicFieldInput
                        field={field}
                        value={customValues[field.id] ?? null}
                        onChange={(nextVal) =>
                          setCustomValues((prev) => ({
                            ...prev,
                            [field.id]: nextVal,
                          }))
                        }
                        error={customErrors[field.id]}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              <span>
                {isEditing ? "Save Changes" : "Create Application"}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
