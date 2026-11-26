"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CustomFieldType } from "@prisma/client";
import {
  ArrowDown,
  ArrowUp,
  Loader2,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { Switch } from "@/components/ui/switch";
import { FieldTypeSelector } from "@/components/custom-fields/field-type-selector";
import { getCustomFieldTypeMeta } from "@/lib/config/custom-fields";
import { customFieldSchema } from "@/lib/validations/custom-field";
import type { CustomFieldDTO } from "@/types";

interface CustomFieldBuilderProps {
  initialFields: CustomFieldDTO[];
}

export function CustomFieldBuilder({ initialFields }: CustomFieldBuilderProps) {
  const router = useRouter();
  const [fields, setFields] = useState<CustomFieldDTO[]>(initialFields);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingField, setEditingField] = useState<CustomFieldDTO | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomFieldDTO | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<CustomFieldType>(CustomFieldType.SHORT_TEXT);
  const [options, setOptions] = useState<string[]>([]);
  const [optionInput, setOptionInput] = useState("");
  const [isRequired, setIsRequired] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isReordering, setIsReordering] = useState(false);

  const typeMeta = getCustomFieldTypeMeta(type);

  const openCreate = () => {
    setEditingField(null);
    setName("");
    setType(CustomFieldType.SHORT_TEXT);
    setOptions([]);
    setOptionInput("");
    setIsRequired(false);
    setError(null);
    setDialogOpen(true);
  };

  const openEdit = (field: CustomFieldDTO) => {
    setEditingField(field);
    setName(field.name);
    setType(field.type);
    setOptions(field.options ?? []);
    setOptionInput("");
    setIsRequired(field.isRequired);
    setError(null);
    setDialogOpen(true);
  };

  const handleAddOption = () => {
    const trimmed = optionInput.trim();
    if (!trimmed) return;
    if (options.includes(trimmed)) {
      toast.error("Option already exists");
      return;
    }
    setOptions((prev) => [...prev, trimmed]);
    setOptionInput("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = customFieldSchema.safeParse({
      name,
      type,
      options: typeMeta.supportsOptions ? options : [],
      isRequired,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid field definition");
      return;
    }

    try {
      setIsSaving(true);
      const endpoint = editingField
        ? `/api/custom-fields/${editingField.id}`
        : "/api/custom-fields";
      const method = editingField ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save custom field");

      if (editingField) {
        setFields((prev) =>
          prev.map((item) => (item.id === data.field.id ? data.field : item))
        );
        toast.success("Custom field updated");
      } else {
        setFields((prev) => [...prev, data.field]);
        toast.success("Custom field created");
      }
      setDialogOpen(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save custom field"
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/custom-fields/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete field");

      setFields((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Custom field deleted");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete custom field"
      );
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= fields.length) return;

    const reordered = [...fields];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setFields(reordered);

    try {
      setIsReordering(true);
      const res = await fetch("/api/custom-fields/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((f) => f.id) }),
      });
      if (!res.ok) throw new Error("Failed to save order");
      toast.success("Field order updated");
      router.refresh();
    } catch {
      toast.error("Could not update field order");
      setFields(fields);
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Custom Fields</h1>
          <p className="text-sm text-muted-foreground">
            Extend every job application with your own structured fields across
            12 data types.
          </p>
        </div>

        <Button
          onClick={openCreate}
          className="bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Plus className="size-4" />
          <span>Add Custom Field</span>
        </Button>
      </div>

      {fields.length === 0 ? (
        <Card className="border-dashed py-14 text-center">
          <CardContent className="flex flex-col items-center space-y-3">
            <div className="flex size-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <SlidersHorizontal className="size-6" />
            </div>
            <h2 className="text-lg font-semibold">No custom fields yet</h2>
            <p className="max-w-md text-sm text-muted-foreground">
              Add fields like &ldquo;Work Arrangement&rdquo; (Single Select),
              &ldquo;Portfolio URL&rdquo; (URL), or &ldquo;Technical Interview
              Completed&rdquo; (Checkbox).
            </p>
            <Button
              onClick={openCreate}
              className="mt-2 bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Plus className="size-4" />
              <span>Create First Custom Field</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Configured Fields ({fields.length})</CardTitle>
            <CardDescription>
              Fields appear on all Create/Edit Application forms in the order
              below.
            </CardDescription>
          </CardHeader>
          <CardContent className="divide-y">
            {fields.map((field, index) => {
              const meta = getCustomFieldTypeMeta(field.type);
              return (
                <div
                  key={field.id}
                  className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{field.name}</span>
                      <Badge variant="secondary">{meta.label}</Badge>
                      {field.isRequired ? (
                        <Badge className="bg-indigo-600 text-white hover:bg-indigo-600">
                          Required
                        </Badge>
                      ) : (
                        <Badge variant="outline">Optional</Badge>
                      )}
                    </div>
                    {field.options.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {field.options.map((opt) => (
                          <span
                            key={opt}
                            className="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground"
                          >
                            {opt}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-center">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      disabled={index === 0 || isReordering}
                      onClick={() => handleMove(index, -1)}
                      aria-label={`Move ${field.name} up`}
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      disabled={index === fields.length - 1 || isReordering}
                      onClick={() => handleMove(index, 1)}
                      aria-label={`Move ${field.name} down`}
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => openEdit(field)}
                      aria-label={`Edit ${field.name}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      onClick={() => setDeleteTarget(field)}
                      aria-label={`Delete ${field.name}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingField ? "Edit Custom Field" : "Create Custom Field"}
            </DialogTitle>
            <DialogDescription>
              Choose a field name, data type, and validation requirement.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="custom-field-name">Field Name</Label>
              <Input
                id="custom-field-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Work Arrangement"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Data Type</Label>
              <FieldTypeSelector value={type} onChange={setType} />
            </div>

            {typeMeta.supportsOptions && (
              <div className="space-y-2.5">
                <Label htmlFor="option-input">Options</Label>
                <div className="flex gap-2">
                  <Input
                    id="option-input"
                    value={optionInput}
                    onChange={(e) => setOptionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddOption();
                      }
                    }}
                    placeholder="e.g. Remote"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleAddOption}
                  >
                    Add
                  </Button>
                </div>
                {options.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {options.map((opt) => (
                      <Badge
                        key={opt}
                        variant="secondary"
                        className="gap-1 pr-1"
                      >
                        <span>{opt}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setOptions((prev) =>
                              prev.filter((item) => item !== opt)
                            )
                          }
                          aria-label={`Remove option ${opt}`}
                          className="rounded-full p-0.5 hover:bg-muted-foreground/20 cursor-pointer"
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label htmlFor="required-switch" className="cursor-pointer">
                  Required Field
                </Label>
                <p className="text-xs text-muted-foreground">
                  Require a value when creating or editing applications.
                </p>
              </div>
              <Switch
                id="required-switch"
                checked={isRequired}
                onCheckedChange={setIsRequired}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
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
                <span>{editingField ? "Save Changes" : "Create Field"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete custom field?</AlertDialogTitle>
            <AlertDialogDescription>
              Deleting{" "}
              <span className="font-medium text-foreground">
                {deleteTarget?.name}
              </span>{" "}
              will also remove all saved values for this field across your
              applications.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Field
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
