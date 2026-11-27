import { z } from "zod";

export const MAX_RESUME_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const createResumeSignedUploadSchema = z.object({
  fileName: z
    .string()
    .trim()
    .min(1, "Resume filename is required")
    .max(200, "Filename must be 200 characters or fewer")
    .refine((name) => name.toLowerCase().endsWith(".pdf"), {
      message: "Resume must be a PDF file (.pdf)",
    }),
  fileSize: z
    .number()
    .int()
    .positive("Resume file cannot be empty")
    .max(MAX_RESUME_FILE_SIZE, "Resume PDF must be 10 MB or smaller"),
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
  fileName: z
    .string()
    .trim()
    .min(1, "Resume filename is required")
    .max(200)
    .refine((name) => name.toLowerCase().endsWith(".pdf"), {
      message: "Resume must be a PDF file (.pdf)",
    }),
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
    .max(MAX_RESUME_FILE_SIZE, "Resume PDF must be 10 MB or smaller"),
  contentType: z
    .string()
    .trim()
    .refine(
      (type) => type === "application/pdf" || type === "",
      "Only PDF files are allowed"
    )
    .default("application/pdf"),
});

export type CreateResumeSignedUploadInput = z.infer<
  typeof createResumeSignedUploadSchema
>;
export type ConfirmResumeUploadInput = z.infer<
  typeof confirmResumeUploadSchema
>;
