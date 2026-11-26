"use client";

import { CustomFieldType } from "@prisma/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toDateInputValue, toDateTimeLocalInputValue } from "@/lib/utils";
import type { CustomFieldDTO, CustomFieldInputValue } from "@/types";

interface DynamicFieldInputProps {
  field: CustomFieldDTO;
  value: CustomFieldInputValue;
  onChange: (value: CustomFieldInputValue) => void;
  error?: string;
}

export function DynamicFieldInput({
  field,
  value,
  onChange,
  error,
}: DynamicFieldInputProps) {
  const inputId = `custom-field-${field.id}`;

  const renderControl = () => {
    switch (field.type) {
      case CustomFieldType.SHORT_TEXT:
        return (
          <Input
            id={inputId}
            type="text"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Enter ${field.name.toLowerCase()}`}
          />
        );

      case CustomFieldType.LONG_TEXT:
        return (
          <Textarea
            id={inputId}
            rows={3}
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Enter ${field.name.toLowerCase()}`}
          />
        );

      case CustomFieldType.NUMBER:
        return (
          <Input
            id={inputId}
            type="number"
            step="any"
            value={value === null || value === undefined ? "" : String(value)}
            onChange={(e) =>
              onChange(e.target.value === "" ? null : Number(e.target.value))
            }
            placeholder="0"
          />
        );

      case CustomFieldType.CURRENCY:
        return (
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
              $
            </span>
            <Input
              id={inputId}
              type="number"
              min="0"
              step="any"
              className="pl-7"
              value={
                value === null || value === undefined ? "" : String(value)
              }
              onChange={(e) =>
                onChange(e.target.value === "" ? null : Number(e.target.value))
              }
              placeholder="0.00"
            />
          </div>
        );

      case CustomFieldType.EMAIL:
        return (
          <Input
            id={inputId}
            type="email"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="name@company.com"
          />
        );

      case CustomFieldType.URL:
        return (
          <Input
            id={inputId}
            type="url"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://example.com"
          />
        );

      case CustomFieldType.PHONE:
        return (
          <Input
            id={inputId}
            type="tel"
            value={typeof value === "string" ? value : ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="+1 (555) 123-4567"
          />
        );

      case CustomFieldType.DATE:
        return (
          <Input
            id={inputId}
            type="date"
            value={
              typeof value === "string"
                ? value.length === 10
                  ? value
                  : toDateInputValue(value)
                : ""
            }
            onChange={(e) => onChange(e.target.value || null)}
          />
        );

      case CustomFieldType.DATETIME:
        return (
          <Input
            id={inputId}
            type="datetime-local"
            value={
              typeof value === "string"
                ? value.length === 16
                  ? value
                  : toDateTimeLocalInputValue(value)
                : ""
            }
            onChange={(e) => onChange(e.target.value || null)}
          />
        );

      case CustomFieldType.CHECKBOX:
        return (
          <div className="flex items-center gap-2.5 pt-1">
            <Checkbox
              id={inputId}
              checked={Boolean(value)}
              onCheckedChange={(checked) => onChange(Boolean(checked))}
            />
            <Label
              htmlFor={inputId}
              className="cursor-pointer font-normal text-muted-foreground"
            >
              {Boolean(value) ? "Completed / Yes" : "No"}
            </Label>
          </div>
        );

      case CustomFieldType.SINGLE_SELECT:
        return (
          <Select
            value={typeof value === "string" && value ? value : "__empty__"}
            onValueChange={(val) =>
              onChange(val === "__empty__" ? null : val)
            }
          >
            <SelectTrigger id={inputId}>
              <SelectValue placeholder={`Select ${field.name.toLowerCase()}`} />
            </SelectTrigger>
            <SelectContent>
              {!field.isRequired && (
                <SelectItem value="__empty__">None</SelectItem>
              )}
              {field.options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case CustomFieldType.MULTI_SELECT: {
        const selected = Array.isArray(value) ? value : [];
        const toggleOption = (option: string) => {
          if (selected.includes(option)) {
            onChange(selected.filter((item) => item !== option));
          } else {
            onChange([...selected, option]);
          }
        };

        return (
          <div className="flex flex-wrap gap-2 rounded-md border p-2.5">
            {field.options.length === 0 ? (
              <span className="text-xs text-muted-foreground">
                No options configured for this field.
              </span>
            ) : (
              field.options.map((option) => {
                const isSelected = selected.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => toggleOption(option)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-border bg-background text-foreground hover:bg-accent"
                    }`}
                  >
                    {option}
                  </button>
                );
              })
            )}
          </div>
        );
      }
    }
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>
        <span>{field.name}</span>
        {field.isRequired && (
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {renderControl()}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
