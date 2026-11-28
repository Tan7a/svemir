import type { SupabaseClient } from "@supabase/supabase-js";
import { ITEM_CARD_COLUMNS, type CardItem, type BlockWithChannelTags } from "@/lib/types";
import { dedupeBlocks, type BlockRow } from "@/lib/dedupe";
import { recentChannels, type RecentChannel } from "@/lib/channels";
import { toPlain, snippetAround } from "@/lib/highlight";

/**
 * The one search engine behind both the quick panel (/ or Cmd+K, via
 * /api/search) and the full /search page, so the two always agree.
 *
 * Blocks: the search_items RPC (migration 0014: prefix matching, author names,
 * a sort argument, highlighted snippets). Until that migration is run, falls
 * back to search_block_cards (0011) / search_blocks (0006) and sorts by date
 * here. If full-text search finds nothing, a substring (ilike) scan catches
 * mid-word and URL matches. Channels and concepts are small tables, matched
 * with ilike.
 *
 * Always called with the anon client, so row-level security (0012) keeps
 * private channels and their blocks out of every result.
 */

export type SearchSort = "newest" | "oldest" | "relevance";

export const SEARCH_SORTS: { value: SearchSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "relevance", label: "Best match" },
];

export function parseSort(v: string | null | undefined): SearchSort {
  return v === "oldest" || v === "relevance" ? v : "newest";
}

export type SearchBlock = BlockWithChannelTags & { snippet: string | null };

export type ChannelHit = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  block_count: number;
  /** Up to 4 newest-added cards, for the search panel's preview. */
  covers?: Pick<CardItem, "id" | "title" | "image_url" | "kind">[];
};

export type ConceptHit = {
  id: string;
  slug: string;
  term: string;
  block_count: number;
};

export type SearchResults = {
  q: string;
  sort: SearchSort;
  blocks: SearchBlock[];
  papers: SearchBlock[];
  channels: ChannelHit[];
  concepts: ConceptHit[];
};

export type SearchSuggestions = {
  concepts: ConceptHit[];
  channels: RecentChannel[];
};

/** Collapse whitespace and cap length so a pasted essay can't hog the DB. */
export function cleanQuery(q: string | null | undefined): string {
  return (q ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
}

type RpcRow = CardItem & { snippet?: string | null };

function pickCard(r: RpcRow): RpcRow {
  return {
    id: r.id,
    url: r.url,
    title: r.title,
    description: r.description,
    image_url: r.image_url,
    source_name: r.source_name,
    kind: r.kind,
    categories: r.categories ?? [],
    created_at: r.created_at,
    paper_authors: r.paper_authors ?? null,
    paper_year: r.paper_year ?? null,
    snippet: r.snippet ?? null,
  };
}

function byDate(sort: SearchSort) {
  const dir = sort === "oldest" ? 1 : -1;
  return (a: { created_at: string }, b: { created_at: string }) =>
    dir * (new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
}

const EMPTY = (q: string, sort: SearchSort): SearchResults => ({
  q,
  sort,
  blocks: [],
  papers: [],
  channels: [],
  concepts: [],
});

export async function runSearch(
  client: SupabaseClient,
  rawQ: string,
  { sort = "newest", limit = 60 }: { sort?: SearchSort; limit?: number } = {}
): Promise<SearchResults> {
  const q = cleanQuery(rawQ);
  if (!q) return EMPTY(q, sort);

  // Characters that would break a PostgREST .or() filter string.
  const safe = q.replace(/[%,()*\\]/g, " ").trim();
  const pattern = `%${safe}%`;

  // --- Blocks -------------------------------------------------------------
  let rows: RpcRow[] = [];
  const v2 = await client.rpc("search_items", { q, lim: limit, sort });
  if (!v2.error && Array.isArray(v2.data)) {
    rows = (v2.data as RpcRow[]).map(pickCard);
  } else {
    let res = await client.rpc("search_block_cards", { q, lim: limit });
    if (res.error) res = await client.rpc("search_blocks", { q, lim: limit });
    rows = !res.error && Array.isArray(res.data) ? (res.data as RpcRow[]).map(pickCard) : [];
    if (sort !== "relevance") rows.sort(byDate(sort));
  }
  if (rows.length === 0 && safe) {
    const { data } = await client
      .from("items")
      .select(ITEM_CARD_COLUMNS)
      .or(
        `title.ilike.${pattern},description.ilike.${pattern},url.ilike.${pattern},source_name.ilike.${pattern},body_text.ilike.${pattern}`
      )
      .order("created_at", { ascending: sort === "oldest" })
      .limit(limit);
    rows = ((data ?? []) as unknown as RpcRow[]).map(pickCard);
  }

  // No server snippet (fallback path): cut one from the description.
  for (const r of rows) {
    if (!r.snippet && r.description) r.snippet = snippetAround(r.description, q);
    else if (r.snippet) r.snippet = toPlain(r.snippet);
  }

  // Channel chips for each hit, in one query. Private channels come back null
  // under RLS and are dropped by channelsFromRow.
  const ids = rows.map((r) => r.id);
  const connsByBlock = new Map<string, { channels: unknown }[]>();
  if (ids.length) {
    const { data: conns } = await client
      .from("connections")
      .select("block_id, channels(slug, title)")
      .in("block_id", ids);
    for (const c of (conns ?? []) as { block_id: string; channels: unknown }[]) {
      const list = connsByBlock.get(c.block_id) ?? [];
      list.push({ channels: c.channels });
      connsByBlock.set(c.block_id, list);
    }
  }
  const withConns: (BlockRow & { snippet: string | null })[] = rows.map((r) => ({
    ...r,
    snippet: r.snippet ?? null,
    connections: connsByBlock.get(r.id) ?? [],
  }));
  const deduped = dedupeBlocks(withConns) as SearchBlock[];

  // --- Channels + concepts -------------------------------------------------
  const [channelsRes, conceptsRes] = await Promise.all([
    safe
      ? client
          .from("channels")
          .select(
            "id, slug, title, description, meta:connections(count), covers:connections(connected_at, items(id, title, image_url, kind))"
          )
          .or(`title.ilike.${pattern},description.ilike.${pattern}`)
          .order("connected_at", { referencedTable: "covers", ascending: false })
          .limit(4, { referencedTable: "covers" })
          .order("created_at", { ascending: sort === "oldest" })
          .limit(30)
      : Promise.resolve({ data: [] }),
    safe
      ? client
          .from("concepts")
          .select("id, slug, term, block_count")
          .ilike("term", pattern)
          .order("block_count", { ascending: false })
          .limit(12)
      : Promise.resolve({ data: [] }),
  ]);

  type Cover = NonNullable<ChannelHit["covers"]>[number];
  type ChannelRow = Omit<ChannelHit, "block_count" | "covers"> & {
    meta: { count: number }[] | null;
    covers: { items: Cover | Cover[] | null }[] | null;
  };
  const lowerQ = safe.toLowerCase();
  const channels: ChannelHit[] = ((channelsRes.data ?? []) as ChannelRow[]).map(
    ({ meta, covers, ...c }) => ({
      ...c,
      block_count: meta?.[0]?.count ?? 0,
      covers: (covers ?? [])
        .map((r) => (Array.isArray(r.items) ? r.items[0] : r.items))
        .filter((it): it is Cover => !!it),
    })
  );
  if (sort === "relevance") {
    // Title hits before description-only hits; stable, so date order holds within.
    channels.sort(
      (a, b) =>
        Number(!a.title.toLowerCase().includes(lowerQ)) -
        Number(!b.title.toLowerCase().includes(lowerQ))
    );
  }
  const concepts = ((conceptsRes.data ?? []) as ConceptHit[]).filter(
    (c) => c.block_count > 0
  );

  return {
    q,
    sort,
    blocks: deduped.filter((b) => b.kind !== "paper"),
    papers: deduped.filter((b) => b.kind === "paper"),
    channels,
    concepts,
  };
}

/** What the quick panel offers before you type: big themes + live channels. */
export async function searchSuggestions(
  client: SupabaseClient
): Promise<SearchSuggestions> {
  const [conceptsRes, channels] = await Promise.all([
    client
      .from("concepts")
      .select("id, slug, term, block_count")
      .gt("block_count", 0)
      .order("block_count", { ascending: false })
      .limit(10),
    recentChannels(client, 5),
  ]);
  return {
    concepts: (conceptsRes.data ?? []) as ConceptHit[],
    channels,
  };
}
