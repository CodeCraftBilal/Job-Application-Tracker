import "server-only";
import { prisma } from "@/lib/prisma";
import { DEFAULT_FOLDERS } from "@/lib/config/folders";
import type { FolderFormValues } from "@/lib/validations/folder";
import type { FolderDTO } from "@/types";

function mapFolder(folder: {
  id: string;
  name: string;
  color: string;
  icon: string;
  isDefault: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
  _count: { applications: number };
}): FolderDTO {
  return {
    id: folder.id,
    name: folder.name,
    color: folder.color,
    icon: folder.icon,
    isDefault: folder.isDefault,
    order: folder.order,
    applicationCount: folder._count.applications,
    createdAt: folder.createdAt.toISOString(),
    updatedAt: folder.updatedAt.toISOString(),
  };
}

export async function seedDefaultFoldersForUser(userId: string): Promise<void> {
  await prisma.folder.createMany({
    data: DEFAULT_FOLDERS.map((folder) => ({
      userId,
      name: folder.name,
      color: folder.color,
      icon: folder.icon,
      order: folder.order,
      isDefault: true,
    })),
    skipDuplicates: true,
  });
}

export async function getUserFolders(userId: string): Promise<FolderDTO[]> {
  const folders = await prisma.folder.findMany({
    where: { userId },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
    include: {
      _count: {
        select: { applications: true },
      },
    },
  });
  return folders.map(mapFolder);
}

export async function createFolder(
  userId: string,
  data: FolderFormValues
): Promise<FolderDTO> {
  const existing = await prisma.folder.findFirst({
    where: { userId, name: { equals: data.name, mode: "insensitive" } },
  });
  if (existing) {
    throw new Error("A folder with this name already exists");
  }

  const maxOrder = await prisma.folder.aggregate({
    where: { userId },
    _max: { order: true },
  });

  const created = await prisma.folder.create({
    data: {
      userId,
      name: data.name,
      color: data.color,
      icon: data.icon,
      order: (maxOrder._max.order ?? 0) + 1,
      isDefault: false,
    },
    include: {
      _count: { select: { applications: true } },
    },
  });

  return mapFolder(created);
}

export async function updateFolder(
  userId: string,
  folderId: string,
  data: FolderFormValues
): Promise<FolderDTO> {
  const folder = await prisma.folder.findFirst({
    where: { id: folderId, userId },
  });
  if (!folder) {
    throw new Error("Folder not found");
  }

  const duplicate = await prisma.folder.findFirst({
    where: {
      userId,
      id: { not: folderId },
      name: { equals: data.name, mode: "insensitive" },
    },
  });
  if (duplicate) {
    throw new Error("Another folder with this name already exists");
  }

  const updated = await prisma.folder.update({
    where: { id: folderId },
    data: {
      name: data.name,
      color: data.color,
      icon: data.icon,
    },
    include: {
      _count: { select: { applications: true } },
    },
  });

  return mapFolder(updated);
}

export async function deleteFolder(
  userId: string,
  folderId: string,
  targetFolderId?: string | null
): Promise<void> {
  const folder = await prisma.folder.findFirst({
    where: { id: folderId, userId },
  });
  if (!folder) {
    throw new Error("Folder not found");
  }

  const resolvedTargetId =
    targetFolderId && targetFolderId !== "none" && targetFolderId !== folderId
      ? targetFolderId
      : null;

  if (resolvedTargetId) {
    const targetFolder = await prisma.folder.findFirst({
      where: { id: resolvedTargetId, userId },
    });
    if (!targetFolder) {
      throw new Error("Destination folder not found");
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.jobApplication.updateMany({
      where: { userId, folderId },
      data: { folderId: resolvedTargetId },
    });

    await tx.folder.delete({
      where: { id: folderId },
    });
  });
}
