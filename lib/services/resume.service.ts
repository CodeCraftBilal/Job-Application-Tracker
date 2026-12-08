import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getResumeBucketName, getSupabaseAdmin } from "@/lib/supabase-admin";
import { formatFileSize } from "@/lib/utils";
import {
  MAX_RESUME_FILE_SIZE,
  USER_STORAGE_QUOTA_BYTES,
  type ConfirmResumeUploadInput,
  type CreateResumeSignedUploadInput,
} from "@/lib/validations/resume";
import type { ResumeDTO, UserStorageUsageDTO } from "@/types";

const STALE_UNCONFIRMED_UPLOAD_MS = 15 * 60 * 1000; // 15 minutes

let bucketEnsured = false;

export class ResumeStorageError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ResumeStorageError";
    this.statusCode = statusCode;
  }
}

export function buildQuotaExceededMessage(
  usedBytes: number,
  quotaBytes: number,
  incomingBytes: number
): string {
  const remaining = Math.max(0, quotaBytes - usedBytes);
  if (remaining === 0) {
    return `Your ${formatFileSize(quotaBytes)} resume storage quota is full (${formatFileSize(usedBytes)} used). Delete an existing resume in Settings to free up space.`;
  }
  return `Storage quota exceeded: this file is ${formatFileSize(incomingBytes)}, but you only have ${formatFileSize(remaining)} remaining of your ${formatFileSize(quotaBytes)} quota.`;
}

function buildStorageUsage(
  usedBytes: number,
  quotaBytes: number,
  resumeCount: number
): UserStorageUsageDTO {
  const safeUsed = Math.max(0, usedBytes);
  const safeQuota = quotaBytes > 0 ? quotaBytes : USER_STORAGE_QUOTA_BYTES;
  const remainingBytes = Math.max(0, safeQuota - safeUsed);
  const usagePercent = Math.min(
    100,
    Math.round((safeUsed / safeQuota) * 1000) / 10
  );

  return {
    usedBytes: safeUsed,
    quotaBytes: safeQuota,
    remainingBytes,
    usagePercent,
    resumeCount,
  };
}

function mapResume(resume: {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  createdAt: Date;
  _count?: { applications: number };
}): ResumeDTO {
  return {
    id: resume.id,
    fileName: resume.fileName,
    fileSize: resume.fileSize,
    mimeType: resume.mimeType,
    createdAt: resume.createdAt.toISOString(),
    applicationCount: resume._count?.applications,
  };
}

function sanitizeFileBaseName(fileName: string): string {
  const withoutExt = fileName.replace(/\.pdf$/i, "");
  const cleaned = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "resume";
}

export async function ensureResumeBucketExists(): Promise<void> {
  if (bucketEnsured) return;

  const supabase = getSupabaseAdmin();
  const bucket = getResumeBucketName();
  const { data, error } = await supabase.storage.getBucket(bucket);

  if (data && !error) {
    const needsUpdate =
      data.public !== false ||
      data.file_size_limit !== MAX_RESUME_FILE_SIZE ||
      !data.allowed_mime_types ||
      data.allowed_mime_types.length !== 1 ||
      data.allowed_mime_types[0] !== "application/pdf";

    if (needsUpdate) {
      const { error: updateError } = await supabase.storage.updateBucket(
        bucket,
        {
          public: false,
          allowedMimeTypes: ["application/pdf"],
          fileSizeLimit: MAX_RESUME_FILE_SIZE,
        }
      );
      if (updateError) {
        throw new Error(
          `Failed to update Supabase storage bucket "${bucket}": ${updateError.message}`
        );
      }
    }

    bucketEnsured = true;
    return;
  }

  const { error: createError } = await supabase.storage.createBucket(bucket, {
    public: false,
    allowedMimeTypes: ["application/pdf"],
    fileSizeLimit: MAX_RESUME_FILE_SIZE,
  });

  if (
    createError &&
    !createError.message.toLowerCase().includes("already exists")
  ) {
    throw new Error(
      `Failed to prepare Supabase storage bucket "${bucket}": ${createError.message}`
    );
  }

  bucketEnsured = true;
}

async function cleanupStaleUnconfirmedFiles(userId: string): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();
    const bucket = getResumeBucketName();
    const [{ data: storageFiles }, dbResumes] = await Promise.all([
      supabase.storage.from(bucket).list(userId, { limit: 100 }),
      prisma.resume.findMany({
        where: { userId },
        select: { storagePath: true },
      }),
    ]);

    if (!storageFiles || storageFiles.length === 0) return;

    const knownPaths = new Set(dbResumes.map((r) => r.storagePath));
    const cutoff = Date.now() - STALE_UNCONFIRMED_UPLOAD_MS;
    const stalePaths: string[] = [];

    for (const file of storageFiles) {
      if (!file.name || file.id === null) continue;
      const fullPath = `${userId}/${file.name}`;
      if (knownPaths.has(fullPath)) continue;

      const createdMs = file.created_at ? Date.parse(file.created_at) : NaN;
      if (!Number.isNaN(createdMs) && createdMs < cutoff) {
        stalePaths.push(fullPath);
      }
    }

    if (stalePaths.length > 0) {
      await supabase.storage.from(bucket).remove(stalePaths);
    }
  } catch {
    // Best-effort orphan cleanup; never block user requests
  }
}

async function verifyUploadedPdfHeader(
  bucket: string,
  storagePath: string
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(storagePath, 60);

  if (error || !data?.signedUrl) {
    return false;
  }

  const response = await fetch(data.signedUrl, {
    headers: { Range: "bytes=0-4" },
  });

  if (!response.ok || !response.body) {
    return false;
  }

  const reader = response.body.getReader();
  const header = new Uint8Array(5);
  let filled = 0;

  try {
    while (filled < 5) {
      const { done, value } = await reader.read();
      if (done || !value) break;
      const toCopy = Math.min(5 - filled, value.byteLength);
      header.set(value.subarray(0, toCopy), filled);
      filled += toCopy;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }

  // "%PDF-" in ASCII: 0x25 0x50 0x44 0x46 0x2D
  return (
    filled === 5 &&
    header[0] === 0x25 &&
    header[1] === 0x50 &&
    header[2] === 0x44 &&
    header[3] === 0x46 &&
    header[4] === 0x2d
  );
}

export async function getUserStorageUsage(
  userId: string
): Promise<UserStorageUsageDTO> {
  const [user, aggregate] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { storageQuotaBytes: true },
    }),
    prisma.resume.aggregate({
      where: { userId },
      _sum: { fileSize: true },
      _count: { _all: true },
    }),
  ]);

  const quotaBytes = user?.storageQuotaBytes ?? USER_STORAGE_QUOTA_BYTES;
  const usedBytes = aggregate._sum.fileSize ?? 0;
  const resumeCount = aggregate._count._all ?? 0;

  return buildStorageUsage(usedBytes, quotaBytes, resumeCount);
}

export async function getUserResumesWithStorage(
  userId: string
): Promise<{ resumes: ResumeDTO[]; storage: UserStorageUsageDTO }> {
  const [user, rows] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { storageQuotaBytes: true },
    }),
    prisma.resume.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { applications: true },
        },
      },
    }),
  ]);

  const resumes = rows.map(mapResume);
  const usedBytes = rows.reduce((sum, item) => sum + item.fileSize, 0);
  const quotaBytes = user?.storageQuotaBytes ?? USER_STORAGE_QUOTA_BYTES;

  return {
    resumes,
    storage: buildStorageUsage(usedBytes, quotaBytes, resumes.length),
  };
}

export async function listUserResumes(userId: string): Promise<ResumeDTO[]> {
  const resumes = await prisma.resume.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { applications: true },
      },
    },
  });

  return resumes.map(mapResume);
}

export async function createResumeSignedUpload(
  userId: string,
  input: CreateResumeSignedUploadInput
): Promise<{
  signedUrl: string;
  token: string;
  storagePath: string;
  storage: UserStorageUsageDTO;
}> {
  await ensureResumeBucketExists();
  void cleanupStaleUnconfirmedFiles(userId);

  const storage = await getUserStorageUsage(userId);
  if (storage.usedBytes + input.fileSize > storage.quotaBytes) {
    throw new ResumeStorageError(
      buildQuotaExceededMessage(
        storage.usedBytes,
        storage.quotaBytes,
        input.fileSize
      ),
      413
    );
  }

  const supabase = getSupabaseAdmin();
  const bucket = getResumeBucketName();
  const safeBase = sanitizeFileBaseName(input.fileName);
  const storagePath = `${userId}/${Date.now()}-${crypto.randomUUID()}-${safeBase}.pdf`;

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath, { upsert: false });

  if (error || !data) {
    throw new Error(
      error?.message || "Could not generate signed upload URL for resume"
    );
  }

  return {
    signedUrl: data.signedUrl,
    token: data.token,
    storagePath: data.path,
    storage,
  };
}

export async function confirmResumeUpload(
  userId: string,
  input: ConfirmResumeUploadInput
): Promise<{ resume: ResumeDTO; storage: UserStorageUsageDTO }> {
  const prefix = `${userId}/`;
  if (!input.storagePath.startsWith(prefix)) {
    throw new ResumeStorageError(
      "Invalid resume storage path for current user",
      400
    );
  }

  const objectName = input.storagePath.slice(prefix.length);
  if (
    !objectName ||
    objectName.includes("/") ||
    objectName.includes("\\") ||
    objectName.includes("..") ||
    !objectName.toLowerCase().endsWith(".pdf")
  ) {
    throw new ResumeStorageError("Invalid resume storage path", 400);
  }

  const existingRecord = await prisma.resume.findUnique({
    where: { storagePath: input.storagePath },
    select: { id: true },
  });
  if (existingRecord) {
    throw new ResumeStorageError(
      "This resume file has already been registered",
      409
    );
  }

  const supabase = getSupabaseAdmin();
  const bucket = getResumeBucketName();

  const removeUnconfirmedObject = async () => {
    await supabase.storage
      .from(bucket)
      .remove([input.storagePath])
      .catch(() => undefined);
  };

  const { data: files, error: listError } = await supabase.storage
    .from(bucket)
    .list(userId, { limit: 50, search: objectName });

  if (listError) {
    throw new Error(`Could not verify uploaded file: ${listError.message}`);
  }

  const uploadedObject = files?.find((file) => file.name === objectName);
  if (!uploadedObject) {
    throw new ResumeStorageError(
      "Uploaded resume file was not found in storage. Please try uploading again.",
      400
    );
  }

  const actualSize = Number(
    uploadedObject.metadata?.size ??
      uploadedObject.metadata?.contentLength ??
      0
  );
  const actualMime = String(
    uploadedObject.metadata?.mimetype ?? ""
  ).toLowerCase();

  if (!Number.isFinite(actualSize) || actualSize <= 0) {
    await removeUnconfirmedObject();
    throw new ResumeStorageError(
      "Uploaded PDF file is empty or unreadable.",
      400
    );
  }

  if (actualSize > MAX_RESUME_FILE_SIZE) {
    await removeUnconfirmedObject();
    throw new ResumeStorageError(
      "Uploaded file exceeds the 25 MB resume storage limit.",
      413
    );
  }

  if (actualMime && actualMime !== "application/pdf") {
    await removeUnconfirmedObject();
    throw new ResumeStorageError(
      "Invalid file type. Only PDF documents (application/pdf) are allowed.",
      400
    );
  }

  const isValidPdf = await verifyUploadedPdfHeader(bucket, input.storagePath);
  if (!isValidPdf) {
    await removeUnconfirmedObject();
    throw new ResumeStorageError(
      "Invalid file content. Only genuine PDF resume documents are allowed.",
      400
    );
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const lockedUsers = await tx.$queryRaw<
        Array<{ id: string; storageQuotaBytes: number }>
      >`
        SELECT "id", "storageQuotaBytes"
        FROM "User"
        WHERE "id" = ${userId}
        FOR UPDATE
      `;

      const quotaBytes =
        lockedUsers[0]?.storageQuotaBytes ?? USER_STORAGE_QUOTA_BYTES;

      const aggregate = await tx.resume.aggregate({
        where: { userId },
        _sum: { fileSize: true },
        _count: { _all: true },
      });

      const usedBytes = aggregate._sum.fileSize ?? 0;
      const existingCount = aggregate._count._all ?? 0;

      if (usedBytes + actualSize > quotaBytes) {
        throw new ResumeStorageError(
          buildQuotaExceededMessage(usedBytes, quotaBytes, actualSize),
          413
        );
      }

      const created = await tx.resume.create({
        data: {
          userId,
          fileName: input.fileName,
          storagePath: input.storagePath,
          mimeType: "application/pdf",
          fileSize: actualSize,
        },
        include: {
          _count: {
            select: { applications: true },
          },
        },
      });

      return {
        resume: mapResume(created),
        storage: buildStorageUsage(
          usedBytes + actualSize,
          quotaBytes,
          existingCount + 1
        ),
      };
    });
  } catch (error) {
    await removeUnconfirmedObject();
    throw error;
  }
}

export async function getResumeSignedDownloadUrl(
  userId: string,
  resumeId: string,
  download = false
): Promise<{ url: string; fileName: string }> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!resume) {
    throw new ResumeStorageError("Resume not found", 404);
  }

  const supabase = getSupabaseAdmin();
  const bucket = getResumeBucketName();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(
      resume.storagePath,
      300,
      download ? { download: resume.fileName } : undefined
    );

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || "Failed to generate resume access URL");
  }

  return {
    url: data.signedUrl,
    fileName: resume.fileName,
  };
}

export async function deleteResume(
  userId: string,
  resumeId: string
): Promise<UserStorageUsageDTO> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!resume) {
    throw new ResumeStorageError("Resume not found", 404);
  }

  const supabase = getSupabaseAdmin();
  const bucket = getResumeBucketName();
  const { error } = await supabase.storage
    .from(bucket)
    .remove([resume.storagePath]);

  if (error && !error.message.toLowerCase().includes("not found")) {
    throw new Error(`Failed to remove resume from storage: ${error.message}`);
  }

  await prisma.resume.delete({
    where: { id: resumeId },
  });

  return getUserStorageUsage(userId);
}
