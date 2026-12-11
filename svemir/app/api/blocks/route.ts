import { NextRequest, NextResponse } from "next/server";
import { BLOCKS_PER_PAGE, loadBlockList, parseFilter, parseOrder } from "@/lib/block-list";
import { supabase } from "@/lib/supabase-client";

/**
 * GET /api/blocks: everything after the Blocks grid's first page, fetched once
 * when you scroll towards its end. Public data only (anon client, so
 * row-level security keeps private channels out).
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
  return NextResponse.json(
    // A random list comes out differently every time, so "after the first 60"
    // means nothing: send it all and let the grid skip what it already shows.
    { blocks: order === "random" ? blocks : blocks.slice(BLOCKS_PER_PAGE) },
    { headers: { "Cache-Control": "no-store" } }
  );
}
