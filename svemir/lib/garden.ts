import type { SupabaseClient } from "@supabase/supabase-js";
import type { GardenChannel, GardenRoot, RootTerm } from "@/components/IdeaGarden";
import { channelColor } from "@/lib/constants";

/**
 * Data for the Garden scene (components/IdeaGarden.tsx): one plant per channel
 * with its blocks as leaves (oldest to newest), plus the roots between channels
 * that share concepts. Shared by the Garden page (/graph) and the homepage's
 * live garden preview so both always show the same garden.
 */

// Root density cap: how many roots may touch one channel before weaker pairs
// are dropped. Each channel always keeps its strongest pair regardless, so no
// planted channel with any overlap reads as isolated.
const MAX_ROOTS_PER_CHANNEL = 4;

type PairRow = {
  channel_a: string;
  channel_b: string;
  weight: number;
  shared_count: number;
  top_terms: string[] | null;
  top_slugs: string[] | null;
};

export async function loadGarden(
  client: SupabaseClient
): Promise<{ gardens: GardenChannel[]; roots: GardenRoot[]; error: string | null }> {
  const [{ data: channelData, error }, pairsRes] = await Promise.all([
    // Each channel + its blocks (oldest→newest decided below).
    client
      .from("channels")
      .select("id, slug, title, connections(items(id, title, created_at))"),
    // Roots: channel pairs that share concepts (migration 0013). SECURITY
    // INVOKER, so anon RLS keeps private channels out. Errors (including
    // "the migration hasn't been run yet") degrade to zero roots below,
    // matching the rpc house pattern in lib/channels.ts.
    client.rpc("channel_concept_pairs", { min_shared: 1, per_pair_terms: 5 }),
  ]);
  if (error) return { gardens: [], roots: [], error: error.message };

  // One plant per channel; leaves = blocks oldest→newest.
  type GardenRow = {
    id: string;
    slug: string;
    title: string;
    connections: { items: unknown }[] | null;
  };
  type LeafRow = { id: string; title: string; created_at: string };
  const gardens: GardenChannel[] = ((channelData ?? []) as unknown as GardenRow[])
    .map((row) => {
      const leaves = (row.connections ?? [])
        .map((c) => {
          const it = c.items;
          return (Array.isArray(it) ? it[0] : it) as LeafRow | undefined;
        })
        .filter((it): it is LeafRow => !!it)
        .sort(
          (a, b) =>
            new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
        .map((it) => ({ id: it.id, title: it.title, createdAt: it.created_at }));
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        color: channelColor(row.id),
        leaves,
      };
    })
    .filter((g) => g.leaves.length > 0);

  // Shape the RPC rows into GardenRoots: keep pairs whose BOTH endpoints are
  // planted, normalize weight against the strongest pair, then thin greedily
  // (strongest first) so no tree drowns under too many roots.
  const gardenIds = new Set(gardens.map((g) => g.id));
  const pairRows =
    pairsRes.error || !pairsRes.data ? [] : (pairsRes.data as PairRow[]);
  const candidates = pairRows
    .filter((r) => gardenIds.has(r.channel_a) && gardenIds.has(r.channel_b))
    .sort((x, y) => y.weight - x.weight);
  const maxWeight = candidates[0]?.weight || 1;
  const degree = new Map<string, number>();
  const roots: GardenRoot[] = [];
  for (const r of candidates) {
    const da = degree.get(r.channel_a) ?? 0;
    const db = degree.get(r.channel_b) ?? 0;
    // A channel's first appearance in this desc order IS its strongest pair,
    // so it is always kept even when the other endpoint is already full.
    const firstForEither = da === 0 || db === 0;
    if (
      !firstForEither &&
      (da >= MAX_ROOTS_PER_CHANNEL || db >= MAX_ROOTS_PER_CHANNEL)
    )
      continue;
    const slugs = r.top_slugs ?? [];
    const terms: RootTerm[] = (r.top_terms ?? [])
      .map((term, i) => ({ term, slug: slugs[i] ?? "" }))
      .filter((t) => t.slug);
    roots.push({
      a: r.channel_a,
      b: r.channel_b,
      weight: r.weight / maxWeight,
      sharedCount: r.shared_count,
      terms,
    });
    degree.set(r.channel_a, da + 1);
    degree.set(r.channel_b, db + 1);
  }

  return { gardens, roots, error: null };
}
