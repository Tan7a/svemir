import { after } from "next/server";
import { supabaseAdmin } from "./supabase-server";
import { assertSafeUrl } from "./scrape";
import { BUCKET } from "./upload-image";
import { thumbPath } from "./thumb-url";
import { THUMB_CACHE_SECONDS, THUMB_CONTENT_TYPE, renderThumb } from "./thumb-render";

const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const TIMEOUT_MS = 10_000;

/** Download an image, shrink it, store the small copy. Throws on failure. */
async function makeThumb(imageUrl: string): Promise<void> {
  if (!supabaseAdmin) return;
  assertSafeUrl(imageUrl);
  const res = await fetch(imageUrl.replace(/^http:/, "https:"), {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; thumbnailer)", Accept: "image/*" },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`image answered ${res.status}`);
  if (Number(res.headers.get("content-length") ?? 0) > MAX_SOURCE_BYTES) {
    throw new Error("image too large");
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > MAX_SOURCE_BYTES) throw new Error("image too large");

  const thumb = await renderThumb(bytes);
  if (!thumb) return;
  // A Blob, not a Buffer: see the note in lib/upload-image.ts.
  const { error } = await supabaseAdmin.storage
    .from(BUCKET)
    .upload(thumbPath(imageUrl), new Blob([new Uint8Array(thumb)], { type: THUMB_CONTENT_TYPE }), {
      contentType: THUMB_CONTENT_TYPE,
      cacheControl: THUMB_CACHE_SECONDS,
      upsert: true,
    });
  if (error) throw new Error(error.message);
}

/**
 * Make the thumbnail once the response has been sent, so saving never waits for
 * it. A failure only costs speed: cards fall back to the original image.
 */
export function queueThumb(imageUrl: string | null | undefined): void {
  const url = imageUrl?.trim();
  if (!url || !/^https?:\/\//.test(url)) return;
  after(() =>
    makeThumb(url).catch((err) => console.error(`thumbnail failed for ${url}:`, err))
  );
}
