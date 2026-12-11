const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/**
 * Formats an ISO-8601 timestamp (e.g. Spaceflight News `published_at`) as "12 Dec 2026".
 * Uses UTC so the result is the same on every device and in tests.
 * Returns a fallback label instead of throwing for missing or invalid input.
 */
export function formatPublishedDate(iso: string | null | undefined, fallback = 'Unknown date'): string {
  if (!iso) return fallback;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return fallback;
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
