import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Role } from "@/types";

const ROLE_STYLES: Record<Role, { label: string; className: string }> = {
  admin: {
    label: "Admin",
    className:
      "border-transparent bg-rose-500/15 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400",
  },
  operator: {
    label: "Specialist",
    className:
      "border-transparent bg-sky-500/15 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400",
  },
  user: {
    label: "Patient",
    className:
      "border-transparent bg-teal-500/15 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400",
  },
};

/** Role pill shown next to the user's name (Admin / Specialist / Patient). */
export function RoleBadge({
  role,
  className,
}: {
  role: Role;
  className?: string;
}) {
  const style = ROLE_STYLES[role] ?? ROLE_STYLES.user;
  return (
    <Badge variant="outline" className={cn(style.className, className)}>
      {style.label}
    </Badge>
  );
}

export function roleLabel(role: Role): string {
  return ROLE_STYLES[role]?.label ?? "User";
}
