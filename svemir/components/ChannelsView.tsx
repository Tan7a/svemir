"use client";

import { useState } from "react";
import type { CardItem, ChannelWithBlocks } from "@/lib/types";
import BlockImage from "./BlockImage";
import ChannelCard from "./ChannelCard";
import HoverLink from "./HoverLink";
import { IconGrid, IconList, IconSearch, IconClose } from "./ui/icons";
import { setLocalPref, useLocalPref } from "@/lib/use-local-pref";
import { shortDate } from "@/lib/format";
import { openSearch } from "./search/SearchPalette";

export type IndexChannel = ChannelWithBlocks & {
  last_connected_at: string | null;
  child_count: number;
  parent_title: string | null;
};

type Density = "cards" | "list";
const DENSITY_KEY = "svemir:channels-density";
const DENSITIES = ["cards", "list"] as const;

/**
 * The Channels index. A filter box narrows the list instantly (every channel
 * is already loaded, so no request), and a density toggle switches between
 * the big preview cards and a compact list for scanning many channels at once
 * (remembered per browser).
 *
 * Nested channels live inside their parent: they only appear at the top level
 * when a filter matches them (labelled "in Parent") or when their parent isn't
 * visible to this viewer (e.g. a private parent).
 */
export default function ChannelsView({ channels }: { channels: IndexChannel[] }) {
  const [query, setQuery] = useState("");
  const density = useLocalPref<Density>(DENSITY_KEY, DENSITIES, "cards");

  if (channels.length === 0) {
    return (
      <div className="px-5 py-12 text-sm text-neutral-500">
        No channels yet. Channels come from the folder names in your imported
        Chrome bookmarks, or you can create one from /admin.
      </div>
    );
  }

  const ids = new Set(channels.map((c) => c.id));
  const q = query.trim().toLowerCase();
  const shown = q
    ? channels.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          (c.description ?? "").toLowerCase().includes(q)
      )
    : channels.filter((c) => !c.parent_id || !ids.has(c.parent_id));

  return (
    <div className="px-5 pb-16">
      {/* Toolbar */}
      <div className="sticky top-12 z-20 -mx-5 mb-6 flex items-center gap-3 bg-background px-5 py-2.5">
        <label className="flex min-w-0 max-w-sm flex-1 items-center gap-2 rounded-full border border-neutral-800 px-3 py-1.5 text-sm focus-within:border-neutral-600">
          <IconSearch size={15} className="shrink-0 text-neutral-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
            placeholder="Filter channels"
            aria-label="Filter channels"
            className="min-w-0 flex-1 bg-transparent text-neutral-100 placeholder:text-neutral-500 focus:outline-none"
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="text-neutral-500 hover:text-neutral-200"
            >
              <IconClose size={12} />
            </button>
          )}
        </label>
        <span className="hidden text-xs text-neutral-500 sm:inline">
          {shown.length} channel{shown.length === 1 ? "" : "s"}
        </span>
        <div className="ml-auto flex items-center gap-0.5 rounded-lg border border-neutral-800 p-0.5">
          {(
            [
              ["cards", "Show as cards", <IconGrid key="g" size={16} />],
              ["list", "Show as compact list", <IconList key="l" size={16} />],
            ] as const
          ).map(([v, label, icon]) => (
            <button
              key={v}
              type="button"
              onClick={() => setLocalPref(DENSITY_KEY, v)}
              aria-pressed={density === v}
              aria-label={label}
              title={label}
              className={`rounded-md p-1.5 transition-colors ${
                density === v
                  ? "bg-neutral-800 text-neutral-100"
                  : "text-neutral-500 hover:text-neutral-200"
              }`}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="py-10 text-sm">
          <p className="text-neutral-300">
            No channel matches <span className="text-neutral-100">“{query.trim()}”</span>.
          </p>
          <button
            type="button"
            onClick={() => openSearch(query.trim())}
            className="mt-2 text-neutral-400 underline underline-offset-4 hover:text-neutral-100"
          >
            Search all of svemir for “{query.trim()}”
          </button>
        </div>
      ) : density === "list" ? (
        <ul className="grid gap-1 lg:grid-cols-2 lg:gap-x-6">
          {shown.map((c) => (
            <li key={c.id}>
              <ChannelRow channel={c} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col gap-8 sm:gap-10">
          {shown.map((c, i) => (
            <ChannelCard key={c.id} channel={c} eager={i < 2} />
          ))}
        </div>
      )}
    </div>
  );
}

function MiniThumb({ block }: { block: CardItem }) {
  if (block.image_url) {
    return (
      <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-neutral-900">
        <BlockImage src={block.image_url} alt="" sizes="44px" className="object-cover" />
      </span>
    );
  }
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-900 text-[8px] uppercase tracking-wide text-neutral-500">
      {block.kind === "paper" ? "Paper" : block.kind === "text" ? "Note" : "Link"}
    </span>
  );
}

/**
 * One row of the compact list: name + count on the left (fixed width, so names
 * line up), then a line of the channel's newest thumbnails filling the rest of
 * the row. As many as fit are shown; the rest are clipped.
 */
function ChannelRow({ channel }: { channel: IndexChannel }) {
  const thumbs = channel.blocks.slice(0, 12);
  const meta = [
    `${channel.block_count} block${channel.block_count === 1 ? "" : "s"}`,
    channel.child_count > 0
      ? `${channel.child_count} inside`
      : null,
    channel.last_connected_at ? `updated ${shortDate(channel.last_connected_at)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <HoverLink
      href={`/channel/${channel.slug}`}
      className="flex items-center gap-4 rounded-2xl border border-transparent px-3 py-2.5 transition-colors hover:border-neutral-800 hover:bg-neutral-950"
    >
      <span className="flex w-36 shrink-0 flex-col sm:w-52">
        <span className="truncate text-base font-medium text-neutral-100">
          {channel.title}
        </span>
        <span className="truncate text-xs text-neutral-500">
          {channel.parent_title ? `in ${channel.parent_title}` : meta}
        </span>
      </span>
      <span className="flex min-w-0 flex-1 gap-1.5 overflow-hidden">
        {thumbs.length ? (
          thumbs.map((b) => <MiniThumb key={b.id} block={b} />)
        ) : (
          <span className="flex h-11 items-center text-xs text-neutral-600">No blocks yet</span>
        )}
      </span>
    </HoverLink>
  );
}
