import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase-client";
import {
  cleanQuery,
  parseSort,
  runSearch,
  searchSuggestions,
} from "@/lib/search";

/**
 * GET /api/search?q=&sort= - JSON for the quick search panel.
 *
 * With no q it returns suggestions (top concepts + recently updated channels)
 * for the panel's empty state. Uses the anon client, so private channels never
 * appear. Answers are identical for every visitor, so the CDN may cache them
 * briefly (a plain HTTP cache header, not ISR - no Vercel ISR writes).
 */
export const runtime = "nodejs";

const PANEL_LIMIT = 40;

export async function GET(req: NextRequest) {
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });
  }
  const q = cleanQuery(req.nextUrl.searchParams.get("q"));
  const sort = parseSort(req.nextUrl.searchParams.get("sort"));
  const headers = {
    "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300",
  };

  if (!q) {
    const suggestions = await searchSuggestions(supabase);
    return NextResponse.json({ suggestions }, { headers });
  }

  const results = await runSearch(supabase, q, { sort, limit: PANEL_LIMIT });
  return NextResponse.json({ results }, { headers });
}
