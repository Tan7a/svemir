import { supabase } from "@/lib/supabase-client";
import TopBar from "@/components/TopBar";
import GardenShell from "@/components/GardenShell";
import type { CloudConcept } from "@/components/ConceptCloud";
import { loadGarden } from "@/lib/garden";

export const revalidate = 3600;

// Concept budget for the panel's cloud. 500 was the standalone /concepts
// page's budget; the panel inherits it (the old 220 cap existed only to keep
// the Map's force simulation legible).
const MAX_CONCEPTS = 500;

export default async function GraphPage() {
  if (!supabase) {
    return (
      <>
        <TopBar />
        <main className="p-8 text-sm text-neutral-400">
          Supabase is not configured.
        </main>
      </>
    );
  }

  // Garden data (plants + roots) lives in lib/garden.ts, shared with the
  // homepage's live preview. The concept cloud is only needed here.
  const [{ gardens, roots, error }, { data: conceptRows }] = await Promise.all([
    loadGarden(supabase),
    supabase
      .from("concepts")
      .select("id, slug, term, block_count")
      .gte("block_count", 2) // 2+ blocks: a one-block term is a tag, not a thread
      .order("block_count", { ascending: false })
      .limit(MAX_CONCEPTS),
  ]);

  if (error) {
    return (
      <>
        <TopBar />
        <main className="p-8 text-sm text-red-400">
          Failed to load the garden: {error}
        </main>
      </>
    );
  }

  const concepts: CloudConcept[] = (
    (conceptRows ?? []) as {
      id: string;
      slug: string;
      term: string;
      block_count: number;
    }[]
  ).map((c) => ({ id: c.id, slug: c.slug, term: c.term, count: c.block_count }));

  return (
    <>
      <TopBar />
      {gardens.length === 0 ? (
        <main className="flex h-[calc(100vh-3rem)] items-center justify-center text-sm text-neutral-500">
          No channels with blocks yet - add some from{" "}
          <code className="ml-1 rounded bg-neutral-900 px-1">/admin</code>.
        </main>
      ) : (
        <GardenShell gardens={gardens} roots={roots} concepts={concepts} />
      )}
    </>
  );
}
