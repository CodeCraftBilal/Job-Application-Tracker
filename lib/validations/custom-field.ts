import { z } from "zod";
import { CustomFieldType } from "@prisma/client";

export const customFieldSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Field name is required")
      .max(60, "Field name must be 60 characters or fewer"),
    type: z.nativeEnum(CustomFieldType),
    options: z.array(z.string().trim().min(1)).optional().default([]),
    isRequired: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (
      (data.type === CustomFieldType.SINGLE_SELECT ||
        data.type === CustomFieldType.MULTI_SELECT) &&
      data.options.length === 0
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["options"],
        message: "Add at least one option for select fields",
      });
    }
  });

export type CustomFieldFormValues = z.infer<typeof customFieldSchema>;

export const reorderCustomFieldsSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});
