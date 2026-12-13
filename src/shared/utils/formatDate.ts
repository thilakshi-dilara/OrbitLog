const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

function parse(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats an ISO-8601 timestamp (e.g. Spaceflight News `published_at`) as "12 Dec 2026".
 * Uses UTC so the result is the same on every device and in tests.
 * Returns a fallback label instead of throwing for missing or invalid input.
 */
export function formatPublishedDate(iso: string | null | undefined, fallback = 'Unknown date'): string {
  const date = parse(iso);
  if (!date) return fallback;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "12 Dec 2026, 05:05 UTC". */
export function formatPublishedDateTime(iso: string | null | undefined, fallback = 'Unknown date'): string {
  const date = parse(iso);
  if (!date) return fallback;
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  return `${formatPublishedDate(iso)}, ${hh}:${mm} UTC`;
}

/** "Just now", "5m ago", "3h ago", "2d ago", then the calendar date. */
export function formatRelativeTime(iso: string | null | undefined, now: number = Date.now()): string {
  const date = parse(iso);
  if (!date) return 'Unknown date';
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatPublishedDate(iso);
}
