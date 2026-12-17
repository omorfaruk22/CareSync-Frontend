import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind classes with conflict resolution (shadcn/ui standard). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format an amount as Bangladeshi Taka, e.g. ৳1,200 */
export function formatBdt(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-BD")}`;
}

/** Format an ISO date string as e.g. 17 Dec 2026 */
export function formatDate(value?: string | Date | null): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Format a time value (ISO string or HH:mm) as e.g. 09:30 AM */
export function formatTime(value?: string | Date | null): string {
  if (!value) return "—";
  const date =
    typeof value === "string" && !value.includes("T")
      ? parseTimeToDateTime(value)
      : typeof value === "string"
        ? new Date(value)
        : value;
  if (!date || Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function parseTimeToDateTime(time: string): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const date = new Date();
  date.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return date;
}

/** Format full date + time, e.g. 17 Dec 2026, 09:30 AM */
export function formatDateTime(value?: string | Date | null): string {
  if (!value) return "—";
  return `${formatDate(value)}, ${formatTime(value)}`;
}

/** Initials for avatar fallbacks, e.g. "Dr. Ayesha Rahman" -> "AR" */
export function getInitials(name?: string | null): string {
  if (!name) return "?";
  const parts = name
    .replace(/^(dr\.?|prof\.?)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Truncate text for cards without cutting words awkwardly. */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).trimEnd()}…`;
}

/** Generate a readable receipt/invoice reference, e.g. CS-2026-8F3K2A */
export function generateReference(prefix = "CS"): string {
  const stamp = new Date().getFullYear();
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}
