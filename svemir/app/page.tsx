import Link from "next/link";
import { redirect } from "next/navigation";
import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase-client";
import TopBar from "@/components/TopBar";
import { type ViewKind, type OrderKind } from "@/components/FilterBar";
import BlocksView from "@/components/BlocksView";
import BlocksVibeView from "@/components/BlocksVibeView";
import ChannelsView, { type IndexChannel } from "@/components/ChannelsView";
import HomeView from "@/components/home/HomeView";
import { loadGarden } from "@/lib/garden";
import { HOME_BLOCK_COUNT, isHomeSummary } from "@/lib/home";
import type { SupabaseClient } from "@supabase/supabase-js";
import { compareChannelRecency } from "@/lib/channels";
import {
  BLOCKS_PER_PAGE,
  blockListUrl,
  loadBlockList,
  parseFilter,
  parseOrder,
  shuffle,
  slimForCard,
  type BlockFilter,
} from "@/lib/block-list";
import { HOME_TAG } from "@/lib/revalidate";
import { ITEM_CARD_COLUMNS } from "@/lib/types";
import { dedupeBlocks, type BlockRow } from "@/lib/dedupe";
import type {
  Channel,
  ChannelWithBlocks,
  CardItem,
} from "@/lib/types";

export const revalidate = 3600;

const ALLOWED_VIEWS: Record<string, ViewKind> = {
  channels: "channels",
  blocks: "blocks",
};

type SP = Promise<{
  view?: string;
  order?: string;
  q?: string;
  facet?: string;
  filterKind?: string;
  filterTheme?: string;
  filterSource?: string;
}>;

export default async function Home({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const view: ViewKind =
    (sp.view && ALLOWED_VIEWS[sp.view]) || "blocks";
  // Channels default to "updated" (recently updated first, so channels with
  // new things surface); blocks default to "newest". Both
  // still honour an explicit ?order= in the URL. Must stay in sync with
  // defaultOrder in components/OrderDropdown.tsx.
  const order: OrderKind =
    parseOrder(sp.order) ||
    (view === "channels" ? "updated" : "newest");
  const q = (sp.q ?? "").trim();
  // Search moved to its own page (/search) plus the quick panel (/ or Cmd+K).
  // Old /?q= links and bookmarks keep working.
  if (q) redirect(`/search?q=${encodeURIComponent(q)}`);
  const facetSlug = (sp.facet ?? "").trim();

  // A block filter comes from a sort-dropdown submenu (By type/theme/source →
  // pick a value). Only one is honoured at a time, in this precedence.
  const blockFilter = parseFilter((k) => sp[k as keyof typeof sp]);

  if (!supabase) {
    return (
      <>
        <TopBar />
        <main className="p-8 text-sm text-neutral-400">
          Supabase is not configured. Add{" "}
          <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code>.env.local</code>.
        </main>
      </>
    );
  }

  // Bare "/": the archive summary homepage instead of the Blocks grid.
  if (isHomeSummary((k) => sp[k as keyof typeof sp])) {
    return (
      <>
        <TopBar hideSearch />
        <HomeRoute />
      </>
    );
  }

  return (
    <>
      <TopBar />
      <header className="flex flex-col gap-6 px-5 pt-4 pb-4 sm:flex-row sm:items-start sm:gap-10 sm:px-8">
        <Link href={view === "channels" ? "/?view=channels" : "/?view=blocks"}>
          <h1 className="font-[family-name:var(--font-display)] text-6xl tracking-wider text-neutral-100">
            {view === "channels" ? "Channels" : "Blocks"}
          </h1>
        </Link>
        <div className="sm:flex-1">
          <div className="ml-auto max-w-md text-[15px] leading-relaxed text-neutral-300">
            <p>
              {view === "channels"
                ? "Channels group related blocks by theme or project, and a block can belong to several at once."
                : "Blocks are the smallest pieces of svemir: links, images, notes and papers I’ve collected."}
            </p>
            <Counts />
          </div>
        </div>
      </header>

      <main>
        {facetSlug ? (
          <BlocksRoute order={order} facetSlug={facetSlug} />
        ) : view === "blocks" || blockFilter ? (
          <BlocksRoute order={order} blockFilter={blockFilter} />
        ) : (
          <ChannelsRoute order={order} />
        )}
      </main>
    </>
  );
}

/**
 * The header's stats line. Its own component so the page doesn't wait for the
 * counts before it starts fetching the grid: both now load side by side.
 * "estimated" answers from planner statistics instead of scanning the table.
 */
async function Counts() {
  if (!supabase) return null;
  const [{ count: blockCount }, { count: channelCount }] = await Promise.all([
    supabase.from("items").select("id", { count: "estimated", head: true }),
    supabase.from("channels").select("id", { count: "estimated", head: true }),
  ]);
  return (
    <p className="mt-2 text-right text-xs text-neutral-500">
      {blockCount ?? 0} blocks · {channelCount ?? 0} channels · {blockCount ?? 0} nodes
    </p>
  );
}

/** Human labels for the `kind` column, used in the filter banner. */
const KIND_LABEL: Record<string, string> = {
  link: "Links",
  image: "Images",
  text: "Text",
  paper: "Papers",
};

/** Server component fetching items for the Blocks view (optionally facet- or value-filtered). */
async function BlocksRoute({
  order,
  facetSlug,
  blockFilter,
}: {
  order: OrderKind;
  facetSlug?: string;
  blockFilter?: BlockFilter | null;
}) {
  if (!supabase) return null;

  const params = { order, facetSlug: facetSlug ?? "", filter: blockFilter ?? null };
  const [{ blocks, error }, facetRes] = await Promise.all([
    loadBlockList(supabase, params),
    facetSlug
      ? supabase
          .from("paper_facets")
          .select("value, dimension")
          .eq("slug", facetSlug)
          .maybeSingle()
      : null,
  ]);
  const filterFacet =
    (facetRes?.data as { value: string; dimension: string } | null | undefined) ?? null;
  if (error) {
    return (
      <div className="p-8 text-sm text-red-400">
        Failed to load blocks: {error}
      </div>
    );
  }
  // Only the first page of cards ships with the page; the grid fetches the
  // rest from /api/blocks as you scroll. The key gives each order and filter a
  // fresh grid, so one list's later pages can't leak into another's.
  const listUrl = blockListUrl(params);
  const grid = (
    <BlocksView
      key={listUrl}
      blocks={blocks.slice(0, BLOCKS_PER_PAGE)}
      moreUrl={blocks.length > BLOCKS_PER_PAGE ? listUrl : undefined}
    />
  );
  // Vibes: an interactive scale over the top concepts. Fetch the 7 most
  // prevalent concepts, then which of the on-screen blocks mention each -
  // the client component scrubs between those buckets with no further I/O.
  if (order === "vibes") {
    // 9 stops: two pinned vibes that always get a dot (AI and the future),
    // topped up with the most prevalent concepts. Sorted by prevalence so the
    // scale runs big themes → niche ones and the pins slot in naturally. A
    // pinned slug that no longer exists simply drops out.
    const PINNED_SLUGS = ["artificial-intelligence", "future"];
    const VIBE_STOPS = 9;
    type ConceptRow = {
      id: string;
      term: string;
      slug: string;
      block_count: number;
    };
    const [pinnedRes, topRes] = await Promise.all([
      supabase
        .from("concepts")
        .select("id, term, slug, block_count")
        .in("slug", PINNED_SLUGS),
      supabase
        .from("concepts")
        .select("id, term, slug, block_count")
        .order("block_count", { ascending: false })
        .limit(VIBE_STOPS),
    ]);
    const pinned = (pinnedRes.data ?? []) as ConceptRow[];
    const filler = ((topRes.data ?? []) as ConceptRow[]).filter(
      (c) => !pinned.some((p) => p.slug === c.slug)
    );
    const topConcepts = [...pinned, ...filler]
      .slice(0, VIBE_STOPS)
      .sort((a, b) => b.block_count - a.block_count);
    const conceptIds = topConcepts.map((c) => c.id);
    const { data: links } = conceptIds.length
      ? await supabase
          .from("block_concepts")
          .select("block_id, concept_id")
          .in("concept_id", conceptIds)
          .limit(8000)
      : { data: [] };
    // Keep only links to blocks actually in the grid (dedupe may have
    // dropped some), then group block ids per concept.
    const inGrid = new Set(blocks.map((b) => b.id));
    const byConcept = new Map<string, string[]>();
    for (const l of (links ?? []) as { block_id: string; concept_id: string }[]) {
      if (!inGrid.has(l.block_id)) continue;
      const bucket =
        byConcept.get(l.concept_id) ??
        byConcept.set(l.concept_id, []).get(l.concept_id)!;
      bucket.push(l.block_id);
    }
    const vibes = topConcepts
      .map((c) => ({
        term: c.term,
        slug: c.slug,
        blockIds: byConcept.get(c.id) ?? [],
      }))
      .filter((v) => v.blockIds.length > 0);
    // Only the blocks some vibe mentions: the rest can never be shown here.
    const inVibe = new Set(vibes.flatMap((v) => v.blockIds));
    return <BlocksVibeView blocks={blocks.filter((b) => inVibe.has(b.id))} vibes={vibes} />;
  }
  if (filterFacet) {
    return (
      <>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-900 px-5 py-3 text-sm">
          <span className="text-neutral-500">Filtered by theme</span>
          <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-xs text-neutral-200">
            {filterFacet.value}
          </span>
          <span className="text-neutral-500">{blocks.length} paper{blocks.length === 1 ? "" : "s"}</span>
          <Link href="/?view=blocks" className="ml-auto text-xs text-neutral-400 hover:text-neutral-100">
            clear ✕
          </Link>
        </div>
        {grid}
      </>
    );
  }

  if (blockFilter) {
    const label =
      blockFilter.kind === "kind"
        ? "type"
        : blockFilter.kind === "source"
          ? "source"
          : "theme";
    const shown =
      blockFilter.kind === "kind"
        ? KIND_LABEL[blockFilter.value] ?? blockFilter.value
        : blockFilter.value;
    return (
      <>
        <div className="flex flex-wrap items-center gap-3 border-b border-neutral-900 px-5 py-3 text-sm">
          <span className="text-neutral-500">Filtered by {label}</span>
          <span className="rounded-full border border-neutral-700 px-2.5 py-0.5 text-xs text-neutral-100">
            {shown}
          </span>
          <span className="text-neutral-500">
            {blocks.length} block{blocks.length === 1 ? "" : "s"}
          </span>
          <Link
            href="/?view=blocks"
            className="ml-auto text-xs text-neutral-400 hover:text-neutral-100"
          >
            clear ✕
          </Link>
        </div>
        {grid}
      </>
    );
  }

  return grid;
}

/**
 * Server component fetching channels + their connected blocks.
 *
 * One request, three aliased embeds of the same connections relation:
 * `covers` carries only the 8 newest-added cards each strip renders,
 * `meta` the true block count, `latest` the most recent connected_at for
 * the "Recently updated" order. Unlike the previous items(*) nested
 * select, payload no longer grows with total connections - each channel
 * contributes at most 8 slim cards + 2 numbers.
 */
async function ChannelsRoute({ order }: { order: OrderKind }) {
  if (!supabase) return null;
  const { channels, error } = await loadIndexChannels(supabase, order);
  if (error) {
    return (
      <div className="p-8 text-sm text-red-400">
        Failed to load channels: {error}
      </div>
    );
  }
  return <ChannelsView channels={channels} />;
}

/**
 * Every channel with its 12 newest-added cover cards, block count, last
 * activity and nesting info, sorted by `order`. Shared by the Channels view and
 * the summary homepage.
 */
async function loadIndexChannels(
  client: SupabaseClient,
  order: OrderKind
): Promise<{ channels: IndexChannel[]; error: string | null }> {
  const { data: chData, error: chErr } = await client
    .from("channels")
    .select(
      `*,
       covers:connections(connected_at, items(${ITEM_CARD_COLUMNS})),
       meta:connections(count),
       latest:connections(connected_at)`
    )
    // Newest-added covers: the strip previews what most recently landed.
    .order("connected_at", { referencedTable: "covers", ascending: false })
    .limit(12, { referencedTable: "covers" })
    .order("connected_at", { referencedTable: "latest", ascending: false })
    .limit(1, { referencedTable: "latest" })
    .limit(500);

  if (chErr) return { channels: [], error: chErr.message };

  type ChannelRow = Channel & {
    covers: { connected_at: string | null; items: CardItem | CardItem[] | null }[] | null;
    meta: { count: number }[] | null;
    latest: { connected_at: string | null }[] | null;
  };
  // Carry last_connected_at alongside the card data so we can order by it.
  type EnrichedChannel = ChannelWithBlocks & { last_connected_at: string | null };

  const enriched: EnrichedChannel[] = (
    (chData ?? []) as unknown as ChannelRow[]
  ).map((c) => {
    const { covers, meta, latest, ...rest } = c;
    const blocks = (covers ?? [])
      .map((row) => (Array.isArray(row.items) ? row.items[0] : row.items))
      .filter((it): it is CardItem => !!it)
      .map(slimForCard);
    return {
      ...rest,
      blocks, // already newest-added first and capped server-side
      block_count: meta?.[0]?.count ?? 0,
      last_connected_at: latest?.[0]?.connected_at ?? null,
    };
  });

  sortChannels(enriched, order);

  // Nesting info for the index: how many channels sit inside each one, and the
  // parent's title for nested ones (shown when a filter surfaces them).
  const titleById = new Map(enriched.map((c) => [c.id, c.title]));
  const childCount = new Map<string, number>();
  for (const c of enriched) {
    if (c.parent_id) childCount.set(c.parent_id, (childCount.get(c.parent_id) ?? 0) + 1);
  }
  const channels: IndexChannel[] = enriched.map((c) => ({
    ...c,
    child_count: childCount.get(c.id) ?? 0,
    parent_title: c.parent_id ? titleById.get(c.parent_id) ?? null : null,
  }));
  return { channels, error: null };
}

/**
 * The bare "/" homepage: a summary of the whole archive (search, what just
 * landed, recently updated channels, a glimpse of the garden), each section
 * leading into its part of the site.
 */
/** How many recently updated channels the homepage lists. */
const HOME_CHANNELS = 8;

/**
 * Everything the homepage shows, cached for an hour across visitors (the
 * same 1h rhythm as the site's other pages). The page itself can't be ISR
 * cached because it reads searchParams, so without this every visit re-ran
 * the garden + 500-channel queries. Edits still show up straight away:
 * every mutation calls revalidateHome(), which throws this entry away.
 * Plain JSON in and out, and the anon client (no cookies), as
 * unstable_cache requires.
 */
const loadHomeData = unstable_cache(
  async () => {
    if (!supabase) return null;
    const client = supabase;
    const [{ data: newest }, chRes, garden] = await Promise.all([
      client
        .from("items")
        .select(`${ITEM_CARD_COLUMNS}, connections(channels(slug, title))`)
        .order("created_at", { ascending: false })
        // Plenty of spare rows: duplicate saves are merged below, and the
        // grid needs enough for its full rows.
        .limit(HOME_BLOCK_COUNT * 2),
      loadIndexChannels(client, "updated"),
      loadGarden(client),
    ]);
    return {
      newest: dedupeBlocks((newest ?? []) as BlockRow[]).slice(0, HOME_BLOCK_COUNT).map(slimForCard),
      // Only what the homepage shows, so the cached copy stays small.
      channels: chRes.channels.filter((c) => c.block_count > 0).slice(0, HOME_CHANNELS),
      gardens: garden.gardens,
      roots: garden.roots,
    };
  },
  ["svemir-home-v3"],
  { revalidate: 3600, tags: [HOME_TAG] }
);

async function HomeRoute() {
  const data = await loadHomeData();
  if (!data) return null;
  return (
    <HomeView
      newest={data.newest}
      channels={data.channels}
      gardens={data.gardens}
      roots={data.roots}
    />
  );
}

/**
 * Order channels in place. The channels view defaults to "updated" (see
 * the ?order= parsing above); "updated", the switch's fallback branch, reuses
 * the shared most-recently-connected comparator from lib/channels so the home
 * view and the recent-channels picker stay consistent.
 */
function sortChannels(
  channels: (ChannelWithBlocks & { last_connected_at: string | null })[],
  order: OrderKind
): void {
  switch (order) {
    case "newest":
      channels.sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
    case "oldest":
      channels.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      break;
    case "alphabetical":
      channels.sort((a, b) => a.title.localeCompare(b.title));
      break;
    case "connections":
      channels.sort((a, b) => b.block_count - a.block_count);
      break;
    case "random":
      shuffle(channels);
      break;
    case "updated":
    default:
      channels.sort(compareChannelRecency);
      break;
  }
}
