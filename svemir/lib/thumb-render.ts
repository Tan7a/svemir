/**
 * Turns an image into its thumbnail. Only imports sharp, and only when called,
 * so scripts/backfill-thumbs.mjs can load this file directly and a missing
 * native module can never crash a route at load time.
 */

// Shortest edge. Cards are at most ~350px wide, so this stays sharp on normal
// screens and good on retina ones.
const EDGE = 480;
// Animated images cost a lot per frame, so they get a smaller frame.
const ANIMATED_EDGE = 320;
// Thumbnails keep the picture's shape (cards crop it themselves), except very
// long ones such as full-page screenshots, cut to 2:1 around the middle.
const MAX_RATIO = 2;

export const THUMB_CONTENT_TYPE = "image/webp";
// Browsers keep thumbnails for 30 days instead of re-asking every hour.
export const THUMB_CACHE_SECONDS = "2592000";

/** WebP bytes, or null if the thumbnail wouldn't be any lighter. */
export async function renderThumb(bytes: Buffer): Promise<Buffer | null> {
  const { default: sharp } = await import("sharp");
  const meta = await sharp(bytes).metadata();
  const animated = (meta.pages ?? 1) > 1;
  // EXIF orientations 5-8 are rotated by 90 degrees, so the sides swap.
  const turned = (meta.orientation ?? 1) >= 5;
  const w = (turned ? meta.height : meta.width) ?? 0;
  const h = (turned ? meta.width : meta.height) ?? 0;
  if (!w || !h) return null;

  const edge = animated ? ANIMATED_EDGE : EDGE;
  const scale = Math.min(1, edge / Math.min(w, h));
  const short = Math.min(w, h) * scale;
  const width = Math.max(1, Math.round(Math.min(w * scale, short * MAX_RATIO)));
  const height = Math.max(1, Math.round(Math.min(h * scale, short * MAX_RATIO)));

  const pipeline = animated ? sharp(bytes, { animated: true }) : sharp(bytes).rotate();
  const out = await pipeline
    .resize({ width, height, fit: "cover" })
    .webp({ quality: animated ? 60 : 74 })
    .toBuffer();
  return out.length < bytes.length ? out : null;
}
