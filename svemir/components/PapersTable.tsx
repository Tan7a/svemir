"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ResearchPaper, ThemeRef } from "@/lib/research";
import { FACET_DIMENSIONS, FACET_DIMENSION_BY_KEY } from "@/lib/constants";
import { MenuPanel, MenuItem, MenuCheck, MenuLabel } from "./ui/Menu";
import TextInput from "./ui/TextInput";
import Chevron from "./ui/Chevron";

/**
 * The Research page's "Table" view (/facets?order=table): every public paper
 * with its metadata and themes. Sorting and filtering happen in the browser
 * over the server-loaded rows; the visible list is derived with useMemo during
 * render (never copied into state from an effect).
 *
 * Clicking a row opens the paper at /block/[id], which the @modal/(.)block
 * intercepting route shows as the side panel over this table.
 */

type SortKey = "title" | "authors" | "year" | "source" | "doi" | "themes";
type Dir = "asc" | "desc";

const COLUMNS: { key: SortKey; label: string; className: string }[] = [
  { key: "title", label: "Title", className: "w-[30%] min-w-[16rem]" },
  { key: "authors", label: "Authors", className: "min-w-[9rem]" },
  { key: "year", label: "Year", className: "w-16" },
  { key: "source", label: "Venue", className: "min-w-[8rem]" },
  { key: "doi", label: "DOI", className: "min-w-[9rem]" },
  { key: "themes", label: "Themes", className: "min-w-[16rem]" },
];

/** Years and theme counts read best biggest-first; text reads A to Z. */
const DEFAULT_DIR: Record<SortKey, Dir> = {
  title: "asc",
  authors: "asc",
  year: "desc",
  source: "asc",
  doi: "asc",
  themes: "desc",
};

function authorsShort(a: string[]): string {
  if (a.length === 0) return "";
  if (a.length <= 2) return a.join(", ");
  return `${a[0]}, ${a[1]} et al.`;
}

/** Sort value per column; null always sorts last whichever way. */
function sortValue(p: ResearchPaper, key: SortKey): string | number | null {
  switch (key) {
    case "title":
      return p.title.toLowerCase();
    case "authors":
      return p.authors[0]?.toLowerCase() ?? null;
    case "year":
      return p.year;
    case "source":
      return p.source?.toLowerCase() ?? null;
    case "doi":
      return p.doi?.toLowerCase() ?? null;
    case "themes":
      return p.themes.length;
  }
}

export default function PapersTable({ papers }: { papers: ResearchPaper[] }) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>("year");
  const [dir, setDir] = useState<Dir>("desc");
  const [query, setQuery] = useState("");
  const [themeFilter, setThemeFilter] = useState<string[]>([]);
  const [yearFrom, setYearFrom] = useState<number | null>(null);
  const [yearTo, setYearTo] = useState<number | null>(null);

  // Every theme that occurs, grouped by dimension, for the picker + chips.
  const themeIndex = useMemo(() => {
    const bySlug = new Map<string, ThemeRef & { count: number }>();
    for (const p of papers) {
      for (const t of p.themes) {
        const c = bySlug.get(t.slug);
        if (c) c.count++;
        else bySlug.set(t.slug, { ...t, count: 1 });
      }
    }
    return bySlug;
  }, [papers]);

  const years = useMemo(() => {
    const ys = [...new Set(papers.map((p) => p.year).filter((y): y is number => !!y))];
    return ys.sort((a, b) => a - b);
  }, [papers]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = papers.filter((p) => {
      if (themeFilter.length > 0) {
        const slugs = new Set(p.themes.map((t) => t.slug));
        if (!themeFilter.every((s) => slugs.has(s))) return false;
      }
      if (yearFrom !== null && (p.year === null || p.year < yearFrom)) return false;
      if (yearTo !== null && (p.year === null || p.year > yearTo)) return false;
      if (q) {
        const hay = [p.title, p.authors.join(" "), p.source ?? "", p.doi ?? ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const sign = dir === "asc" ? 1 : -1;
    return filtered.sort((a, b) => {
      const va = sortValue(a, sortKey);
      const vb = sortValue(b, sortKey);
      if (va === null && vb === null) return a.title.localeCompare(b.title);
      if (va === null) return 1;
      if (vb === null) return -1;
      const c =
        typeof va === "number" && typeof vb === "number"
          ? va - vb
          : String(va).localeCompare(String(vb));
      return c !== 0 ? c * sign : a.title.localeCompare(b.title);
    });
  }, [papers, query, themeFilter, yearFrom, yearTo, sortKey, dir]);

  function sortBy(key: SortKey) {
    if (key === sortKey) setDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setDir(DEFAULT_DIR[key]);
    }
  }

  function toggleTheme(slug: string) {
    setThemeFilter((f) => (f.includes(slug) ? f.filter((s) => s !== slug) : [...f, slug]));
  }

  const filtersActive =
    query.trim() !== "" || themeFilter.length > 0 || yearFrom !== null || yearTo !== null;

  function clearFilters() {
    setQuery("");
    setThemeFilter([]);
    setYearFrom(null);
    setYearTo(null);
  }

  function openPaper(e: React.MouseEvent, id: string) {
    // Links and buttons inside the row (title, DOI, theme pills) do their own thing.
    if ((e.target as HTMLElement).closest("a, button")) return;
    router.push(`/block/${id}`, { scroll: false });
  }

  const selectClass =
    "rounded-xl border border-neutral-700 bg-neutral-950 px-2 py-1.5 text-xs text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-500";

  return (
    <div className="flex flex-col gap-4">
      {/* Filters, in one row above the table (wraps on narrow screens). */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="w-full sm:w-64">
          <TextInput
            size="small"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, author, venue, DOI"
            aria-label="Filter papers by text"
            className="py-1.5"
          />
        </div>
        <ThemePicker
          themeIndex={themeIndex}
          selected={themeFilter}
          onToggle={toggleTheme}
        />
        <div className="flex items-center gap-1.5 text-xs text-neutral-500">
          <label htmlFor="year-from">Year</label>
          <select
            id="year-from"
            value={yearFrom ?? ""}
            onChange={(e) => setYearFrom(e.target.value ? Number(e.target.value) : null)}
            className={selectClass}
          >
            <option value="">Any</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <label htmlFor="year-to">to</label>
          <select
            id="year-to"
            value={yearTo ?? ""}
            onChange={(e) => setYearTo(e.target.value ? Number(e.target.value) : null)}
            className={selectClass}
          >
            <option value="">Any</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs text-neutral-500" aria-live="polite">
          {rows.length === papers.length
            ? `${papers.length} papers`
            : `${rows.length} of ${papers.length} papers`}
        </span>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs text-neutral-400 underline decoration-neutral-700 underline-offset-2 hover:text-neutral-100"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Active theme chips (click to remove). */}
      {themeFilter.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {themeFilter.map((slug) => {
            const t = themeIndex.get(slug);
            return (
              <button
                key={slug}
                type="button"
                onClick={() => toggleTheme(slug)}
                aria-label={`Remove theme filter ${t?.value ?? slug}`}
                className="hover:hover-frame flex items-center gap-1.5 rounded-full border border-neutral-500 bg-neutral-900 px-2.5 py-1 text-xs text-neutral-100"
              >
                {t?.value ?? slug}
                <span aria-hidden className="text-neutral-500">
                  ×
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* The table scrolls sideways inside its own box on narrow screens, so
          the page itself never scrolls horizontally. */}
      <div className="overflow-x-auto rounded-xl border border-neutral-800">
        <table className="w-full min-w-[60rem] border-collapse text-left text-sm">
          <thead className="border-b border-neutral-800 text-xs text-neutral-500">
            <tr>
              {COLUMNS.map((c) => {
                const active = sortKey === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"}
                    className={`px-3 py-2.5 font-medium ${c.className}`}
                  >
                    <button
                      type="button"
                      onClick={() => sortBy(c.key)}
                      className={`flex items-center gap-1 hover:text-neutral-100 ${
                        active ? "text-neutral-100" : ""
                      }`}
                    >
                      {c.label}
                      <span
                        aria-hidden
                        className={active ? "text-neutral-300" : "text-transparent"}
                      >
                        {active && dir === "asc" ? "↑" : "↓"}
                      </span>
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr
                key={p.id}
                onClick={(e) => openPaper(e, p.id)}
                className="cursor-pointer border-b border-neutral-900 align-top transition-colors last:border-b-0 hover:hover-frame hover:-outline-offset-2 hover:bg-neutral-900"
              >
                <td className="px-3 py-3">
                  <Link
                    href={`/block/${p.id}`}
                    scroll={false}
                    className="text-neutral-100 hover:underline"
                  >
                    {p.title}
                  </Link>
                </td>
                <td className="px-3 py-3 text-neutral-400">
                  {p.authors.length > 0 ? (
                    <span title={p.authors.join(", ")}>{authorsShort(p.authors)}</span>
                  ) : (
                    <span className="text-neutral-600">Unknown</span>
                  )}
                </td>
                <td className="px-3 py-3 tabular-nums text-neutral-300">
                  {p.year ?? <span className="text-neutral-600">n/a</span>}
                </td>
                <td className="px-3 py-3 text-neutral-400">
                  {p.source ?? <span className="text-neutral-600">n/a</span>}
                </td>
                <td className="px-3 py-3">
                  {p.doi ? (
                    <a
                      href={`https://doi.org/${p.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="break-all text-xs text-neutral-400 underline decoration-neutral-700 underline-offset-2 hover:text-neutral-100"
                    >
                      {p.doi}
                    </a>
                  ) : (
                    <span className="text-xs text-neutral-600">none</span>
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    {p.themes.map((t) => {
                      const on = themeFilter.includes(t.slug);
                      return (
                        <button
                          key={t.slug}
                          type="button"
                          onClick={() => toggleTheme(t.slug)}
                          title={`${FACET_DIMENSION_BY_KEY[t.dimension]?.label ?? t.dimension}: ${
                            on ? "remove from" : "add to"
                          } filter`}
                          className={`hover:hover-frame rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                            on
                              ? "border-neutral-400 bg-neutral-800 text-neutral-100"
                              : "border-neutral-700 text-neutral-400 hover:border-neutral-500 hover:text-neutral-100"
                          }`}
                        >
                          {t.value}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={COLUMNS.length} className="px-3 py-10 text-center text-sm text-neutral-500">
                  No papers match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** "Themes" dropdown: every theme grouped by dimension, multi-select. */
function ThemePicker({
  themeIndex,
  selected,
  onToggle,
}: {
  themeIndex: Map<string, ThemeRef & { count: number }>;
  selected: string[];
  onToggle: (slug: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [find, setFind] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const f = find.trim().toLowerCase();
  const groups = FACET_DIMENSIONS.map((d) => ({
    ...d,
    themes: [...themeIndex.values()]
      .filter((t) => t.dimension === d.key && (!f || t.value.toLowerCase().includes(f)))
      .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)),
  })).filter((g) => g.themes.length > 0);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="hover:hover-frame flex items-center gap-1.5 rounded-xl border border-neutral-700 px-3 py-1.5 text-xs text-neutral-200 hover:bg-neutral-900"
      >
        Themes
        {selected.length > 0 && (
          <span className="text-neutral-500">{selected.length}</span>
        )}
        <Chevron open={open} className="text-neutral-500" />
      </button>
      {open && (
        <MenuPanel className="absolute left-0 z-40 mt-1 w-72">
          <div className="p-1.5">
            <TextInput
              size="small"
              type="search"
              value={find}
              onChange={(e) => setFind(e.target.value)}
              placeholder="Find a theme"
              aria-label="Find a theme"
              autoFocus
            />
          </div>
          <div className="max-h-80 overflow-y-auto">
            {groups.length === 0 && (
              <p className="px-3 py-2 text-xs text-neutral-500">No themes match.</p>
            )}
            {groups.map((g) => (
              <div key={g.key} className="pt-2">
                <MenuLabel>{g.label}</MenuLabel>
                {g.themes.map((t) => {
                  const on = selected.includes(t.slug);
                  return (
                    <MenuItem
                      key={t.slug}
                      selected={on}
                      onClick={() => onToggle(t.slug)}
                      label={
                        <>
                          {t.value}
                          <span className="ml-1.5 text-neutral-500">{t.count}</span>
                        </>
                      }
                      trailing={on ? <MenuCheck /> : undefined}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </MenuPanel>
      )}
    </div>
  );
}
