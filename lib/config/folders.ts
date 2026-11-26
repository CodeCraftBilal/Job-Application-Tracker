export interface DefaultFolderSeed {
  name: string;
  color: string;
  icon: string;
  order: number;
}

export const DEFAULT_FOLDERS: DefaultFolderSeed[] = [
  { name: "Internships", color: "#8b5cf6", icon: "graduation-cap", order: 1 },
  { name: "Full-Time Jobs", color: "#2563eb", icon: "briefcase", order: 2 },
  { name: "Part-Time Jobs", color: "#0891b2", icon: "clock", order: 3 },
  { name: "Remote Jobs", color: "#10b981", icon: "globe", order: 4 },
  { name: "Freelance Projects", color: "#f59e0b", icon: "laptop", order: 5 },
  { name: "Saved Opportunities", color: "#ec4899", icon: "bookmark", order: 6 },
];

export const FOLDER_COLORS = [
  { name: "Indigo", value: "#6366f1" },
  { name: "Blue", value: "#2563eb" },
  { name: "Violet", value: "#8b5cf6" },
  { name: "Emerald", value: "#10b981" },
  { name: "Cyan", value: "#0891b2" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Rose", value: "#ec4899" },
  { name: "Red", value: "#ef4444" },
  { name: "Slate", value: "#64748b" },
] as const;

export const FOLDER_ICONS = [
  { name: "Folder", value: "folder" },
  { name: "Briefcase", value: "briefcase" },
  { name: "Graduation Cap", value: "graduation-cap" },
  { name: "Clock", value: "clock" },
  { name: "Globe", value: "globe" },
  { name: "Laptop", value: "laptop" },
  { name: "Bookmark", value: "bookmark" },
  { name: "Star", value: "star" },
  { name: "Rocket", value: "rocket" },
  { name: "Building", value: "building-2" },
  { name: "Code", value: "code-2" },
  { name: "Target", value: "target" },
] as const;
