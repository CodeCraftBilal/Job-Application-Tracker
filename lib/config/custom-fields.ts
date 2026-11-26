import type { CustomFieldType } from "@prisma/client";

export interface CustomFieldTypeMeta {
  value: CustomFieldType;
  label: string;
  description: string;
  supportsOptions: boolean;
}

export const CUSTOM_FIELD_TYPES: CustomFieldTypeMeta[] = [
  {
    value: "SHORT_TEXT",
    label: "Short Text",
    description: "Single-line text such as referral name or role level",
    supportsOptions: false,
  },
  {
    value: "LONG_TEXT",
    label: "Long Text",
    description: "Multi-line notes, cover letter snippets, or prep details",
    supportsOptions: false,
  },
  {
    value: "NUMBER",
    label: "Number",
    description: "Numeric values like interview rounds or equity units",
    supportsOptions: false,
  },
  {
    value: "EMAIL",
    label: "Email",
    description: "Email address rendered as a clickable mailto link",
    supportsOptions: false,
  },
  {
    value: "URL",
    label: "URL",
    description: "External link such as portfolio or LinkedIn profile",
    supportsOptions: false,
  },
  {
    value: "DATE",
    label: "Date",
    description: "Calendar date formatted cleanly",
    supportsOptions: false,
  },
  {
    value: "DATETIME",
    label: "Date and Time",
    description: "Exact date and time for interviews or deadlines",
    supportsOptions: false,
  },
  {
    value: "CHECKBOX",
    label: "Checkbox",
    description: "Boolean toggle for milestones like assessment done",
    supportsOptions: false,
  },
  {
    value: "SINGLE_SELECT",
    label: "Single Select",
    description: "Pick one option from a custom list (displayed as a badge)",
    supportsOptions: true,
  },
  {
    value: "MULTI_SELECT",
    label: "Multi Select",
    description: "Pick multiple options (displayed as multiple badges)",
    supportsOptions: true,
  },
  {
    value: "CURRENCY",
    label: "Currency",
    description: "Monetary amount formatted as currency",
    supportsOptions: false,
  },
  {
    value: "PHONE",
    label: "Phone Number",
    description: "Phone number rendered as a clickable tel link",
    supportsOptions: false,
  },
];

export const CUSTOM_FIELD_TYPE_MAP: Record<
  CustomFieldType,
  CustomFieldTypeMeta
> = CUSTOM_FIELD_TYPES.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {} as Record<CustomFieldType, CustomFieldTypeMeta>
);

export function getCustomFieldTypeMeta(
  type: CustomFieldType
): CustomFieldTypeMeta {
  return CUSTOM_FIELD_TYPE_MAP[type];
}
