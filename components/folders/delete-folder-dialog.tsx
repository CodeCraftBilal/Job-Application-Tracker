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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FolderDTO } from "@/types";

interface DeleteFolderDialogProps {
  folder: FolderDTO | null;
  otherFolders: FolderDTO[];
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteFolderDialog({
  folder,
  otherFolders,
  onClose,
  onDeleted,
}: DeleteFolderDialogProps) {
  const [targetFolderId, setTargetFolderId] = useState<string>("none");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!folder) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/folders/${folder.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetFolderId: targetFolderId === "none" ? null : targetFolderId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete folder");

      toast.success("Folder deleted and applications preserved");
      onDeleted();
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete folder"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={Boolean(folder)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete Folder &ldquo;{folder?.name}&rdquo;</DialogTitle>
          <DialogDescription>
            Deleting this folder will not delete any of your job applications.
            {folder && folder.applicationCount > 0
              ? ` Choose where to move the ${folder.applicationCount} application(s) currently inside this folder.`
              : " This folder has no applications."}
          </DialogDescription>
        </DialogHeader>

        {folder && folder.applicationCount > 0 && (
          <div className="space-y-1.5">
            <Label htmlFor="reassign-folder">Move Applications To</Label>
            <Select value={targetFolderId} onValueChange={setTargetFolderId}>
              <SelectTrigger id="reassign-folder">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Uncategorized</SelectItem>
                {otherFolders.map((other) => (
                  <SelectItem key={other.id} value={other.id}>
                    {other.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting && <Loader2 className="size-4 animate-spin" />}
            <span>Delete Folder</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
