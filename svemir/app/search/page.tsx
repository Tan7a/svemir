import Link from "next/link";
import type { Metadata } from "next";
import TopBar from "@/components/TopBar";
import { supabase } from "@/lib/supabase-client";
import {
  SEARCH_SORTS,
  cleanQuery,
  parseSort,
  runSearch,
  searchSuggestions,
  type SearchResults,
  type SearchSort,
} from "@/lib/search";
import SearchBlockList, { LayoutToggle } from "@/components/search/SearchBlockList";
import { ChannelResult, ConceptResult } from "@/components/search/ResultRows";

/**
 * Full search results: /search?q=&type=&sort=
 *
 * Tabs (All, Blocks, Papers, Channels, Concepts) and sort (Newest by default,
 * Oldest, Best match) are plain links that keep the rest of the URL, so every
 * view is shareable and works without JavaScript. The quick panel (/ or
 * Cmd+K) is the fast path; this page is for digging through everything.
 */

type SearchType = "all" | "blocks" | "papers" | "channels" | "concepts";
const TYPES: { value: SearchType; label: string }[] = [
  { value: "all", label: "All" },
  { value: "blocks", label: "Blocks" },
  { value: "papers", label: "Papers" },
  { value: "channels", label: "Channels" },
  { value: "concepts", label: "Concepts" },
];

function parseType(v: string | undefined): SearchType {
  return TYPES.some((t) => t.value === v) ? (v as SearchType) : "all";
}

type SP = Promise<{ q?: string; type?: string; sort?: string }>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const q = cleanQuery((await searchParams).q);
  return { title: q ? `“${q}” · Search · Svemir` : "Search · Svemir" };
}

function href(q: string, type: SearchType, sort: SearchSort) {
  const p = new URLSearchParams({ q });
  if (type !== "all") p.set("type", type);
  if (sort !== "newest") p.set("sort", sort);
  return `/search?${p.toString()}`;
}

function counts(r: SearchResults): Record<SearchType, number> {
  const blocks = r.blocks.length;
  const papers = r.papers.length;
  const channels = r.channels.length;
  const concepts = r.concepts.length;
  return { all: blocks + papers + channels + concepts, blocks, papers, channels, concepts };
}

const H2 = "mb-2 text-xs uppercase tracking-wide text-neutral-500";
const ALL_PREVIEW = { channels: 6, concepts: 12, papers: 8, blocks: 30 };

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = cleanQuery(sp.q);
  const type = parseType(sp.type);
  const sort = parseSort(sp.sort);

  const results = supabase && q ? await runSearch(supabase, q, { sort, limit: 100 }) : null;
  const suggestions =
    supabase && (!q || (results && counts(results).all === 0))
      ? await searchSuggestions(supabase)
      : null;
  const c = results ? counts(results) : null;

  const showAll = type === "all";
  const section = (t: SearchType) => showAll || type === t;
  const more = (t: SearchType, n: number, cap: number) =>
    showAll && n > cap ? (
      <Link href={href(q, t, sort)} className="mt-1 inline-block px-3 text-xs text-neutral-400 hover:text-neutral-100">
        See all {n} {t}
      </Link>
    ) : null;

  return (
    <>
      <TopBar />
      <header className="px-5 pb-2 pt-4 sm:px-8">
        <h1 className="font-[family-name:var(--font-display)] text-6xl tracking-wider text-neutral-100">
          Search
        </h1>
        <form action="/search" className="mt-4 flex max-w-3xl items-center gap-3 border-b border-neutral-800 pb-2 focus-within:border-neutral-600">
          <input
            key={q}
            name="q"
            defaultValue={q}
            autoFocus={!q}
            placeholder="What are you curious about today?"
            aria-label="Search svemir"
            className="min-w-0 flex-1 bg-transparent text-xl text-neutral-100 placeholder:text-neutral-600 focus:outline-none"
            enterKeyHint="search"
            autoComplete="off"
          />
          {type !== "all" && <input type="hidden" name="type" value={type} />}
          {sort !== "newest" && <input type="hidden" name="sort" value={sort} />}
          <button type="submit" className="hover:hover-frame rounded-full border border-neutral-800 px-3 py-1 text-sm text-neutral-300 hover:text-neutral-100">
            Search
          </button>
        </form>
      </header>

      <main className="px-5 pb-24 sm:px-8">
        {results && c && (
          <>
            {/* Tabs + sort + layout */}
            <div className="sticky top-12 z-20 -mx-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-neutral-900 bg-background px-5 py-2.5 sm:-mx-8 sm:px-8">
              <nav className="-mx-1 flex gap-1 overflow-x-auto" aria-label="Result types">
                {TYPES.map((t) => (
                  <Link
                    key={t.value}
                    href={href(q, t.value, sort)}
                    aria-current={type === t.value ? "page" : undefined}
                    className={`hover:hover-frame shrink-0 rounded-full px-3 py-1 text-sm transition-colors ${
                      type === t.value
                        ? "bg-neutral-800 text-neutral-100"
                        : "text-neutral-400 hover:text-neutral-100"
                    }`}
                  >
                    {t.label}
                    <span className="ml-1.5 text-xs text-neutral-500">{c[t.value]}</span>
                  </Link>
                ))}
              </nav>
              <div className="ml-auto flex items-center gap-3">
                <div className="flex items-center gap-1 text-sm" aria-label="Sort">
                  {SEARCH_SORTS.map((s) => (
                    <Link
                      key={s.value}
                      href={href(q, type, s.value)}
                      aria-current={sort === s.value ? "true" : undefined}
                      className={`hover:hover-frame rounded-full px-2.5 py-1 transition-colors ${
                        sort === s.value ? "text-neutral-100 underline underline-offset-4" : "text-neutral-500 hover:text-neutral-200"
                      }`}
                    >
                      {s.label}
                    </Link>
                  ))}
                </div>
                {(type === "all" || type === "blocks") && c.blocks > 0 && <LayoutToggle />}
              </div>
            </div>

            {c.all === 0 && (
              <div className="max-w-3xl py-12">
                <p className="text-lg text-neutral-200">
                  Nothing matches <span className="text-neutral-50">“{q}”</span>.
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  Try fewer words, a different spelling, or start from one of the big themes below.
                </p>
              </div>
            )}

            <div className="flex max-w-4xl flex-col gap-10 pt-6">
              {section("channels") && results.channels.length > 0 && (
                <section>
                  <h2 className={H2}>Channels</h2>
                  <ul className="-mx-3 grid gap-1 sm:grid-cols-2">
                    {(showAll ? results.channels.slice(0, ALL_PREVIEW.channels) : results.channels).map((ch) => (
                      <li key={ch.id}>
                        <Link href={`/channel/${ch.slug}`} className="block rounded-xl px-3 py-2 transition-colors hover:bg-neutral-900">
                          <ChannelResult channel={ch} q={q} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {more("channels", c.channels, ALL_PREVIEW.channels)}
                </section>
              )}

              {section("concepts") && results.concepts.length > 0 && (
                <section>
                  <h2 className={H2}>Concepts</h2>
                  {showAll ? (
                    <ul className="flex flex-wrap gap-2">
                      {results.concepts.slice(0, ALL_PREVIEW.concepts).map((k) => (
                        <li key={k.id}>
                          <Link
                            href={`/concept/${k.slug}`}
                            className="hover:hover-frame inline-flex items-baseline gap-1.5 rounded-full border border-neutral-800 px-3 py-1 text-sm text-neutral-200 transition-colors hover:text-neutral-100"
                          >
                            {k.term}
                            <span className="text-xs text-neutral-500">{k.block_count}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <ul className="-mx-3 grid gap-1 sm:grid-cols-2">
                      {results.concepts.map((k) => (
                        <li key={k.id}>
                          <Link href={`/concept/${k.slug}`} className="block rounded-xl px-3 py-2 transition-colors hover:bg-neutral-900">
                            <ConceptResult concept={k} q={q} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {section("papers") && results.papers.length > 0 && (
                <section>
                  <h2 className={H2}>Papers</h2>
                  <div className="-mx-3">
                    <SearchBlockList
                      blocks={showAll ? results.papers.slice(0, ALL_PREVIEW.papers) : results.papers}
                      q={q}
                    />
                  </div>
                  {more("papers", c.papers, ALL_PREVIEW.papers)}
                </section>
              )}

              {section("blocks") && results.blocks.length > 0 && (
                <section>
                  <h2 className={H2}>Blocks</h2>
                  <div className="-mx-3">
                    <SearchBlockList
                      blocks={showAll ? results.blocks.slice(0, ALL_PREVIEW.blocks) : results.blocks}
                      q={q}
                    />
                  </div>
                  {more("blocks", c.blocks, ALL_PREVIEW.blocks)}
                </section>
              )}

              {!showAll && c[type] === 0 && c.all > 0 && (
                <p className="text-sm text-neutral-500">
                  No {type} match “{q}”.{" "}
                  <Link href={href(q, "all", sort)} className="text-neutral-300 underline underline-offset-4 hover:text-neutral-100">
                    See all {c.all} results
                  </Link>
                </p>
              )}
            </div>
          </>
        )}

        {!q && (
          <p className="max-w-3xl pt-6 text-sm text-neutral-500">
            Search titles, notes, saved page text, paper abstracts and authors. Press{" "}
            <kbd className="rounded border border-neutral-800 px-1.5 text-xs">/</kbd> anywhere in svemir for quick search.
          </p>
        )}

        {suggestions && suggestions.concepts.length > 0 && (
          <section className="max-w-3xl pt-8">
            <h2 className={H2}>Big themes</h2>
            <ul className="flex flex-wrap gap-2">
              {suggestions.concepts.map((k) => (
                <li key={k.id}>
                  <Link
                    href={href(k.term, "all", sort)}
                    className="hover:hover-frame inline-flex items-baseline gap-1.5 rounded-full border border-neutral-800 px-3 py-1 text-sm text-neutral-300 transition-colors hover:text-neutral-100"
                  >
                    {k.term}
                    <span className="text-xs text-neutral-500">{k.block_count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
