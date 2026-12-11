import { NextRequest, NextResponse } from "next/server";
import { BLOCKS_PER_PAGE, loadBlockList, parseFilter, parseOrder } from "@/lib/block-list";
import { supabase } from "@/lib/supabase-client";

/** A whole number from the URL, or null when absent or nonsense. */
function count(v: string | null): number | null {
  const n = v === null ? NaN : Number(v);
  return Number.isInteger(n) && n >= 0 ? n : null;
}

/**
 * GET /api/blocks: everything after the Blocks grid's first page, fetched once
 * when you scroll towards its end. With ?offset= and ?limit=, just that slice
 * (the homepage's "See more"). Public data only (anon client, so row-level
 * security keeps private channels out).
 */
export async function GET(req: NextRequest) {
  if (!supabase) return NextResponse.json({ blocks: [] });
  const sp = req.nextUrl.searchParams;
  const order = parseOrder(sp.get("order")) ?? "newest";
  const { blocks, error } = await loadBlockList(supabase, {
    order,
    facetSlug: (sp.get("facet") ?? "").trim(),
    filter: parseFilter((k) => sp.get(k)),
  });
  if (error) return NextResponse.json({ error }, { status: 500 });
  const offset = count(sp.get("offset")) ?? BLOCKS_PER_PAGE;
  const limit = count(sp.get("limit"));
  return NextResponse.json(
    // A random list comes out differently every time, so "after the first 60"
    // means nothing: send it all and let the grid skip what it already shows.
    { blocks: order === "random" ? blocks : blocks.slice(offset, limit === null ? undefined : offset + limit) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
