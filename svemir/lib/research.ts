import { supabase } from "@/lib/supabase-client";
import { FACET_DIMENSIONS } from "@/lib/constants";

/**
 * Research-page data: the public papers, their theme links and the themes,
 * fetched once server-side and shaped for the overview stats and the papers
 * table. Uses the anon client, so RLS decides what is visible: papers in
 * private channels and their theme links (block_is_public, migration 0012)
 * never reach this code. Only metadata columns are selected; the abstract and
 * full text are never part of this payload.
 */

export type ThemeRef = { slug: string; value: string; dimension: string };

export type ResearchPaper = {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  source: string | null;
  doi: string | null;
  themes: ThemeRef[];
};

export type CountedTheme = ThemeRef & { count: number };

export type ResearchStats = {
  paperCount: number;
  themeCount: number;
  sourceCount: number;
  yearMin: number | null;
  yearMax: number | null;
  /** One entry per year from yearMin to yearMax, zeros included. */
  years: { year: number; count: number }[];
  undated: number;
  byDimension: {
    key: string;
    label: string;
    themeCount: number;
    top: CountedTheme[];
  }[];
  topSources: { name: string; count: number }[];
  topPairs: { a: ThemeRef; b: ThemeRef; count: number }[];
};

/** PostgREST returns at most 1000 rows per request, so page through. */
const PAGE = 1000;

/** Friendly names for the hosts that dominate `source_name`. */
const SOURCE_NAMES: Record<string, string> = {
  "dl.acm.org": "ACM Digital Library",
  "link.springer.com": "Springer",
  "sciencedirect.com": "ScienceDirect",
  "ieeexplore.ieee.org": "IEEE Xplore",
  "frontiersin.org": "Frontiers",
  "mdpi.com": "MDPI",
  "tandfonline.com": "Taylor & Francis",
  "taylorfrancis.com": "Taylor & Francis",
  "journals.sagepub.com": "SAGE",
  "biomedcentral.com": "BioMed Central",
  "psycnet.apa.org": "APA PsycNet",
  "journals.plos.org": "PLOS",
  "sciendo.com": "Sciendo",
};

/** Display name for a raw source_name (hostname or free text). */
export function sourceLabel(raw: string | null): string | null {
  if (!raw) return null;
  const s = raw.replace(/https?:\/\/\S+/g, "").trim();
  if (!s || s === "null") return null;
  return SOURCE_NAMES[s.toLowerCase()] ?? s;
}

/** The DOI from a `https://doi.org/10.x/...` url, or null. */
export function doiFromUrl(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/doi\.org\/(10\.[^?#\s]+)/i);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}

const DIM_ORDER = new Map<string, number>(
  FACET_DIMENSIONS.map((d, i) => [d.key, i])
);

function byDimensionThenValue(a: ThemeRef, b: ThemeRef) {
  const d = (DIM_ORDER.get(a.dimension) ?? 99) - (DIM_ORDER.get(b.dimension) ?? 99);
  return d !== 0 ? d : a.value.localeCompare(b.value);
}

type RawPaper = {
  id: string;
  title: string | null;
  url: string | null;
  source_name: string | null;
  paper_year: number | null;
  paper_authors: string[] | null;
};
type RawFacet = { id: string; dimension: string; value: string; slug: string };
type RawLink = { paper_id: string; facet_id: string };

export async function loadResearchPapers(): Promise<ResearchPaper[] | null> {
  if (!supabase) return null;
  const sb = supabase;

  const [papersRes, facetsRes] = await Promise.all([
    sb
      .from("items")
      .select("id, title, url, source_name, paper_year, paper_authors")
      .eq("kind", "paper")
      .order("created_at", { ascending: false })
      .limit(PAGE),
    sb.from("paper_facets").select("id, dimension, value, slug"),
  ]);
  if (papersRes.error || facetsRes.error) return null;

  const links: RawLink[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await sb
      .from("paper_facet_links")
      .select("paper_id, facet_id")
      .order("paper_id")
      .order("facet_id")
      .range(from, from + PAGE - 1);
    if (error) return null;
    links.push(...((data ?? []) as RawLink[]));
    if (!data || data.length < PAGE) break;
  }

  const facetById = new Map<string, ThemeRef>();
  for (const f of (facetsRes.data ?? []) as RawFacet[]) {
    facetById.set(f.id, { slug: f.slug, value: f.value, dimension: f.dimension });
  }
  const themesByPaper = new Map<string, ThemeRef[]>();
  for (const l of links) {
    const t = facetById.get(l.facet_id);
    if (!t) continue;
    const list = themesByPaper.get(l.paper_id) ?? [];
    list.push(t);
    themesByPaper.set(l.paper_id, list);
  }

  return ((papersRes.data ?? []) as RawPaper[]).map((p) => ({
    id: p.id,
    title: p.title || "Untitled",
    authors: p.paper_authors ?? [],
    year: p.paper_year ?? null,
    source: sourceLabel(p.source_name),
    doi: doiFromUrl(p.url),
    themes: (themesByPaper.get(p.id) ?? []).slice().sort(byDimensionThenValue),
  }));
}

/** Aggregate the overview numbers from the loaded papers. */
export function computeResearchStats(papers: ResearchPaper[]): ResearchStats {
  const yearCounts = new Map<number, number>();
  let undated = 0;
  const sourceCounts = new Map<string, number>();
  const themeCounts = new Map<string, CountedTheme>();
  const pairCounts = new Map<string, { a: ThemeRef; b: ThemeRef; count: number }>();

  for (const p of papers) {
    if (p.year) yearCounts.set(p.year, (yearCounts.get(p.year) ?? 0) + 1);
    else undated++;
    if (p.source) sourceCounts.set(p.source, (sourceCounts.get(p.source) ?? 0) + 1);

    for (const t of p.themes) {
      const c = themeCounts.get(t.slug);
      if (c) c.count++;
      else themeCounts.set(t.slug, { ...t, count: 1 });
    }
    // Every unordered pair of themes on this paper co-occurs once.
    const ts = p.themes.slice().sort((x, y) => x.slug.localeCompare(y.slug));
    for (let i = 0; i < ts.length; i++) {
      for (let j = i + 1; j < ts.length; j++) {
        const key = `${ts[i].slug}|${ts[j].slug}`;
        const c = pairCounts.get(key);
        if (c) c.count++;
        else pairCounts.set(key, { a: ts[i], b: ts[j], count: 1 });
      }
    }
  }

  const yearKeys = [...yearCounts.keys()];
  const yearMin = yearKeys.length ? Math.min(...yearKeys) : null;
  const yearMax = yearKeys.length ? Math.max(...yearKeys) : null;
  const years: { year: number; count: number }[] = [];
  if (yearMin !== null && yearMax !== null) {
    for (let y = yearMin; y <= yearMax; y++) {
      years.push({ year: y, count: yearCounts.get(y) ?? 0 });
    }
  }

  const allThemes = [...themeCounts.values()];
  const byCount = (a: { count: number; value?: string }, b: { count: number; value?: string }) =>
    b.count - a.count || (a.value ?? "").localeCompare(b.value ?? "");

  return {
    paperCount: papers.length,
    themeCount: allThemes.length,
    sourceCount: sourceCounts.size,
    yearMin,
    yearMax,
    years,
    undated,
    byDimension: FACET_DIMENSIONS.map((d) => {
      const inDim = allThemes.filter((t) => t.dimension === d.key).sort(byCount);
      return { key: d.key, label: d.label, themeCount: inDim.length, top: inDim.slice(0, 5) };
    }).filter((g) => g.themeCount > 0),
    topSources: [...sourceCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8),
    topPairs: [...pairCounts.values()]
      .sort(
        (x, y) =>
          y.count - x.count ||
          `${x.a.value}${x.b.value}`.localeCompare(`${y.a.value}${y.b.value}`)
      )
      .slice(0, 10),
  };
}
