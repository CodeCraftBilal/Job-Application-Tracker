import { z } from "zod";
import { ApplicationStatus, EmploymentType } from "@prisma/client";
import {
  safeOptionalEmailSchema,
  safeOptionalUrlSchema,
} from "@/lib/validations/folder";

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((val) => (val === "" || val === undefined ? null : val));

export const applicationSchema = z.object({
  jobTitle: z
    .string()
    .trim()
    .min(1, "Job title is required")
    .max(120, "Job title must be 120 characters or fewer"),
  companyName: z
    .string()
    .trim()
    .min(1, "Company name is required")
    .max(120, "Company name must be 120 characters or fewer"),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.APPLIED),
  applicationDate: z
    .string()
    .min(1, "Application date is required")
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Please enter a valid application date",
    }),
  employmentType: z
    .nativeEnum(EmploymentType, {
      error: "Employment type is required",
    })
    .default(EmploymentType.FULL_TIME),
  folderId: z
    .string()
    .optional()
    .nullable()
    .transform((val) =>
      val === "" || val === "none" || val === undefined ? null : val
    ),
  location: optionalTrimmedString(120),
  jobPostUrl: safeOptionalUrlSchema,
  companyWebsite: safeOptionalUrlSchema,
  contactEmail: safeOptionalEmailSchema,
  jobDescription: optionalTrimmedString(20000),
  notes: optionalTrimmedString(20000),
  resumeId: z
    .string()
    .optional()
    .nullable()
    .transform((val) =>
      val === "" || val === "none" || val === undefined ? null : val
    ),
  coverLetter: optionalTrimmedString(20000),
});

export type ApplicationFormValues = z.infer<typeof applicationSchema>;

export const applicationStatusUpdateSchema = z.object({
  status: z.nativeEnum(ApplicationStatus),
  note: optionalTrimmedString(300),
});

export const applicationFolderMoveSchema = z.object({
  folderId: z
    .string()
    .nullable()
    .transform((val) => (val === "" || val === "none" ? null : val)),
});
