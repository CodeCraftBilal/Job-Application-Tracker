import { z } from "zod";
import {
  ApplicationStatus,
  CustomFieldType,
  EmploymentType,
} from "@prisma/client";
import { isSafeHttpUrl } from "@/lib/utils";
import {
  safeOptionalEmailSchema,
  safeOptionalUrlSchema,
} from "@/lib/validations/folder";
import type { CustomFieldDTO, CustomFieldInputValue } from "@/types";

const optionalTrimmedString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((val) => (val === "" || val === undefined ? null : val));

const optionalDateString = z
  .string()
  .optional()
  .nullable()
  .transform((val) => (val === "" || val === undefined ? null : val))
  .refine((val) => val === null || !Number.isNaN(Date.parse(val)), {
    message: "Please enter a valid date",
  });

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
  folderId: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val === "" || val === "none" || val === undefined ? null : val)),
  resumeId: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val === "" || val === "none" || val === undefined ? null : val)),
  jobPostUrl: safeOptionalUrlSchema,
  applicationDate: z
    .string()
    .min(1, "Application date is required")
    .refine((val) => !Number.isNaN(Date.parse(val)), {
      message: "Please enter a valid application date",
    }),
  status: z.nativeEnum(ApplicationStatus).default(ApplicationStatus.SAVED),
  jobDescription: optionalTrimmedString(20000),
  companyWebsite: safeOptionalUrlSchema,
  location: optionalTrimmedString(120),
  salary: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((val) => {
      if (val === "" || val === null || val === undefined) return null;
      const num = typeof val === "number" ? val : Number(val);
      return Number.isNaN(num) ? Number.NaN : num;
    })
    .refine((val) => val === null || (!Number.isNaN(val) && val >= 0), {
      message: "Salary must be a valid non-negative number",
    }),
  salaryCurrency: z.string().trim().min(3).max(3).default("USD"),
  employmentType: z
    .union([z.nativeEnum(EmploymentType), z.literal(""), z.literal("none"), z.null()])
    .optional()
    .transform((val) =>
      val === "" || val === "none" || val === undefined ? null : val
    ),
  notes: optionalTrimmedString(20000),
  contactPerson: optionalTrimmedString(120),
  contactEmail: safeOptionalEmailSchema,
  interviewDate: optionalDateString,
  followUpDate: optionalDateString,
  customValues: z
    .record(
      z.string(),
      z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()])
    )
    .optional()
    .default({}),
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

const PHONE_REGEX = /^[+\d][\d\s().-]{5,24}$/;

export function validateCustomFieldValues(
  fields: CustomFieldDTO[],
  rawValues: Record<string, CustomFieldInputValue>
): {
  valid: boolean;
  errors: Record<string, string>;
  normalized: Record<string, CustomFieldInputValue>;
} {
  const errors: Record<string, string> = {};
  const normalized: Record<string, CustomFieldInputValue> = {};

  for (const field of fields) {
    const raw = rawValues[field.id];
    const isEmpty =
      raw === undefined ||
      raw === null ||
      (typeof raw === "string" && raw.trim() === "") ||
      (Array.isArray(raw) && raw.length === 0);

    if (field.type === CustomFieldType.CHECKBOX) {
      const checked = Boolean(raw);
      if (field.isRequired && !checked) {
        errors[field.id] = `${field.name} must be checked`;
      }
      normalized[field.id] = checked;
      continue;
    }

    if (isEmpty) {
      if (field.isRequired) {
        errors[field.id] = `${field.name} is required`;
      }
      normalized[field.id] = null;
      continue;
    }

    switch (field.type) {
      case CustomFieldType.SHORT_TEXT:
      case CustomFieldType.LONG_TEXT: {
        const text = String(raw).trim();
        const limit = field.type === CustomFieldType.SHORT_TEXT ? 250 : 10000;
        if (text.length > limit) {
          errors[field.id] = `${field.name} must be ${limit} characters or fewer`;
        } else {
          normalized[field.id] = text;
        }
        break;
      }
      case CustomFieldType.NUMBER:
      case CustomFieldType.CURRENCY: {
        const num = typeof raw === "number" ? raw : Number(String(raw).trim());
        if (Number.isNaN(num)) {
          errors[field.id] = `${field.name} must be a valid number`;
        } else if (field.type === CustomFieldType.CURRENCY && num < 0) {
          errors[field.id] = `${field.name} cannot be negative`;
        } else {
          normalized[field.id] = num;
        }
        break;
      }
      case CustomFieldType.EMAIL: {
        const email = String(raw).trim();
        if (!z.string().email().safeParse(email).success) {
          errors[field.id] = `${field.name} must be a valid email address`;
        } else {
          normalized[field.id] = email;
        }
        break;
      }
      case CustomFieldType.URL: {
        const url = String(raw).trim();
        if (!isSafeHttpUrl(url)) {
          errors[field.id] = `${field.name} must be a valid http:// or https:// URL`;
        } else {
          normalized[field.id] = url;
        }
        break;
      }
      case CustomFieldType.PHONE: {
        const phone = String(raw).trim();
        if (!PHONE_REGEX.test(phone)) {
          errors[field.id] = `${field.name} must be a valid phone number`;
        } else {
          normalized[field.id] = phone;
        }
        break;
      }
      case CustomFieldType.DATE:
      case CustomFieldType.DATETIME: {
        const str = String(raw).trim();
        if (Number.isNaN(Date.parse(str))) {
          errors[field.id] = `${field.name} must be a valid date`;
        } else {
          normalized[field.id] = str;
        }
        break;
      }
      case CustomFieldType.SINGLE_SELECT: {
        const selected = String(raw).trim();
        if (field.options.length > 0 && !field.options.includes(selected)) {
          errors[field.id] = `Invalid option selected for ${field.name}`;
        } else {
          normalized[field.id] = selected;
        }
        break;
      }
      case CustomFieldType.MULTI_SELECT: {
        const arr = Array.isArray(raw)
          ? raw.map((item) => String(item).trim()).filter(Boolean)
          : [];
        const invalid =
          field.options.length > 0 &&
          arr.some((item) => !field.options.includes(item));
        if (invalid) {
          errors[field.id] = `Invalid option selected for ${field.name}`;
        } else if (field.isRequired && arr.length === 0) {
          errors[field.id] = `${field.name} requires at least one selection`;
        } else {
          normalized[field.id] = arr;
        }
        break;
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalized,
  };
}
