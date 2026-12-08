"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  Loader2,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import {
  MAX_RESUME_FILE_SIZE,
  USER_STORAGE_QUOTA_BYTES,
} from "@/lib/validations/resume";
import type { ResumeDTO } from "@/types";

interface ResumePickerProps {
  value: string | null;
  onChange: (resumeId: string | null) => void;
  resumes: ResumeDTO[];
  onResumeUploaded: (resume: ResumeDTO) => void;
  onResumeDeleted: (resumeId: string) => void;
  quotaBytes?: number;
}

export function ResumePicker({
  value,
  onChange,
  resumes,
  onResumeUploaded,
  onResumeDeleted,
  quotaBytes = USER_STORAGE_QUOTA_BYTES,
}: ResumePickerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);

  const [activeTab, setActiveTab] = useState<string>(
    resumes.length > 0 ? "existing" : "upload"
  );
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
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const selectedResume = resumes.find((item) => item.id === value) ?? null;
  const usedBytes = resumes.reduce((sum, item) => sum + item.fileSize, 0);

  const reportUploadError = (message: string) => {
    setUploadError(message);
    toast.error(message);
  };

  const uploadFileViaSignedUrl = async (file: File) => {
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

    if (file.size > MAX_RESUME_FILE_SIZE || usedBytes + file.size > quotaBytes) {
      reportUploadError(
        `Storage quota limit (${formatFileSize(quotaBytes)}) exceeded. Delete an existing resume in Settings to upload a new one.`
      );
      return;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);
      setUploadingFileName(file.name);
      setUploadBytes({ loaded: 0, total: file.size });

      // 1. Request a short-lived signed upload URL from our backend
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

      // 2. Upload directly to Supabase Storage using XHR for real-time progress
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

        // Match @supabase/storage-js uploadToSignedUrl multipart PUT payload
        const formData = new FormData();
        formData.append("cacheControl", "3600");
        formData.append("", file);

        xhr.open("PUT", signedUrl, true);
        xhr.setRequestHeader("x-upsert", "false");
        xhr.send(formData);
      });

      // 3. Confirm upload with our backend and persist Resume metadata in PostgreSQL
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
      setUploadError(null);
      onResumeUploaded(uploadedResume);
      onChange(uploadedResume.id);
      setActiveTab("existing");
      toast.success(`Uploaded "${uploadedResume.fileName}"`);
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

  const handleCancelUpload = () => {
    xhrRef.current?.abort();
  };

  const handleDeleteResume = async (resume: ResumeDTO) => {
    try {
      setDeletingId(resume.id);
      const res = await fetch(`/api/resumes/${resume.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete resume");
      }
      if (value === resume.id) {
        onChange(null);
      }
      setUploadError(null);
      onResumeDeleted(resume.id);
      toast.success(`Deleted "${resume.fileName}"`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete resume"
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border bg-muted/20 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-medium">Resume (PDF)</p>
          <p className="text-xs text-muted-foreground">
            Choose a previously uploaded PDF or upload a new resume from your
            computer.
          </p>
        </div>

        {selectedResume && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(null)}
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
            <span>Clear selection</span>
          </Button>
        )}
      </div>

      {selectedResume && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 dark:border-indigo-900/70 dark:bg-indigo-950/40">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="size-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {selectedResume.fileName}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(selectedResume.fileSize)} • Selected for this
                application
              </p>
            </div>
          </div>
          <a
            href={`/api/resumes/${selectedResume.id}/download?redirect=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
          >
            <span>Preview</span>
            <ExternalLink className="size-3" />
          </a>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="existing">
            Uploaded Resumes ({resumes.length})
          </TabsTrigger>
          <TabsTrigger value="upload">Upload from PC</TabsTrigger>
        </TabsList>

        <TabsContent value="existing" className="mt-3">
          {resumes.length === 0 ? (
            <div className="rounded-lg border border-dashed bg-background p-6 text-center">
              <FolderOpen className="mx-auto mb-2 size-6 text-muted-foreground" />
              <p className="text-sm font-medium">No resumes uploaded yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Upload a PDF resume once and reuse it across multiple
                applications.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setActiveTab("upload")}
              >
                <UploadCloud className="size-4" />
                <span>Upload Resume PDF</span>
              </Button>
            </div>
          ) : (
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {resumes.map((resume) => {
                const isSelected = value === resume.id;
                return (
                  <div
                    key={resume.id}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-lg border bg-background px-3 py-2 transition-colors",
                      isSelected
                        ? "border-indigo-600 ring-1 ring-indigo-600/30"
                        : "hover:bg-accent/50"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onChange(isSelected ? null : resume.id)
                      }
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                    >
                      <CheckCircle2
                        className={cn(
                          "size-4 shrink-0",
                          isSelected
                            ? "text-indigo-600 dark:text-indigo-400"
                            : "text-muted-foreground/35"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {resume.fileName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(resume.fileSize)} •{" "}
                          {formatDate(resume.createdAt)}
                        </p>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <a
                        href={`/api/resumes/${resume.id}/download?redirect=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Preview PDF"
                        aria-label={`Preview ${resume.fileName}`}
                        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 text-muted-foreground hover:text-destructive"
                        disabled={deletingId === resume.id}
                        onClick={() => handleDeleteResume(resume)}
                        aria-label={`Delete ${resume.fileName}`}
                        title="Delete resume file"
                      >
                        {deletingId === resume.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="upload" className="mt-3 space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void uploadFileViaSignedUrl(file);
              }
            }}
          />

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/70 dark:bg-red-950/50 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {isUploading ? (
            <div className="space-y-3 rounded-lg border bg-background p-4">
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
                aria-label="Resume upload progress"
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
                  onClick={handleCancelUpload}
                  className="h-6 px-2 text-xs text-destructive hover:text-destructive"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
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
                  void uploadFileViaSignedUrl(file);
                }
              }}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border-2 border-dashed bg-background px-4 py-6 text-center transition-colors",
                isDragging
                  ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30"
                  : "border-border hover:border-indigo-500/60"
              )}
            >
              <UploadCloud className="mb-2 size-7 text-indigo-600 dark:text-indigo-400" />
              <p className="text-sm font-medium">
                Drag and drop your PDF resume here
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                PDF only • Upload directly from your computer
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => fileInputRef.current?.click()}
              >
                Choose PDF from PC
              </Button>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
