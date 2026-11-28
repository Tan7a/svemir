/** Small display formatters shared by search rows. Pure: no Date.now(). */

const DATE_FMT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "12 Mar 2025". Stable on server and client (fixed locale + UTC). */
export function shortDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : DATE_FMT.format(d);
}

/** "First Author, Second Author et al." or null when there are no authors. */
export function authorLine(authors: string[] | null | undefined): string | null {
  const list = authors ?? [];
  if (list.length === 0) return null;
  const shown = list.slice(0, 2).join(", ");
  return list.length > 2 ? `${shown} et al.` : shown;
}

/** Source label: saved source name, else the URL's hostname without www. */
export function sourceLabel(sourceName: string | null, url: string | null): string | null {
  if (sourceName) return sourceName;
  if (url) {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return null;
    }
  }
  return null;
}
