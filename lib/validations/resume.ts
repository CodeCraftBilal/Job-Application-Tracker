import { z } from "zod";

export const USER_STORAGE_QUOTA_BYTES = 25 * 1024 * 1024; // 25 MB total per user
export const MAX_RESUME_FILE_SIZE = USER_STORAGE_QUOTA_BYTES; // Up to 25 MB (bounded by remaining user quota)

const safePdfFileNameSchema = z
  .string()
  .trim()
  .min(1, "Resume filename is required")
  .max(200, "Filename must be 200 characters or fewer")
  .refine((name) => !/[\\/\0]/.test(name), {
    message: "Invalid characters in resume filename",
  })
  .refine((name) => name.toLowerCase().endsWith(".pdf"), {
    message: "Only PDF resume files (.pdf) are allowed",
  });

export const createResumeSignedUploadSchema = z.object({
  fileName: safePdfFileNameSchema,
  fileSize: z
    .number()
    .int()
    .positive("Resume file cannot be empty")
    .max(
      MAX_RESUME_FILE_SIZE,
      "Resume PDF cannot exceed your 25 MB storage quota"
    ),
  contentType: z
    .string()
    .trim()
    .refine(
      (type) => type === "application/pdf" || type === "",
      "Only PDF files (application/pdf) are allowed"
    )
    .default("application/pdf"),
});

export const confirmResumeUploadSchema = z.object({
  fileName: safePdfFileNameSchema,
  storagePath: z
    .string()
    .trim()
    .min(1, "Storage path is required")
    .refine((path) => path.toLowerCase().endsWith(".pdf"), {
      message: "Invalid resume storage path",
    }),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(
      MAX_RESUME_FILE_SIZE,
      "Resume PDF cannot exceed your 25 MB storage quota"
    ),
  contentType: z
    .string()
    .trim()
    .refine(
      (type) => type === "application/pdf" || type === "",
      "Only PDF files (application/pdf) are allowed"
    )
    .default("application/pdf"),
});

export type CreateResumeSignedUploadInput = z.infer<
  typeof createResumeSignedUploadSchema
>;
export type ConfirmResumeUploadInput = z.infer<
  typeof confirmResumeUploadSchema
>;
