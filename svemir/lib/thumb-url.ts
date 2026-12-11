/**
 * Where a block image's thumbnail lives. The file name is a hash of the
 * original image's address, so any code (server, browser, backfill script) can
 * work it out without a database lookup, and a changed image gets a new
 * thumbnail address automatically.
 *
 * Import-free on purpose: scripts/backfill-thumbs.mjs loads this file directly.
 */

const BUCKET = "screenshots";

/** cyrb53: a small, fast, well-spread 53-bit string hash (not for security). */
function hash(str: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Path inside the public screenshots bucket. */
export function thumbPath(imageUrl: string): string {
  return `thumbs/${hash(imageUrl)}.webp`;
}

/** Public address of the thumbnail, or null when there can't be one. */
export function thumbUrl(imageUrl: string): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!base || !/^https?:\/\//.test(imageUrl)) return null;
  return `${base}/storage/v1/object/public/${BUCKET}/${thumbPath(imageUrl)}`;
}
