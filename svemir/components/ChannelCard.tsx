import type { ChannelWithBlocks } from "@/lib/types";
import BlockImage from "./BlockImage";
import HoverLink from "./HoverLink";
import ChannelActions from "./ChannelActions";
import EditableTitle from "./EditableTitle";
import { renameChannel } from "@/app/admin/actions";
import { shortDate } from "@/lib/format";

type Props = {
  channel: ChannelWithBlocks & {
    last_connected_at?: string | null;
    /** Channels nested inside this one (Channels index only). */
    child_count?: number;
    /** Parent's title, when this is a nested channel surfaced by a filter. */
    parent_title?: string | null;
  };
  /** Near the top of the page, so don't wait to load its images. */
  eager?: boolean;
};

const MAX_THUMBS = 8;

/**
 * Channel card for the home Channels view. Title + meta sit top-left, and a
 * full-width strip of real block thumbnails (newest added first) fills the
 * space below (no empty placeholder cells). The "…" actions menu appears in the top-right on hover.
 */
export default function ChannelCard({ channel, eager = false }: Props) {
  const thumbs = channel.blocks.slice(0, MAX_THUMBS);
  const count = channel.block_count;

  // Most common categories across the channel's (sampled) blocks - a lightweight
  // "what's in here" summary for the info popup.
  const topicCounts = new Map<string, number>();
  for (const b of channel.blocks) {
    for (const c of b.categories ?? []) {
      topicCounts.set(c, (topicCounts.get(c) ?? 0) + 1);
    }
  }
  const topics = [...topicCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([c]) => c);

  return (
    <div className="group relative flex flex-col rounded-[34px] border border-neutral-800 transition-colors hover:border-neutral-100">
      {/* Top-left - title + meta. The after:inset-0 overlay makes the whole card
          a link to the channel (stretched-link). */}
      <HoverLink
        href={`/channel/${channel.slug}`}
        className="flex flex-col items-start gap-1 px-6 pb-4 pt-6 text-left after:absolute after:inset-0 after:content-['']"
      >
        <EditableTitle
          value={channel.title}
          onRename={renameChannel.bind(null, channel.id)}
          as="span"
          className="relative z-10 cursor-text text-2xl font-semibold text-neutral-100"
          inputClassName="relative z-10 w-full max-w-[260px] border-b border-neutral-500 bg-transparent text-2xl font-semibold text-neutral-100 outline-none"
        />
        <span className="text-xs text-neutral-500">
          {[
            `${count} block${count === 1 ? "" : "s"}`,
            channel.child_count
              ? `${channel.child_count} channel${channel.child_count === 1 ? "" : "s"} inside`
              : null,
            channel.parent_title ? `in ${channel.parent_title}` : null,
            channel.last_connected_at
              ? `updated ${shortDate(channel.last_connected_at)}`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
        {channel.description && (
          <span className="line-clamp-1 max-w-2xl text-sm text-neutral-400">
            {channel.description}
          </span>
        )}
      </HoverLink>

      {/* Below - full-width strip of real thumbnails. It's its own link to the
          channel (sitting above the stretched-link overlay) so it can scroll
          sideways on touch screens instead of being cut off. Hidden from
          assistive tech and the tab order: the title link already covers it. */}
      <HoverLink
        href={`/channel/${channel.slug}`}
        tabIndex={-1}
        aria-hidden
        className="relative z-10 flex gap-3 overflow-x-auto px-6 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {thumbs.length === 0 ? (
          <div className="flex h-[160px] w-full items-center justify-center text-xs text-neutral-600 sm:h-[240px]">
            No blocks yet
          </div>
        ) : (
          thumbs.map((b) => (
            <div
              key={b.id}
              className="relative aspect-square h-[160px] w-[160px] shrink-0 overflow-hidden rounded-3xl bg-neutral-900 sm:h-[240px] sm:w-[240px]"
            >
              {b.kind === "paper" ? (
                <div className="flex h-full w-full flex-col gap-1.5 p-3">
                  <span className="line-clamp-3 text-[11px] font-medium leading-snug text-neutral-100">
                    {b.title || "Untitled"}
                  </span>
                  {b.paper_year && (
                    <span className="text-[9px] text-neutral-500">{b.paper_year}</span>
                  )}
                  {b.description && (
                    <span className="line-clamp-4 text-[9px] leading-snug text-neutral-400">
                      {b.description}
                    </span>
                  )}
                </div>
              ) : b.image_url ? (
                <BlockImage
                  src={b.image_url}
                  alt={b.title}
                  eager={eager}
                  sizes="(min-width: 640px) 240px, 160px"
                  className="object-cover transition-opacity hover:opacity-90"
                />
              ) : b.kind === "text" && b.description ? (
                <div className="flex h-full w-full items-center justify-center p-2 text-[9px] leading-snug text-neutral-400">
                  <span className="line-clamp-5">{b.description}</span>
                </div>
              ) : (
                <div className="flex h-full w-full items-center justify-center text-neutral-700">
                  ○
                </div>
              )}
            </div>
          ))
        )}
      </HoverLink>

      {/* Hover-revealed actions menu - z-20 keeps it above the card overlay */}
      <div className="pointer-events-none absolute right-3 top-3 z-20 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <div className="pointer-events-auto">
          <ChannelActions
            channelId={channel.id}
            channelTitle={channel.title}
            isPrivate={channel.is_private === true}
            hasParent={channel.parent_id !== null}
            info={{
              description: channel.description,
              blockCount: count,
              createdAt: channel.created_at,
              lastUpdated: channel.last_connected_at ?? null,
              topics,
            }}
          />
        </div>
      </div>
    </div>
  );
}
