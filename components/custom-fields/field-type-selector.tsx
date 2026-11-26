"use client";

import type { CustomFieldType } from "@prisma/client";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CUSTOM_FIELD_TYPES } from "@/lib/config/custom-fields";

interface FieldTypeSelectorProps {
  value: CustomFieldType;
  onChange: (value: CustomFieldType) => void;
  disabled?: boolean;
}

export function FieldTypeSelector({
  value,
  onChange,
  disabled,
}: FieldTypeSelectorProps) {
  const selectedMeta = CUSTOM_FIELD_TYPES.find((item) => item.value === value);

  return (
    <div className="space-y-1.5">
      <Select
        value={value}
        onValueChange={(val) => onChange(val as CustomFieldType)}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder="Choose field type" />
        </SelectTrigger>
        <SelectContent>
          {CUSTOM_FIELD_TYPES.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {selectedMeta && (
        <p className="text-xs text-muted-foreground">
          {selectedMeta.description}
        </p>
      )}
    </div>
  );
}
