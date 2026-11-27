import "server-only";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getResumeBucketName, getSupabaseAdmin } from "@/lib/supabase-admin";
import {
  MAX_RESUME_FILE_SIZE,
  type ConfirmResumeUploadInput,
  type CreateResumeSignedUploadInput,
} from "@/lib/validations/resume";
import type { ResumeDTO } from "@/types";

let bucketEnsured = false;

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
): Promise<{ signedUrl: string; token: string; storagePath: string }> {
  await ensureResumeBucketExists();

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
  };
}

export async function confirmResumeUpload(
  userId: string,
  input: ConfirmResumeUploadInput
): Promise<ResumeDTO> {
  if (!input.storagePath.startsWith(`${userId}/`)) {
    throw new Error("Invalid resume storage path for current user");
  }

  const supabase = getSupabaseAdmin();
  const bucket = getResumeBucketName();
  const objectName = input.storagePath.slice(userId.length + 1);

  const { data: files, error: listError } = await supabase.storage
    .from(bucket)
    .list(userId, { limit: 20, search: objectName });

  if (listError) {
    throw new Error(`Could not verify uploaded file: ${listError.message}`);
  }

  const uploadedObject = files?.find((file) => file.name === objectName);
  if (!uploadedObject) {
    throw new Error(
      "Uploaded resume file was not found in storage. Please try uploading again."
    );
  }

  const created = await prisma.resume.create({
    data: {
      userId,
      fileName: input.fileName,
      storagePath: input.storagePath,
      mimeType: "application/pdf",
      fileSize: input.fileSize,
    },
    include: {
      _count: {
        select: { applications: true },
      },
    },
  });

  return mapResume(created);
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
    throw new Error("Resume not found");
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
): Promise<void> {
  const resume = await prisma.resume.findFirst({
    where: { id: resumeId, userId },
  });
  if (!resume) {
    throw new Error("Resume not found");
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
}
