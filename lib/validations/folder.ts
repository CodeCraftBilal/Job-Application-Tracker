import { z } from "zod";
import { isSafeHttpUrl } from "@/lib/utils";

export const safeOptionalUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === "" || val === undefined ? null : val))
  .refine((val) => val === null || isSafeHttpUrl(val), {
    message: "Please enter a valid http:// or https:// URL",
  });

export const safeOptionalEmailSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === "" || val === undefined ? null : val))
  .refine(
    (val) => val === null || z.string().email().safeParse(val).success,
    { message: "Please enter a valid email address" }
  );

export const folderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Folder name is required")
    .max(50, "Folder name must be 50 characters or fewer"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Please choose a valid hex color")
    .default("#6366f1"),
  icon: z
    .string()
    .trim()
    .min(1, "Icon is required")
    .max(30)
    .default("folder"),
});

export type FolderFormValues = z.infer<typeof folderSchema>;

export const deleteFolderSchema = z.object({
  targetFolderId: z.string().optional().nullable(),
});
