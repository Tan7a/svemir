import type { SupabaseClient } from "@supabase/supabase-js";
import type { OrderKind } from "@/components/FilterBar";
import { dedupeBlocks, type BlockRow } from "@/lib/dedupe";
import { paperIdsForFacet } from "@/lib/queries";
import { ITEM_CARD_COLUMNS, type BlockWithChannelTags, type CardItem } from "@/lib/types";

/**
 * The Blocks grid's list, shared by the page (which renders the first
 * BLOCKS_PER_PAGE cards) and /api/blocks (which hands over the rest as you
 * scroll), so both always agree on order and filters.
 */

export const BLOCKS_PER_PAGE = 60;

// Supabase returns at most 1000 rows per request; more come in further pages.
const ROWS_PER_REQUEST = 1000;

const ALLOWED_ORDERS: Record<string, OrderKind> = {
  relevance: "relevance",
  updated: "updated",
  newest: "newest",
  oldest: "oldest",
  alphabetical: "alphabetical",
  source: "source",
  type: "type",
  vibes: "vibes",
  connections: "connections",
  random: "random",
};

export function parseOrder(v: string | null | undefined): OrderKind | null {
  return (v && ALLOWED_ORDERS[v]) || null;
}

/** One active block filter picked from a sort-dropdown submenu. */
export type BlockFilter = { kind: "kind" | "theme" | "source"; value: string };

export type BlockListParams = {
  order: OrderKind;
  facetSlug: string;
  filter: BlockFilter | null;
};

/** The value filter in a URL. Only one is honoured at a time, in this order. */
export function parseFilter(
  get: (key: string) => string | null | undefined
): BlockFilter | null {
  const kind = get("filterKind")?.trim();
  if (kind) return { kind: "kind", value: kind };
  const theme = get("filterTheme")?.trim();
  if (theme) return { kind: "theme", value: theme };
  const source = get("filterSource")?.trim();
  if (source) return { kind: "source", value: source };
  return null;
}

/** The /api/blocks address for the rest of a list. */
export function blockListUrl({ order, facetSlug, filter }: BlockListParams): string {
  const sp = new URLSearchParams({ order });
  if (facetSlug) sp.set("facet", facetSlug);
  if (filter) {
    const key = { kind: "filterKind", theme: "filterTheme", source: "filterSource" }[filter.kind];
    sp.set(key, filter.value);
  }
  return `/api/blocks?${sp}`;
}

export async function loadBlockList(
  client: SupabaseClient,
  { order, facetSlug, filter }: BlockListParams
): Promise<{ blocks: BlockWithChannelTags[]; error: string | null }> {
  // With a facet, narrow to the papers carrying it. Empty list: match nothing
  // (sentinel id) rather than everything.
  let ids: string[] | null = null;
  if (facetSlug) {
    ids = await paperIdsForFacet(facetSlug);
    if (ids.length === 0) ids = ["00000000-0000-0000-0000-000000000000"];
  }

  const rows: BlockRow[] = [];
  for (let from = 0; ; from += ROWS_PER_REQUEST) {
    // The embedded connections(channels(...)) gives each block its topic tags
    // in one round-trip. Card columns only: body_text would dwarf the rest.
    let query = client
      .from("items")
      .select(`${ITEM_CARD_COLUMNS}, connections(channels(slug, title))`)
      .range(from, from + ROWS_PER_REQUEST - 1);
    if (ids) query = query.in("id", ids);
    if (filter?.kind === "kind") query = query.eq("kind", filter.value);
    else if (filter?.kind === "source") query = query.eq("source_name", filter.value);
    // categories is a text[] column: match rows that contain the value.
    else if (filter?.kind === "theme") query = query.contains("categories", [filter.value]);

    // Orders that aren't a plain column sort start from newest-first.
    if (order === "oldest") query = query.order("created_at", { ascending: true });
    else if (order === "alphabetical") query = query.order("title", { ascending: true });
    // Cluster blocks from the same source together; unsourced last.
    else if (order === "source")
      query = query.order("source_name", { ascending: true, nullsFirst: false });
    else query = query.order("created_at", { ascending: false });
    // Tiebreak, so ties never shuffle between two requests.
    query = query.order("id");

    const { data, error } = await query;
    if (error) return { blocks: [], error: error.message };
    rows.push(...((data ?? []) as BlockRow[]));
    if ((data ?? []).length < ROWS_PER_REQUEST) break;
  }

  // Collapse duplicate saves of the same URL into one card (there's no unique
  // constraint on items.url), merging the topics from each copy.
  const blocks = dedupeBlocks(rows).map(slimForCard);

  if (order === "random") shuffle(blocks);
  else if (order === "type") orderByType(blocks);
  else if (order === "connections") {
    // Most-connected first: how many channels a block belongs to.
    blocks.sort((a, b) => b.channels.length - a.channels.length);
  }
  return { blocks, error: null };
}

/**
 * Drop text a card never shows: link and image cards have no description, and
 * paper/note cards clip theirs after a few lines. Keeps the page light.
 */
export function slimForCard<T extends CardItem>(block: T): T {
  const showsText = block.kind === "paper" || block.kind === "text";
  return {
    ...block,
    description: showsText ? (block.description?.slice(0, 400) ?? null) : null,
  };
}

/** In-place Fisher-Yates shuffle for the "Random" order. */
export function shuffle<T>(arr: T[]): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// "By type" - group by kind (links, then images, then text). Array.sort is
// stable, so within each group the created_at-desc order is preserved.
const KIND_RANK: Record<string, number> = { link: 0, image: 1, text: 2 };
function orderByType(blocks: CardItem[]): void {
  blocks.sort((a, b) => (KIND_RANK[a.kind] ?? 9) - (KIND_RANK[b.kind] ?? 9));
}
