import Link from "next/link";
import TopBar from "@/components/TopBar";
import BlocksView from "@/components/BlocksView";
import ExportPapersButton from "@/components/ExportPapersButton";
import ResearchStatsView from "@/components/ResearchStats";
import PapersTable from "@/components/PapersTable";
import { computeResearchStats, loadResearchPapers } from "@/lib/research";
import { listFacets } from "@/lib/queries";
import { supabase } from "@/lib/supabase-client";
import { FACET_DIMENSIONS } from "@/lib/constants";
import { ITEM_CARD_COLUMNS } from "@/lib/types";
import type { BlockWithChannelTags, CardItem, ChannelTag } from "@/lib/types";

export const revalidate = 3600;

/** Orders that render the papers themselves as a block grid. */
const PAPER_ORDERS = new Set([
  "newest",
  "oldest",
  "published-newest",
  "published-oldest",
  "alphabetical",
  "source",
]);

type SP = Promise<{ order?: string }>;

/**
 * Research index. Default "By theme" view = overview stats (counts, years,
 * top themes, sources, theme pairs) above the 5-dimension theme directory.
 * "Table" = every paper as a sortable, filterable table. Other orders (added /
 * published / A-Z / By source) render the papers as a block grid.
 */
export default async function FacetsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const order =
    sp?.order === "table" || (sp?.order && PAPER_ORDERS.has(sp.order))
      ? sp.order
      : "themes";

  return (
    <>
      <TopBar />
      {/* Full-width like the Blocks / Channels pages (no centered max-width) so
          the page left-aligns and the papers grid can use the full BlocksView
          card size. Header + themes sit in the same gutter as the grid. */}
      <main className="min-h-[calc(100vh-3rem)] w-full pb-10 pt-5">
        <header className="flex flex-col gap-6 px-5 sm:flex-row sm:items-start sm:gap-10 sm:px-8">
          <h1 className="font-[family-name:var(--font-display)] text-6xl tracking-wider text-neutral-100">
            Research
          </h1>
          <div className="sm:flex-1">
            <div className="ml-auto flex max-w-2xl flex-col gap-4 text-[15px] leading-relaxed text-neutral-300">
              <p>
                I&rsquo;m a PhD candidate on the topic of{" "}
                <span className="text-neutral-100">user control in AI interfaces</span>.
                I surveyed people in 46 countries and reviewed a decade of
                AI-UX research; the resulting papers are now under peer review at top
                HCI journals. The recurring finding: people want{" "}
                <span className="text-neutral-100">
                  clarity, refinement tools, and better personalization
                </span>{" "}
                - insight that shapes everything I design, including{" "}
                <a
                  href="https://flero.ai"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-100 underline decoration-neutral-700 underline-offset-2 hover:decoration-neutral-400"
                >
                  flero.ai
                </a>
                , where I lead the product design.
              </p>
              <p className="text-neutral-400">
                This is the reading behind that work - every paper I&rsquo;ve
                collected, mapped across five dimensions of AI-UX research. Browse by
                theme to see what each means, or switch the lens to read the papers
                as a grid. More about me at{" "}
                <a
                  href="https://tanjaradovanovic.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-200 underline decoration-neutral-700 underline-offset-2 hover:decoration-neutral-400"
                >
                  tanjaradovanovic.com
                </a>
                .
              </p>
            </div>
            {/* Owner-only: the whole library as a CSV table. */}
            <div className="mt-5">
              <ExportPapersButton label="Export all papers (CSV)" />
            </div>
          </div>
        </header>

        <div className="mt-10">
          {order === "themes" ? (
            <div className="flex flex-col gap-14 px-5 sm:px-8">
              <OverviewStats />
              <ThemesDirectory />
            </div>
          ) : order === "table" ? (
            <div className="px-5 sm:px-8">
              <TableView />
            </div>
          ) : (
            <PapersGrid order={order} />
          )}
        </div>
      </main>
    </>
  );
}

/** Headline numbers + small charts over every public paper. */
async function OverviewStats() {
  const papers = await loadResearchPapers();
  if (!papers || papers.length === 0) return null;
  return <ResearchStatsView stats={computeResearchStats(papers)} />;
}

/** The "Table" view: every paper with its metadata and themes. */
async function TableView() {
  const papers = await loadResearchPapers();
  if (!papers) {
    return <p className="text-sm text-red-400">Failed to load papers.</p>;
  }
  return <PapersTable papers={papers} />;
}

/** The default view: every theme grouped by its dimension. */
async function ThemesDirectory() {
  const facets = await listFacets();
  const byDimension = FACET_DIMENSIONS.map((d) => ({
    ...d,
    facets: facets.filter((f) => f.dimension === d.key),
  })).filter((g) => g.facets.length > 0);

  if (facets.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No themes yet - run the ingestion to populate them.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-9">
      {byDimension.map((g) => (
        <section key={g.key}>
          <h2 className="mb-4 text-lg font-semibold text-neutral-100">
            {g.label}
            <span className="ml-2 text-sm font-normal text-neutral-500">
              {g.facets.length}
            </span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {g.facets.map((f) => (
              <Link
                key={f.slug}
                href={`/facet/${f.slug}`}
                className="rounded-full border border-neutral-700 px-4 py-2 text-[15px] text-neutral-100 transition-colors hover:border-neutral-100 hover:bg-neutral-900"
              >
                {f.value}
                <span className="ml-2 text-neutral-500">{f.paper_count}</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** A raw items row with the embedded channels join. */
type PaperRow = CardItem & { connections: { channels: unknown }[] | null };

/** Flatten a row's embedded connections into a unique list of channel tags. */
function channelsFromRow(row: PaperRow): ChannelTag[] {
  const out: ChannelTag[] = [];
  const seen = new Set<string>();
  for (const conn of row.connections ?? []) {
    const raw = conn.channels;
    const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
    for (const ch of list as ChannelTag[]) {
      if (ch?.slug && !seen.has(ch.slug)) {
        seen.add(ch.slug);
        out.push({ slug: ch.slug, title: ch.title });
      }
    }
  }
  return out;
}

/** The alternate view: research papers as a sortable block grid. */
async function PapersGrid({ order }: { order: string }) {
  if (!supabase) return null;

  let query = supabase
    .from("items")
    .select(`${ITEM_CARD_COLUMNS}, connections(channels(slug, title))`)
    .eq("kind", "paper")
    .limit(500);
  switch (order) {
    case "published-newest":
      query = query
        .order("paper_year", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      break;
    case "published-oldest":
      query = query
        .order("paper_year", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });
      break;
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "alphabetical":
      query = query.order("title", { ascending: true });
      break;
    case "source":
      query = query.order("source_name", { ascending: true, nullsFirst: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const { data, error } = await query;
  if (error) {
    return (
      <p className="text-sm text-red-400">Failed to load papers: {error.message}</p>
    );
  }

  const papers: BlockWithChannelTags[] = ((data ?? []) as PaperRow[]).map(
    (row) => {
      const { connections: _c, ...item } = row;
      void _c;
      return { ...(item as CardItem), channels: channelsFromRow(row) };
    }
  );

  // BlocksView owns its own horizontal padding (px-3 sm:px-8) and full-width
  // responsive grid, so render it directly - same card size as the Blocks page.
  return <BlocksView blocks={papers} />;
}
