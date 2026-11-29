/**
 * Search-hit highlighting, as plain text segments (never HTML).
 *
 * The search_items RPC (migration 0014) wraps each hit in a snippet with the
 * private-use characters U+E000 / U+E001. When those are present we trust
 * them; otherwise (titles, the pre-migration fallback) we mark every word that
 * starts with one of the query terms, so "graph" lights up "graphite" too.
 * Rendering turns hit segments into <mark> elements; nothing is ever passed to
 * dangerouslySetInnerHTML.
 */

export const HL_START = "";
export const HL_END = "";

export type Segment = { text: string; hit: boolean };

/** websearch operators and filler that shouldn't be highlighted. */
const IGNORED = new Set(["or", "and", "the", "a", "an", "of", "to", "in"]);

/** The words in a query worth highlighting (lowercased, no -excluded terms). */
export function queryTerms(q: string): string[] {
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w && !w.startsWith("-"))
    .map((w) => w.replace(/[^\p{L}\p{N}]+/gu, ""))
    .filter((w) => w.length >= 2 && !IGNORED.has(w));
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function fromMarkers(text: string): Segment[] {
  const out: Segment[] = [];
  let rest = text;
  while (rest.length) {
    const start = rest.indexOf(HL_START);
    if (start === -1) {
      out.push({ text: rest, hit: false });
      break;
    }
    if (start > 0) out.push({ text: rest.slice(0, start), hit: false });
    const end = rest.indexOf(HL_END, start + 1);
    const hitText = rest.slice(start + 1, end === -1 ? undefined : end);
    if (hitText) out.push({ text: hitText, hit: true });
    rest = end === -1 ? "" : rest.slice(end + 1);
  }
  return out;
}

function fromTerms(text: string, terms: string[]): Segment[] {
  if (!terms.length || !text) return [{ text, hit: false }];
  // Word-start match without a lookbehind (Safari < 16.4 throws on (?<!...)):
  // group 1 captures the boundary (start of text or a non-letter/digit) and
  // stays plain; group 2 is the matched word, which gets highlighted.
  const re = new RegExp(
    `(^|[^\\p{L}\\p{N}])((?:${terms.map(escapeRegex).join("|")})[\\p{L}\\p{N}]*)`,
    "giu"
  );
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const start = (m.index ?? 0) + m[1].length;
    const word = m[2];
    if (start > last) out.push({ text: text.slice(last, start), hit: false });
    out.push({ text: word, hit: true });
    last = start + word.length;
  }
  if (last < text.length) out.push({ text: text.slice(last), hit: false });
  return out;
}

/** Split `text` into highlighted / plain segments for query `q`. */
export function toSegments(text: string, q: string): Segment[] {
  if (text.includes(HL_START)) return fromMarkers(text);
  return fromTerms(text, queryTerms(q));
}

/**
 * Light Markdown cleanup for one-line previews: link syntax to its label,
 * heading/quote/emphasis markers and code ticks dropped, whitespace collapsed.
 * Leaves the highlight markers alone.
 */
export function toPlain(text: string): string {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/[*_`~]+/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * A ~`max`-character window of `text` centred on the first query hit, with
 * ellipses where it was cut. Used when the server didn't send a snippet.
 */
export function snippetAround(text: string, q: string, max = 180): string {
  const plain = toPlain(text);
  if (plain.length <= max) return plain;
  const terms = queryTerms(q);
  const lower = plain.toLowerCase();
  let at = -1;
  for (const t of terms) {
    const i = lower.indexOf(t);
    if (i !== -1 && (at === -1 || i < at)) at = i;
  }
  if (at === -1) return plain.slice(0, max).trimEnd() + "…";
  const start = Math.max(0, at - Math.floor(max / 3));
  const end = Math.min(plain.length, start + max);
  return (
    (start > 0 ? "…" : "") +
    plain.slice(start, end).trim() +
    (end < plain.length ? "…" : "")
  );
}
