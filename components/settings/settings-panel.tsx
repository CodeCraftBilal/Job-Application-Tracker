"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import {
  MAX_RESUME_FILE_SIZE,
  USER_STORAGE_QUOTA_BYTES,
} from "@/lib/validations/resume";
import type { ResumeDTO, UserStorageUsageDTO } from "@/types";

const emptySubscribe = () => () => {};

interface SettingsPanelProps {
  user: {
    id: string;
    name: string | null;
    email: string | null;
    image: string | null;
  };
  stats: {
    applicationsCount: number;
    foldersCount: number;
  };
  initialResumes: ResumeDTO[];
  initialStorage: UserStorageUsageDTO;
}

export function SettingsPanel({
  user,
  stats,
  initialResumes,
  initialStorage,
}: SettingsPanelProps) {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const [resumes, setResumes] = useState<ResumeDTO[]>(initialResumes);
  const [storage, setStorage] = useState<UserStorageUsageDTO>(initialStorage);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState<string | null>(
    null
  );
  const [uploadBytes, setUploadBytes] = useState<{
    loaded: number;
    total: number;
  } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [resumeToDelete, setResumeToDelete] = useState<ResumeDTO | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const quotaBytes = storage.quotaBytes || USER_STORAGE_QUOTA_BYTES;
  const usedBytes = storage.usedBytes;
  const remainingBytes = Math.max(0, quotaBytes - usedBytes);
  const usagePercent = Math.min(
    100,
    Math.round((usedBytes / quotaBytes) * 1000) / 10
  );
  const isQuotaFull = remainingBytes <= 0;

  const progressBarColor =
    usagePercent >= 95
      ? "bg-red-600"
      : usagePercent >= 80
        ? "bg-amber-500"
        : "bg-indigo-600";

  const reportUploadError = (message: string) => {
    setUploadError(message);
    toast.error(message);
  };

  const handleUploadResume = async (file: File) => {
    setUploadError(null);

    const isPdfMime =
      file.type === "application/pdf" ||
      (file.type === "" && file.name.toLowerCase().endsWith(".pdf"));
    if (!isPdfMime || !file.name.toLowerCase().endsWith(".pdf")) {
      reportUploadError("Only PDF resume files (.pdf) are allowed.");
      return;
    }

    if (file.size <= 0) {
      reportUploadError("The selected PDF file is empty.");
      return;
    }

    if (file.size > MAX_RESUME_FILE_SIZE) {
      reportUploadError(
        `Resume PDF cannot exceed your ${formatFileSize(quotaBytes)} storage quota.`
      );
      return;
    }

    if (usedBytes + file.size > quotaBytes) {
      const quotaMsg =
        remainingBytes <= 0
          ? `Your ${formatFileSize(quotaBytes)} resume storage quota is full (${formatFileSize(usedBytes)} used). Delete an existing resume below to free up space.`
          : `Storage quota exceeded: "${file.name}" is ${formatFileSize(file.size)}, which exceeds your remaining ${formatFileSize(remainingBytes)} of ${formatFileSize(quotaBytes)}.`;
      reportUploadError(quotaMsg);
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      setUploadingFileName(file.name);
      setUploadBytes({ loaded: 0, total: file.size });

      const signRes = await fetch("/api/resumes/signed-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          contentType: "application/pdf",
        }),
      });

      const signData = await signRes.json();
      if (!signRes.ok) {
        throw new Error(
          signData.error || "Could not prepare direct resume upload"
        );
      }

      const { signedUrl, storagePath } = signData as {
        signedUrl: string;
        storagePath: string;
      };

      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhrRef.current = xhr;

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const pct = Math.min(
              100,
              Math.round((event.loaded / event.total) * 100)
            );
            setUploadProgress(pct);
            setUploadBytes({ loaded: event.loaded, total: event.total });
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress(100);
            resolve();
          } else {
            let errMsg = `Direct upload failed (${xhr.status})`;
            try {
              const parsed = JSON.parse(xhr.responseText);
              if (parsed?.message || parsed?.error) {
                errMsg = parsed.message || parsed.error;
              }
            } catch {
              // ignore non-JSON body
            }
            reject(new Error(errMsg));
          }
        };

        xhr.onerror = () =>
          reject(new Error("Network error while uploading resume"));
        xhr.onabort = () => reject(new Error("Upload cancelled"));

        const formData = new FormData();
        formData.append("cacheControl", "3600");
        formData.append("", file);

        xhr.open("PUT", signedUrl, true);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.send(formData);
      });

      const confirmRes = await fetch("/api/resumes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          storagePath,
          fileSize: file.size,
          contentType: "application/pdf",
        }),
      });

      const confirmData = await confirmRes.json();
      if (!confirmRes.ok) {
        throw new Error(confirmData.error || "Failed to save resume record");
      }

      const uploadedResume = confirmData.resume as ResumeDTO;
      const updatedStorage = confirmData.storage as
        | UserStorageUsageDTO
        | undefined;

      setResumes((prev) => [uploadedResume, ...prev]);
      if (updatedStorage) {
        setStorage(updatedStorage);
      } else {
        const nextUsed = usedBytes + uploadedResume.fileSize;
        setStorage({
          usedBytes: nextUsed,
          quotaBytes,
          remainingBytes: Math.max(0, quotaBytes - nextUsed),
          usagePercent: Math.min(
            100,
            Math.round((nextUsed / quotaBytes) * 1000) / 10
          ),
          resumeCount: resumes.length + 1,
        });
      }

      setUploadError(null);
      toast.success(`Uploaded "${uploadedResume.fileName}"`);
      router.refresh();
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Resume upload failed";
      if (msg !== "Upload cancelled") {
        setUploadError(msg);
      }
      toast.error(msg);
    } finally {
      xhrRef.current = null;
      setIsUploading(false);
      setUploadingFileName(null);
      setUploadBytes(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!resumeToDelete) return;
    const target = resumeToDelete;

    try {
      setDeletingId(target.id);
      const res = await fetch(`/api/resumes/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete resume");
      }

      const nextResumes = resumes.filter((item) => item.id !== target.id);
      setResumes(nextResumes);

      if (data.storage) {
        setStorage(data.storage as UserStorageUsageDTO);
      } else {
        const nextUsed = nextResumes.reduce(
          (sum, item) => sum + item.fileSize,
          0
        );
        setStorage({
          usedBytes: nextUsed,
          quotaBytes,
          remainingBytes: Math.max(0, quotaBytes - nextUsed),
          usagePercent: Math.min(
            100,
            Math.round((nextUsed / quotaBytes) * 1000) / 10
          ),
          resumeCount: nextResumes.length,
        });
      }

      setUploadError(null);
      setResumeToDelete(null);
      toast.success(`Deleted "${target.fileName}"`);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete resume"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account details, workspace preferences, resume storage,
          and uploaded PDF resumes.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>
              Your profile and workspace account details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center gap-4">
              <Avatar className="size-14">
                {user.image && (
                  <AvatarImage
                    src={user.image}
                    alt={user.name ?? "User profile"}
                  />
                )}
                <AvatarFallback className="text-base">
                  {(user.name || user.email || "JT").slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold">
                  {user.name ?? "JobTrack User"}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Your folders, resumes, and applications are isolated to your
                account with {formatFileSize(quotaBytes)} of private PDF
                storage.
              </span>
            </div>

            <Button
              variant="destructive"
              onClick={() => signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="size-4" />
              <span>Sign Out</span>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>
              Choose how JobTrack looks across light and dark modes
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Button
                type="button"
                variant={mounted && theme === "light" ? "default" : "outline"}
                className="justify-start gap-2"
                onClick={() => setTheme("light")}
              >
                <Sun className="size-4" />
                <span>Light</span>
              </Button>
              <Button
                type="button"
                variant={mounted && theme === "dark" ? "default" : "outline"}
                className="justify-start gap-2"
                onClick={() => setTheme("dark")}
              >
                <Moon className="size-4" />
                <span>Dark</span>
              </Button>
              <Button
                type="button"
                variant={mounted && theme === "system" ? "default" : "outline"}
                className="justify-start gap-2"
                onClick={() => setTheme("system")}
              >
                <Monitor className="size-4" />
                <span>System</span>
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 text-center">
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold">{stats.applicationsCount}</p>
                <p className="text-xs text-muted-foreground">Applications</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold">{stats.foldersCount}</p>
                <p className="text-xs text-muted-foreground">Folders</p>
              </div>
              <div className="rounded-lg border p-3">
                <p className="text-xl font-bold">{resumes.length}</p>
                <p className="text-xs text-muted-foreground">Resumes</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="size-5 text-indigo-600 dark:text-indigo-400" />
              <span>Resumes &amp; Storage</span>
            </CardTitle>
            <CardDescription>
              Upload and manage your PDF resumes. Every account gets{" "}
              {formatFileSize(quotaBytes)} of total resume storage across any
              number of PDF files.
            </CardDescription>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleUploadResume(file);
                }
              }}
            />
            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading || isQuotaFull}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <UploadCloud className="size-4" />
              <span>
                {isQuotaFull ? "Storage Quota Full" : "Upload Resume PDF"}
              </span>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Storage Consumed Meter */}
          <div className="space-y-2.5 rounded-xl border bg-muted/30 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold">
                  {formatFileSize(usedBytes)} of {formatFileSize(quotaBytes)}{" "}
                  used
                </span>
                <span className="text-xs text-muted-foreground">
                  ({usagePercent}%)
                </span>
              </div>

              <span
                className={cn(
                  "text-xs font-medium",
                  isQuotaFull
                    ? "text-red-600 dark:text-red-400"
                    : "text-muted-foreground"
                )}
              >
                {isQuotaFull
                  ? "0 B remaining • Quota reached"
                  : `${formatFileSize(remainingBytes)} available • ${resumes.length} ${resumes.length === 1 ? "resume" : "resumes"}`}
              </span>
            </div>

            <div
              role="progressbar"
              aria-valuenow={usagePercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Resume storage quota usage"
              className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-300",
                  progressBarColor
                )}
                style={{ width: `${Math.max(usedBytes > 0 ? 1.5 : 0, usagePercent)}%` }}
              />
            </div>
          </div>

          {/* Quota or Upload Error Alert */}
          {(uploadError || isQuotaFull) && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>
                {uploadError ??
                  `You have reached your ${formatFileSize(quotaBytes)} resume storage limit. Delete an existing resume below before uploading a new one.`}
              </span>
            </div>
          )}

          {/* Active Upload Progress */}
          {isUploading && (
            <div className="space-y-3 rounded-xl border bg-background p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Loader2 className="size-4 shrink-0 animate-spin text-indigo-600" />
                  <span className="truncate text-sm font-medium">
                    Uploading {uploadingFileName}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  {uploadProgress}%
                </span>
              </div>

              <div
                role="progressbar"
                aria-valuenow={uploadProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Current resume upload progress"
                className="h-2 w-full overflow-hidden rounded-full bg-muted"
              >
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {uploadBytes
                    ? `${formatFileSize(uploadBytes.loaded)} of ${formatFileSize(uploadBytes.total)}`
                    : "Preparing signed upload..."}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => xhrRef.current?.abort()}
                  className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Uploaded Resumes List */}
          {resumes.length === 0 ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  void handleUploadResume(file);
                }
              }}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                isDragging
                  ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30"
                  : "border-border hover:border-indigo-500/60"
              )}
            >
              <FileText className="mb-2.5 size-8 text-muted-foreground" />
              <p className="text-sm font-semibold">No resumes uploaded yet</p>
              <p className="mt-1 max-w-md text-xs text-muted-foreground">
                Drag and drop a PDF resume here or click &ldquo;Upload Resume
                PDF&rdquo;. Only verified PDF documents are accepted, up to{" "}
                {formatFileSize(quotaBytes)} total.
              </p>
            </div>
          ) : (
            <div className="divide-y rounded-xl border bg-background">
              {resumes.map((resume) => {
                const linkedCount = resume.applicationCount ?? 0;
                const isDeleting = deletingId === resume.id;

                return (
                  <div
                    key={resume.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                        <FileText className="size-4" aria-hidden="true" />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p
                          className="truncate text-sm font-medium"
                          title={resume.fileName}
                        >
                          {resume.fileName}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span>{formatFileSize(resume.fileSize)}</span>
                          <span aria-hidden="true">•</span>
                          <span>Uploaded {formatDate(resume.createdAt)}</span>
                          <Badge
                            variant="secondary"
                            className="text-[11px] font-normal"
                          >
                            {linkedCount > 0
                              ? `Used in ${linkedCount} ${linkedCount === 1 ? "application" : "applications"}`
                              : "Not linked"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 sm:self-center">
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={`/api/resumes/${resume.id}/download?redirect=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="size-3.5" />
                          <span>Preview</span>
                        </a>
                      </Button>

                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={`/api/resumes/${resume.id}/download?download=1&redirect=1`}
                        >
                          <Download className="size-3.5" />
                          <span>Download</span>
                        </a>
                      </Button>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isDeleting}
                        onClick={() => setResumeToDelete(resume)}
                        aria-label={`Delete ${resume.fileName}`}
                        title="Delete resume"
                        className="size-8 text-muted-foreground hover:text-destructive"
                      >
                        {isDeleting ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(resumeToDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingId) {
            setResumeToDelete(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete resume file?</AlertDialogTitle>
            <AlertDialogDescription>
              {resumeToDelete && (
                <>
                  This will permanently remove{" "}
                  <span className="font-medium text-foreground">
                    {resumeToDelete.fileName}
                  </span>{" "}
                  and free up{" "}
                  <span className="font-medium text-foreground">
                    {formatFileSize(resumeToDelete.fileSize)}
                  </span>{" "}
                  of your {formatFileSize(quotaBytes)} quota.
                  {(resumeToDelete.applicationCount ?? 0) > 0 &&
                    ` It is currently linked to ${resumeToDelete.applicationCount} ${resumeToDelete.applicationCount === 1 ? "application" : "applications"}, which will keep their records without an attached resume.`}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={Boolean(deletingId)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmDelete();
              }}
              disabled={Boolean(deletingId)}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deletingId ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Deleting...</span>
                </>
              ) : (
                "Delete Resume"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
