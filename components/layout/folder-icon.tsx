import {
  Bookmark,
  Briefcase,
  Building2,
  Clock,
  Code2,
  Folder,
  Globe,
  GraduationCap,
  Laptop,
  Rocket,
  Star,
  Target,
  type LucideProps,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<LucideProps>> = {
  folder: Folder,
  briefcase: Briefcase,
  "graduation-cap": GraduationCap,
  clock: Clock,
  globe: Globe,
  laptop: Laptop,
  bookmark: Bookmark,
  star: Star,
  rocket: Rocket,
  "building-2": Building2,
  "code-2": Code2,
  target: Target,
};

export function FolderIcon({
  name,
  className,
  color,
}: {
  name?: string | null;
  className?: string;
  color?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || Folder;
  return (
    <Icon
      className={className}
      style={color ? { color } : undefined}
      aria-hidden="true"
    />
  );
}
