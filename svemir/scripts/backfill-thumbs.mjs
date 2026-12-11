#!/usr/bin/env node
// svemir: make a thumbnail for every block image that doesn't have one yet.
//
// New and changed images get theirs automatically (lib/thumbs.ts); this is for
// everything saved before that existed. Only ADDS files under thumbs/ in the
// screenshots bucket: originals and the database are never touched. Safe to
// re-run, it skips what is already there.
//
// Usage (from svemir/):  node scripts/backfill-thumbs.mjs   [--dry-run] [--force]

import { existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { thumbPath } from "../lib/thumb-url.ts";
import { renderThumb, THUMB_CACHE_SECONDS, THUMB_CONTENT_TYPE } from "../lib/thumb-render.ts";

const DRY_RUN = process.argv.includes("--dry-run");
const FORCE = process.argv.includes("--force");
// --out=<folder>: also keep the thumbnails on disk, to look at them.
const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6);
const BUCKET = "screenshots";
const PARALLEL = 2;
// Supabase answers 429 ("slow down") when asked for a lot at once.
const RETRY_WAITS_MS = [2000, 5000, 12000];
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

function loadEnvLocal() {
  if (!existsSync(".env.local")) return;
  for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    process.env[m[1]] = v;
  }
}

loadEnvLocal();
const client = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL.trim(),
  process.env.SUPABASE_SERVICE_ROLE_KEY.trim()
);

/** Run every page of a paged request. */
async function pages(fetchPage) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await fetchPage(from);
    if (error) throw new Error(error.message);
    out.push(...data);
    if (data.length < 1000) return out;
  }
}

const rows = await pages((from) =>
  client.from("items").select("image_url").not("image_url", "is", null).order("id").range(from, from + 999)
);
const urls = [...new Set(rows.map((r) => r.image_url.trim()).filter((u) => /^https?:\/\//.test(u)))];
const have = new Set(
  (await pages((offset) => client.storage.from(BUCKET).list("thumbs", { limit: 1000, offset }))).map(
    (f) => `thumbs/${f.name}`
  )
);
const todo = FORCE ? urls : urls.filter((u) => !have.has(thumbPath(u)));
console.log(`${urls.length} images, ${urls.length - todo.length} already done, ${todo.length} to do${DRY_RUN ? " (dry run)" : ""}`);

const stats = { made: 0, skipped: 0, failed: [], before: 0, after: 0 };

async function download(url) {
  const get = () =>
    fetch(url.replace(/^http:/, "https:"), {
      signal: AbortSignal.timeout(30_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; thumbnailer)", Accept: "image/*" },
    });
  let res = await get();
  for (const ms of RETRY_WAITS_MS) {
    if (res.status !== 429) break;
    await wait(ms);
    res = await get();
  }
  return res;
}

async function one(url) {
  const res = await download(url);
  if (!res.ok) throw new Error(`image answered ${res.status}`);
  const bytes = Buffer.from(await res.arrayBuffer());
  const thumb = await renderThumb(bytes);
  if (!thumb) {
    stats.skipped++; // already tiny: the card keeps using the original
    return;
  }
  if (OUT) {
    const file = path.join(OUT, thumbPath(url));
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, thumb);
  }
  if (!DRY_RUN) {
    const put = () =>
      client.storage
        .from(BUCKET)
        .upload(thumbPath(url), new Blob([new Uint8Array(thumb)], { type: THUMB_CONTENT_TYPE }), {
          contentType: THUMB_CONTENT_TYPE,
          cacheControl: THUMB_CACHE_SECONDS,
          upsert: true,
        });
    let { error } = await put();
    for (const ms of RETRY_WAITS_MS) {
      if (!error) break;
      await wait(ms);
      ({ error } = await put());
    }
    if (error) throw new Error(error.message);
  }
  stats.made++;
  stats.before += bytes.length;
  stats.after += thumb.length;
}

const queue = [...todo];
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    for (let url; (url = queue.shift()); ) {
      try {
        await one(url);
      } catch (err) {
        stats.failed.push(`${url.slice(0, 100)}  ${err.message}`);
      }
      const done = stats.made + stats.skipped + stats.failed.length;
      if (done % 100 === 0) console.log(`  ${done}/${todo.length}`);
    }
  })
);

const mb = (n) => (n / 1e6).toFixed(1) + " MB";
console.log(`\nmade ${stats.made} (${mb(stats.before)} -> ${mb(stats.after)}), already small ${stats.skipped}, failed ${stats.failed.length}`);
for (const f of stats.failed) console.log("  failed:", f);
