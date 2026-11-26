"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FolderIcon } from "@/components/layout/folder-icon";
import { FOLDER_COLORS, FOLDER_ICONS } from "@/lib/config/folders";
import { folderSchema } from "@/lib/validations/folder";
import { cn } from "@/lib/utils";
import type { FolderDTO } from "@/types";

interface FolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folder?: FolderDTO | null;
  onSaved: () => void;
}

export function FolderDialog({
  open,
  onOpenChange,
  folder,
  onSaved,
}: FolderDialogProps) {
  const isEditing = Boolean(folder);
  const [name, setName] = useState(folder?.name ?? "");
  const [color, setColor] = useState<string>(
    folder?.color ?? FOLDER_COLORS[0].value
  );
  const [icon, setIcon] = useState<string>(folder?.icon ?? "folder");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = folderSchema.safeParse({ name, color, icon });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid folder details");
      return;
    }

    try {
      setIsSaving(true);
      const endpoint = isEditing
        ? `/api/folders/${folder!.id}`
        : "/api/folders";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save folder");

      toast.success(isEditing ? "Folder updated" : "Folder created");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save folder"
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Folder" : "Create New Folder"}
          </DialogTitle>
          <DialogDescription>
            Customize the folder name, color, and icon to organize your job
            applications.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="folder-name">Folder Name</Label>
            <Input
              id="folder-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dream Companies"
            />
            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex flex-wrap gap-2">
              {FOLDER_COLORS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setColor(item.value)}
                  aria-label={item.name}
                  title={item.name}
                  className={cn(
                    "size-7 rounded-full border-2 transition-transform cursor-pointer",
                    color === item.value
                      ? "scale-110 border-foreground"
                      : "border-transparent"
                  )}
                  style={{ backgroundColor: item.value }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Icon</Label>
            <div className="grid grid-cols-6 gap-2">
              {FOLDER_ICONS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setIcon(item.value)}
                  title={item.name}
                  aria-label={item.name}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-md border transition-colors cursor-pointer",
                    icon === item.value
                      ? "border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60"
                      : "border-border hover:bg-accent"
                  )}
                >
                  <FolderIcon
                    name={item.value}
                    color={color}
                    className="size-4"
                  />
                </button>
              ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {isSaving && <Loader2 className="size-4 animate-spin" />}
              <span>{isEditing ? "Save Folder" : "Create Folder"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
