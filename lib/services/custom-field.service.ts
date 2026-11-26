import "server-only";
import { prisma } from "@/lib/prisma";
import type { CustomFieldFormValues } from "@/lib/validations/custom-field";
import type { CustomFieldDTO } from "@/types";

function parseOptions(options: unknown): string[] {
  if (!Array.isArray(options)) return [];
  return options.map((item) => String(item)).filter(Boolean);
}

export function mapCustomField(field: {
  id: string;
  name: string;
  type: CustomFieldDTO["type"];
  options: unknown;
  isRequired: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}): CustomFieldDTO {
  return {
    id: field.id,
    name: field.name,
    type: field.type,
    options: parseOptions(field.options),
    isRequired: field.isRequired,
    order: field.order,
    createdAt: field.createdAt.toISOString(),
    updatedAt: field.updatedAt.toISOString(),
  };
}

export async function getUserCustomFields(
  userId: string
): Promise<CustomFieldDTO[]> {
  const fields = await prisma.customField.findMany({
    where: { userId },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  return fields.map(mapCustomField);
}

export async function createCustomField(
  userId: string,
  data: CustomFieldFormValues
): Promise<CustomFieldDTO> {
  const existing = await prisma.customField.findFirst({
    where: { userId, name: { equals: data.name, mode: "insensitive" } },
  });
  if (existing) {
    throw new Error("A custom field with this name already exists");
  }

  const maxOrder = await prisma.customField.aggregate({
    where: { userId },
    _max: { order: true },
  });

  const supportsOptions =
    data.type === "SINGLE_SELECT" || data.type === "MULTI_SELECT";

  const created = await prisma.customField.create({
    data: {
      userId,
      name: data.name,
      type: data.type,
      options: supportsOptions ? data.options : undefined,
      isRequired: data.isRequired,
      order: (maxOrder._max.order ?? 0) + 1,
    },
  });

  return mapCustomField(created);
}

export async function updateCustomField(
  userId: string,
  fieldId: string,
  data: CustomFieldFormValues
): Promise<CustomFieldDTO> {
  const field = await prisma.customField.findFirst({
    where: { id: fieldId, userId },
  });
  if (!field) {
    throw new Error("Custom field not found");
  }

  const duplicate = await prisma.customField.findFirst({
    where: {
      userId,
      id: { not: fieldId },
      name: { equals: data.name, mode: "insensitive" },
    },
  });
  if (duplicate) {
    throw new Error("Another custom field with this name already exists");
  }

  const supportsOptions =
    data.type === "SINGLE_SELECT" || data.type === "MULTI_SELECT";

  const updated = await prisma.customField.update({
    where: { id: fieldId },
    data: {
      name: data.name,
      type: data.type,
      options: supportsOptions ? data.options : [],
      isRequired: data.isRequired,
    },
  });

  return mapCustomField(updated);
}

export async function deleteCustomField(
  userId: string,
  fieldId: string
): Promise<void> {
  const field = await prisma.customField.findFirst({
    where: { id: fieldId, userId },
  });
  if (!field) {
    throw new Error("Custom field not found");
  }

  await prisma.customField.delete({
    where: { id: fieldId },
  });
}

export async function reorderCustomFields(
  userId: string,
  orderedIds: string[]
): Promise<CustomFieldDTO[]> {
  const userFields = await prisma.customField.findMany({
    where: { userId },
    select: { id: true },
  });
  const ownedIds = new Set(userFields.map((f) => f.id));

  for (const id of orderedIds) {
    if (!ownedIds.has(id)) {
      throw new Error("Invalid custom field ID in reorder list");
    }
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.customField.update({
        where: { id },
        data: { order: index + 1 },
      })
    )
  );

  return getUserCustomFields(userId);
}
