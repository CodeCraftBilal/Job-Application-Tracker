import { CustomFieldType } from "@prisma/client";
import { CheckCircle2, Circle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ClickableEmailLink,
  ClickablePhoneLink,
  SafeExternalLink,
} from "@/components/applications/safe-external-link";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from "@/lib/utils";
import type { CustomFieldDTO, CustomFieldInputValue } from "@/types";

interface CustomFieldRendererProps {
  field: CustomFieldDTO;
  value: CustomFieldInputValue;
}

export function CustomFieldRenderer({
  field,
  value,
}: CustomFieldRendererProps) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    (Array.isArray(value) && value.length === 0)
  ) {
    if (field.type !== CustomFieldType.CHECKBOX) {
      return <span className="text-sm text-muted-foreground">Not provided</span>;
    }
  }

  switch (field.type) {
    case CustomFieldType.SHORT_TEXT:
      return <span className="text-sm text-foreground">{String(value)}</span>;

    case CustomFieldType.LONG_TEXT:
      return (
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground">
          {String(value)}
        </p>
      );

    case CustomFieldType.NUMBER:
      return (
        <span className="text-sm font-medium text-foreground">
          {formatNumber(value as number | string)}
        </span>
      );

    case CustomFieldType.CURRENCY:
      return (
        <span className="text-sm font-medium text-foreground">
          {formatCurrency(value as number | string)}
        </span>
      );

    case CustomFieldType.EMAIL:
      return <ClickableEmailLink email={String(value)} />;

    case CustomFieldType.URL:
      return (
        <SafeExternalLink
          href={String(value)}
          label={`Open ${field.name}`}
        />
      );

    case CustomFieldType.DATE:
      return (
        <span className="text-sm text-foreground">
          {formatDate(String(value))}
        </span>
      );

    case CustomFieldType.DATETIME:
      return (
        <span className="text-sm text-foreground">
          {formatDateTime(String(value))}
        </span>
      );

    case CustomFieldType.CHECKBOX: {
      const checked = Boolean(value);
      return (
        <span
          className={`inline-flex items-center gap-1.5 text-sm font-medium ${
            checked
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-muted-foreground"
          }`}
        >
          {checked ? (
            <>
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span>Yes</span>
            </>
          ) : (
            <>
              <Circle className="size-4" aria-hidden="true" />
              <span>No</span>
            </>
          )}
        </span>
      );
    }

    case CustomFieldType.SINGLE_SELECT:
      return <Badge variant="secondary">{String(value)}</Badge>;

    case CustomFieldType.MULTI_SELECT: {
      const items = Array.isArray(value) ? value : [];
      return (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <Badge key={item} variant="secondary">
              {item}
            </Badge>
          ))}
        </div>
      );
    }

    case CustomFieldType.PHONE:
      return <ClickablePhoneLink phone={String(value)} />;
  }
}
