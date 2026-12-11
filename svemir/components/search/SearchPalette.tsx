"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type {
  ChannelHit,
  ConceptHit,
  SearchBlock,
  SearchResults,
  SearchSort,
  SearchSuggestions,
} from "@/lib/search";
import { IconClose, IconSearch } from "@/components/ui/icons";
import { BlockResult, ChannelResult, ConceptResult } from "./ResultRows";
import SearchPreview, { type PreviewTarget } from "./SearchPreview";

/**
 * The search panel (a "command palette"), Notion style: press / or Cmd+K
 * anywhere, or the search button in the TopBar.
 *
 *  - Filter chips under the input narrow results by type (All, Blocks, Papers,
 *    Channels, Concepts) and switch the sort (Newest / Best match).
 *  - The left pane lists results, navigable with the arrow keys.
 *  - From md up, the right pane previews whatever row is highlighted (keyboard
 *    or mouse), so you can see what something is before opening it.
 *  - Before you type: recent searches (this browser only), theme chips to try,
 *    and recently updated channels.
 *
 * Mounted once in the root layout; other components open it via openSearch().
 * State changes happen in handlers / fetch callbacks, never in an effect body
 * (react-hooks/set-state-in-effect is an error in this project).
 */

export const OPEN_SEARCH_EVENT = "svemir:open-search";

/** Open the search panel, optionally pre-filled with `q`. */
export function openSearch(q?: string) {
  window.dispatchEvent(new CustomEvent(OPEN_SEARCH_EVENT, { detail: { q } }));
}

const RECENT_KEY = "svemir:recent-searches";
const MAX_RECENT = 8;
const DEBOUNCE_MS = 120;
/** Per-group caps on the "All" tab; a type tab shows everything returned. */
const CAP = { blocks: 6, papers: 5, channels: 4, concepts: 5 };

type TypeFilter = "all" | "blocks" | "papers" | "channels" | "concepts";
const TYPE_CHIPS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "blocks", label: "Blocks" },
  { value: "papers", label: "Papers" },
  { value: "channels", label: "Channels" },
  { value: "concepts", label: "Concepts" },
];
const SORT_CHIPS: { value: SearchSort; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "relevance", label: "Best match" },
];

function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === "string").slice(0, MAX_RECENT)
      : [];
  } catch {
    return [];
  }
}

function writeRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list));
  } catch {
    // Private mode / blocked storage: recent searches just don't persist.
  }
}

/** True when the key event came from somewhere the user is typing. */
function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  const tag = t.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || t.isContentEditable;
}

type ChannelLike = Pick<ChannelHit, "title" | "description" | "block_count" | "covers">;

type Row =
  | { index: number; kind: "block"; href: string; block: SearchBlock }
  | { index: number; kind: "channel"; href: string; channel: ChannelLike }
  | { index: number; kind: "concept"; href: string; concept: ConceptHit }
  | { index: number; kind: "all"; href: string }
  | { index: number; kind: "recent"; term: string };

type Section = { label: string; rows: Row[] };

export default function SearchPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [sort, setSort] = useState<SearchSort>("newest");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [suggestions, setSuggestions] = useState<SearchSuggestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abort = useRef<AbortController | null>(null);
  const suggestionsRequested = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  /** Debounced fetch of /api/search; stale requests are aborted. */
  const runQuery = useCallback((value: string, sortBy: SearchSort) => {
    if (timer.current) clearTimeout(timer.current);
    abort.current?.abort();
    const q = value.trim();
    setActive(0);
    setFailed(false);
    if (!q) {
      setResults(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const ctrl = new AbortController();
      abort.current = ctrl;
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(q)}&sort=${sortBy}`,
          { signal: ctrl.signal }
        );
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as { results?: SearchResults };
        if (ctrl.signal.aborted) return;
        setResults(json.results ?? null);
        setActive(0);
        setLoading(false);
      } catch (e) {
        if ((e as Error).name === "AbortError" || ctrl.signal.aborted) return;
        setFailed(true);
        setLoading(false);
      }
    }, DEBOUNCE_MS);
  }, []);

  const openPanel = useCallback(
    (initial?: string) => {
      setRecent(readRecent());
      setOpen(true);
      if (typeof initial === "string" && initial.trim()) {
        setQuery(initial);
        runQuery(initial, sort);
      }
      if (!suggestionsRequested.current) {
        suggestionsRequested.current = true;
        fetch("/api/search")
          .then((r) => r.json())
          .then((j: { suggestions?: SearchSuggestions }) =>
            setSuggestions(j.suggestions ?? null)
          )
          .catch(() => {
            suggestionsRequested.current = false;
          });
      }
    },
    [runQuery, sort]
  );

  const close = useCallback(() => setOpen(false), []);

  // Global shortcuts (/ and Cmd/Ctrl+K), the open event, and Back/Forward.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) close();
        else openPanel();
        return;
      }
      if (
        !open &&
        e.key === "/" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !isTypingTarget(e.target)
      ) {
        e.preventDefault();
        openPanel();
      }
    };
    const onOpen = (e: Event) => {
      const q = (e as CustomEvent<{ q?: string }>).detail?.q;
      openPanel(q);
    };
    // Browser Back/Forward changes the page underneath: close the panel (and
    // with it the scroll lock) instead of leaving it over the wrong page.
    const onPopState = () => close();
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_SEARCH_EVENT, onOpen);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_SEARCH_EVENT, onOpen);
      window.removeEventListener("popstate", onPopState);
    };
  }, [open, openPanel, close]);

  // Lock page scroll while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  // Keep the keyboard-selected row in view.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-row="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const trimmed = query.trim();
  const shownQ = results?.q ?? trimmed;

  const counts = results
    ? {
        all:
          results.blocks.length +
          results.papers.length +
          results.channels.length +
          results.concepts.length,
        blocks: results.blocks.length,
        papers: results.papers.length,
        channels: results.channels.length,
        concepts: results.concepts.length,
      }
    : null;

  const sections: Section[] = useMemo(() => {
    let i = 0;
    const out: Section[] = [];
    if (trimmed && results) {
      const all = type === "all";
      const take = <T,>(list: T[], cap: number) => (all ? list.slice(0, cap) : list);
      const want = (t: TypeFilter) => all || type === t;
      const blocks = want("blocks") ? take(results.blocks, CAP.blocks) : [];
      const papers = want("papers") ? take(results.papers, CAP.papers) : [];
      const channels = want("channels") ? take(results.channels, CAP.channels) : [];
      const concepts = want("concepts") ? take(results.concepts, CAP.concepts) : [];
      if (blocks.length)
        out.push({
          label: "Blocks",
          rows: blocks.map((b) => ({ index: i++, kind: "block", href: `/block/${b.id}`, block: b })),
        });
      if (papers.length)
        out.push({
          label: "Papers",
          rows: papers.map((b) => ({ index: i++, kind: "block", href: `/block/${b.id}`, block: b })),
        });
      if (channels.length)
        out.push({
          label: "Channels",
          rows: channels.map((c) => ({
            index: i++,
            kind: "channel",
            href: `/channel/${c.slug}`,
            channel: c,
          })),
        });
      if (concepts.length)
        out.push({
          label: "Concepts",
          rows: concepts.map((c) => ({
            index: i++,
            kind: "concept",
            href: `/concept/${c.slug}`,
            concept: c,
          })),
        });
      if (out.length) {
        const p = new URLSearchParams({ q: results.q });
        if (type !== "all") p.set("type", type);
        if (sort !== "newest") p.set("sort", sort);
        out.push({
          label: "",
          rows: [{ index: i++, kind: "all", href: `/search?${p.toString()}` }],
        });
      }
      return out;
    }
    if (!trimmed) {
      if (recent.length)
        out.push({
          label: "Recent",
          rows: recent.map((term) => ({ index: i++, kind: "recent", term })),
        });
      if (suggestions?.channels.length)
        out.push({
          label: "Recently updated channels",
          rows: suggestions.channels.map((c) => ({
            index: i++,
            kind: "channel",
            href: `/channel/${c.slug}`,
            channel: { title: c.title, description: null, block_count: c.block_count },
          })),
        });
    }
    return out;
  }, [trimmed, results, recent, suggestions, type, sort]);

  const rows = useMemo(() => sections.flatMap((s) => s.rows), [sections]);
  const activeRow = rows[active] ?? null;

  const preview: PreviewTarget = !activeRow
    ? null
    : activeRow.kind === "block"
      ? { kind: "block", block: activeRow.block }
      : activeRow.kind === "channel"
        ? { kind: "channel", channel: activeRow.channel }
        : activeRow.kind === "concept"
          ? { kind: "concept", concept: activeRow.concept }
          : activeRow.kind === "recent"
            ? { kind: "recent", term: activeRow.term }
            : { kind: "all", total: counts?.all ?? 0, q: shownQ };

  const noResults = !!trimmed && !!results && !loading && (counts?.all ?? 0) === 0;
  const typeEmpty =
    !!trimmed && !!results && !loading && !noResults && type !== "all" && counts?.[type] === 0;

  const remember = useCallback((q: string) => {
    const t = q.trim();
    if (!t) return;
    const next = [t, ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(
      0,
      MAX_RECENT
    );
    writeRecent(next);
    setRecent(next);
  }, []);

  const setAndRun = useCallback(
    (value: string) => {
      setQuery(value);
      runQuery(value, sort);
      inputRef.current?.focus();
    },
    [runQuery, sort]
  );

  const go = useCallback(
    (row: Row) => {
      if (row.kind === "recent") {
        setAndRun(row.term);
        return;
      }
      remember(query);
      setOpen(false);
      router.push(row.href);
    },
    [query, remember, router, setAndRun]
  );

  const goAll = useCallback(() => {
    if (!trimmed) return;
    remember(trimmed);
    setOpen(false);
    const p = new URLSearchParams({ q: trimmed });
    if (type !== "all") p.set("type", type);
    if (sort !== "newest") p.set("sort", sort);
    router.push(`/search?${p.toString()}`);
  }, [trimmed, remember, router, type, sort]);

  const chooseType = (t: TypeFilter) => {
    setType(t);
    setActive(0);
    inputRef.current?.focus();
  };

  const chooseSort = (s: SearchSort) => {
    setSort(s);
    runQuery(query, s);
    inputRef.current?.focus();
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(rows.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (e.metaKey || e.ctrlKey) goAll();
      else if (activeRow) go(activeRow);
      else goAll();
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
    // Tab is left alone on purpose: it moves focus to the chips, sort and
    // preview buttons like everywhere else (no keyboard trap).
  };

  if (!open) return null;

  const clearRecent = () => {
    writeRecent([]);
    setRecent([]);
    setActive(0);
  };

  const chipCls = (on: boolean) =>
    `hover:hover-frame shrink-0 rounded-full px-3 py-1 text-sm transition-colors ${
      on ? "bg-neutral-800 text-neutral-100" : "text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100"
    }`;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/55" onClick={close} aria-hidden />
      {/* Opaque full-screen sheet on phones (translucent glass over a busy
          grid is unreadable there); the shared liquid-glass look (same values
          as .glass-panel, matte, no glow) once it floats as a panel from sm. */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search svemir"
        className="absolute inset-0 flex flex-col overflow-hidden border-neutral-800 bg-background sm:bg-[var(--glass-bg)] sm:backdrop-blur-[28px] sm:backdrop-saturate-[1.8] sm:[box-shadow:inset_0_1px_0_0_var(--glass-rim),0_25px_50px_-12px_var(--shadow-color)] sm:inset-x-0 sm:bottom-auto sm:top-[7vh] sm:mx-auto sm:h-[min(82vh,48rem)] sm:w-[min(64rem,calc(100vw-3rem))] sm:rounded-2xl sm:border"
        style={{ animation: "dialog-in 0.16s ease-out" }}
      >
        {/* Input row */}
        <div className="flex items-center gap-3 px-4 pb-2 pt-4 sm:px-6 sm:pt-5">
          <IconSearch size={20} className="shrink-0 text-neutral-500" />
          <input
            ref={inputRef}
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              runQuery(e.target.value, sort);
            }}
            onKeyDown={onInputKey}
            placeholder="What are you curious about today?"
            aria-label="Search svemir"
            aria-controls="search-panel-list"
            aria-activedescendant={activeRow ? `search-row-${active}` : undefined}
            className="min-w-0 flex-1 bg-transparent text-xl text-neutral-100 placeholder:text-neutral-500 focus:outline-none sm:text-2xl"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button
              type="button"
              onClick={() => setAndRun("")}
              aria-label="Clear search"
              className="hover:hover-frame rounded-full p-1 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-200"
            >
              <IconClose size={14} />
            </button>
          )}
          <button
            type="button"
            onClick={close}
            className="hover:hover-frame rounded-md px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100 sm:border sm:border-neutral-800"
          >
            <span className="sm:hidden">Cancel</span>
            <span className="hidden sm:inline">esc</span>
          </button>
        </div>

        {/* Filter chips: type (with counts once results are in) + sort. */}
        <div className="flex items-center gap-1 overflow-x-auto px-3 pb-3 [scrollbar-width:none] sm:px-5">
          {TYPE_CHIPS.map((c) => (
            <button key={c.value} type="button" onClick={() => chooseType(c.value)} className={chipCls(type === c.value)}>
              {c.label}
              {counts && trimmed && (
                <span className="ml-1.5 text-xs text-neutral-500">{counts[c.value]}</span>
              )}
            </button>
          ))}
          <span className="mx-2 h-4 w-px shrink-0 bg-neutral-800" aria-hidden />
          {SORT_CHIPS.map((s) => (
            <button key={s.value} type="button" onClick={() => chooseSort(s.value)} className={chipCls(sort === s.value)}>
              {s.label}
            </button>
          ))}
        </div>

        {/* Thin flat progress line while a request is in flight. */}
        <div className="relative h-px shrink-0 overflow-hidden bg-neutral-800">
          {loading && <div className="search-progress absolute inset-y-0 w-1/3 bg-neutral-400" />}
        </div>

        {/* Body: results list + preview pane (md and up). */}
        <div className="flex min-h-0 flex-1">
          <div
            ref={listRef}
            id="search-panel-list"
            role="listbox"
            className="min-w-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 md:max-w-[54%] md:flex-none md:basis-[54%] md:border-r md:border-neutral-800 sm:px-3"
          >
            {!trimmed && suggestions && suggestions.concepts.length > 0 && (
              <div className="px-3 pb-3 pt-2">
                <p className="mb-2 text-[10px] uppercase tracking-wide text-neutral-500">Try</p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.concepts.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setAndRun(c.term)}
                      className="hover:hover-frame rounded-full border border-neutral-800 px-3 py-1 text-sm text-neutral-300 transition-colors hover:text-neutral-100"
                    >
                      {c.term}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!trimmed && !recent.length && !suggestions && (
              <p className="px-3 py-6 text-sm text-neutral-500">
                Search everything in svemir: titles, notes, saved page text, paper abstracts and authors.
              </p>
            )}

            {sections.map((s, si) => (
              <div key={`${s.label}-${si}`} className="pb-1.5">
                {s.label && (
                  <div className="flex items-center justify-between px-3 pb-1 pt-2.5">
                    <p className="text-[10px] uppercase tracking-wide text-neutral-500">{s.label}</p>
                    {s.label === "Recent" && (
                      <button
                        type="button"
                        onClick={clearRecent}
                        className="text-[11px] text-neutral-500 hover:text-neutral-200"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
                {s.rows.map((row) => {
                  const isActive = row.index === active;
                  return (
                    <button
                      key={row.index}
                      id={`search-row-${row.index}`}
                      data-row={row.index}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onMouseMove={() => {
                        if (!isActive) setActive(row.index);
                      }}
                      onClick={() => go(row)}
                      className={`flex w-full items-center rounded-xl px-3 py-2.5 text-left transition-colors ${
                        isActive ? "bg-neutral-800/80" : ""
                      }`}
                    >
                      {row.kind === "block" && <BlockResult block={row.block} q={shownQ} />}
                      {row.kind === "channel" && <ChannelResult channel={row.channel} q={shownQ} />}
                      {row.kind === "concept" && <ConceptResult concept={row.concept} q={shownQ} />}
                      {row.kind === "recent" && (
                        <span className="flex items-center gap-3 text-sm text-neutral-300">
                          <span className="flex h-6 w-6 items-center justify-center text-neutral-500" aria-hidden>
                            ↺
                          </span>
                          {row.term}
                        </span>
                      )}
                      {row.kind === "all" && (
                        <span className="flex w-full items-center justify-between text-sm text-neutral-300">
                          <span>
                            See all {type === "all" ? counts?.all : counts?.[type]} result
                            {(type === "all" ? counts?.all : counts?.[type]) === 1 ? "" : "s"} for{" "}
                            <span className="text-neutral-100">“{shownQ}”</span>
                          </span>
                          <span className="hidden text-xs text-neutral-500 sm:inline">⌘ ↵</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}

            {noResults && (
              <div className="px-3 py-6">
                <p className="text-sm text-neutral-300">
                  Nothing matches <span className="text-neutral-100">“{trimmed}”</span>.
                </p>
                <p className="mt-1 text-sm text-neutral-500">
                  Try fewer words, a different spelling, or one of these:
                </p>
                {suggestions && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {suggestions.concepts.slice(0, 6).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setAndRun(c.term)}
                        className="hover:hover-frame rounded-full border border-neutral-800 px-3 py-1 text-sm text-neutral-300 hover:text-neutral-100"
                      >
                        {c.term}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {typeEmpty && (
              <p className="px-3 py-6 text-sm text-neutral-500">
                No {type} match “{trimmed}”.{" "}
                <button
                  type="button"
                  onClick={() => chooseType("all")}
                  className="text-neutral-300 underline underline-offset-4 hover:text-neutral-100"
                >
                  Show all {counts?.all} results
                </button>
              </p>
            )}

            {failed && (
              <p className="px-3 py-6 text-sm text-neutral-500">
                Search is unavailable right now. Try again in a moment.
              </p>
            )}
          </div>

          <div className="hidden min-w-0 flex-1 overflow-y-auto md:block">
            <SearchPreview
              target={preview}
              q={shownQ}
              onOpen={() => {
                if (activeRow) go(activeRow);
              }}
            />
          </div>
        </div>

        {/* Keyboard hints (desktop) */}
        <div className="hidden shrink-0 items-center gap-5 border-t border-neutral-800 px-6 py-2.5 text-xs text-neutral-500 sm:flex">
          <span>↑ ↓ move</span>
          <span>↵ open</span>
          <span>⌘ ↵ all results</span>
          <span className="ml-auto">/ or ⌘K anywhere</span>
        </div>
      </div>
    </div>
  );
}
