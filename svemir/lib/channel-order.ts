import type { CardItem } from "@/lib/types";

/**
 * Ordering of the blocks inside a channel.
 *
 * Default is "newest added": by the connection's connected_at (when the block
 * joined this channel), newest first, falling back to the block's own
 * created_at. connections.position can't be used: every connection made since
 * the 0001 import is saved with position 0, so sorting on it alone surfaced
 * Postgres's arbitrary (usually oldest-first) row order.
 */

export type ChannelBlockOrder = "newest" | "oldest" | "alphabetical" | "type";

export const CHANNEL_BLOCK_ORDERS: { value: ChannelBlockOrder; label: string }[] = [
  { value: "newest", label: "Newest added" },
  { value: "oldest", label: "Oldest added" },
  { value: "alphabetical", label: "Alphabetical" },
  { value: "type", label: "By type" },
];

export function parseChannelBlockOrder(v: string | null | undefined): ChannelBlockOrder {
  return CHANNEL_BLOCK_ORDERS.some((o) => o.value === v) ? (v as ChannelBlockOrder) : "newest";
}

export type ChannelBlock = CardItem & { connected_at?: string | null };

function addedAt(b: ChannelBlock): number {
  const t = new Date(b.connected_at ?? b.created_at).getTime();
  return Number.isNaN(t) ? 0 : t;
}

/** Newest-added first; ties broken by the block's created_at, newest first. */
export function compareNewestAdded(a: ChannelBlock, b: ChannelBlock): number {
  return (
    addedAt(b) - addedAt(a) ||
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

const KIND_RANK: Record<string, number> = { link: 0, image: 1, text: 2, paper: 3 };

/** Returns a new sorted array (never mutates the input). */
export function sortChannelBlocks<T extends ChannelBlock>(blocks: T[], order: ChannelBlockOrder): T[] {
  const out = [...blocks].sort(compareNewestAdded);
  switch (order) {
    case "oldest":
      return out.reverse();
    case "alphabetical":
      return out.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    case "type":
      // Stable sort: newest-added order holds within each kind.
      return out.sort((a, b) => (KIND_RANK[a.kind] ?? 9) - (KIND_RANK[b.kind] ?? 9));
    default:
      return out;
  }
}
