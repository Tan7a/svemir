import type { BlockWithChannelTags, CardItem, ChannelTag } from "@/lib/types";

/** A raw items row with the embedded `connections(channels(slug, title))` join. */
export type BlockRow = CardItem & { connections: { channels: unknown }[] | null };

/** Flatten a row's embedded connections into a unique list of channel tags. */
export function channelsFromRow(row: BlockRow): ChannelTag[] {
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

/**
 * Collapse duplicate item rows that point at the same content (there's no
 * unique constraint on items.url). Keyed by url, then image_url, then id; keeps
 * the first occurrence in the current sort order and merges the channel tags
 * of every duplicate onto it. Extra fields on the row (e.g. a search snippet)
 * ride along on the survivor.
 */
export function dedupeBlocks<R extends BlockRow>(
  rows: R[]
): (Omit<R, "connections"> & BlockWithChannelTags)[] {
  type Out = Omit<R, "connections"> & BlockWithChannelTags;
  const byKey = new Map<string, Out>();
  const order: string[] = [];
  for (const row of rows) {
    const { connections: _connections, ...item } = row;
    void _connections;
    const key = item.url || item.image_url || item.id;
    const existing = byKey.get(key);
    const chans = channelsFromRow(row);
    if (existing) {
      for (const ch of chans) {
        if (!existing.channels.some((e) => e.slug === ch.slug)) {
          existing.channels.push(ch);
        }
      }
    } else {
      byKey.set(key, { ...item, channels: chans } as unknown as Out);
      order.push(key);
    }
  }
  return order.map((k) => byKey.get(k)!);
}
