import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

function toDate(value: string | Date | number | null | undefined): Date | null {
  if (!value) return null;
  const parsed = typeof value === "string" ? parseISO(value) : new Date(value);
  return isValid(parsed) ? parsed : null;
}

export function formatDate(
  value: string | Date | number | null | undefined,
  pattern = "MMM d, yyyy",
): string {
  const date = toDate(value);
  return date ? format(date, pattern) : "—";
}

export function formatDateTime(
  value: string | Date | number | null | undefined,
  pattern = "MMM d, yyyy · h:mm a",
): string {
  const date = toDate(value);
  return date ? format(date, pattern) : "—";
}

export function formatRelativeTime(
  value: string | Date | number | null | undefined,
): string {
  const date = toDate(value);
  return date ? formatDistanceToNow(date, { addSuffix: true }) : "—";
}
