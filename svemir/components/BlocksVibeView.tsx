"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { CardItem, ChannelTag } from "@/lib/types";
import BlockCard from "./BlockCard";
import { useProgressiveBlocks } from "@/lib/use-progressive-blocks";
import VibeScale from "./VibeScale";

type VibeBlock = CardItem & { channels?: ChannelTag[] };

/** One slider stop: a top concept and the on-screen blocks that mention it. */
export type VibeBucket = { term: string; slug: string; blockIds: string[] };

/**
 * The "Vibes" order: an interactive scale over the archive's top concepts.
 * The server passes one bucket per concept (see app/page.tsx); the VibeScale
 * pinned under the TopBar scrubs between them and the grid swaps instantly,
 * client-side. The selected vibe lives in the URL as ?vibe=<slug>, so a
 * refresh or a shared link lands on the same stop. Within a vibe, blocks are
 * shown newest first.
 * Blocks outside every top concept simply don't appear here - Vibes is a
 * browsing lens, the other orders remain the full inventory.
 */
export default function BlocksVibeView({
  blocks,
  vibes,
}: {
  blocks: VibeBlock[];
  vibes: VibeBucket[];
}) {
  const byId = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks]
  );

  // Derived from the URL on every render (no copied state to keep in sync).
  // Unknown or missing slug falls back to the first stop.
  const searchParams = useSearchParams();
  const slug = searchParams.get("vibe");
  const found = vibes.findIndex((v) => v.slug === slug);
  const index = found === -1 ? 0 : found;
  const current = vibes[index];

  const shown = useMemo(() => {
    if (!current) return [];
    return current.blockIds
      .flatMap((id) => byId.get(id) ?? [])
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [current, byId]);

  function selectVibe(i: number) {
    const next = vibes[i];
    if (!next || i === index) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("vibe", next.slug);
    // Native replaceState instead of router.replace: Next syncs it into
    // useSearchParams without re-requesting the server page, so dragging
    // across stops stays instant. Replace (not push) so scrubbing doesn't
    // flood the Back button with one entry per stop.
    window.history.replaceState(null, "", `?${params.toString()}`);
  }

  if (blocks.length === 0) {
    return (
      <div className="px-5 py-12 text-sm text-neutral-500">
        No blocks yet - add some from the + button.
      </div>
    );
  }

  if (vibes.length === 0) {
    return (
      <div className="px-5 py-12 text-sm text-neutral-500">
        No vibes yet - concepts appear after blocks have been extracted
        (Manage → Re-extract).
      </div>
    );
  }

  return (
    <div className="px-3 pb-12 sm:px-8">
      <VibeScale
        vibes={vibes.map((v) => v.term)}
        index={index}
        count={shown.length}
        onChange={selectVibe}
      />
      {/* key: a new vibe starts again from its first cards. */}
      <VibeGrid key={current.slug} blocks={shown} />
    </div>
  );
}

function VibeGrid({ blocks }: { blocks: VibeBlock[] }) {
  const { shown, more } = useProgressiveBlocks(blocks);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 md:gap-5 xl:grid-cols-5">
        {shown.map((b) => (
          <BlockCard key={b.id} block={b} />
        ))}
      </div>
      {more}
    </>
  );
}
