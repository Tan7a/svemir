import Link from "next/link";
import type { BlockWithChannelTags, CardItem } from "@/lib/types";
import type { IndexChannel } from "@/components/ChannelsView";
import type { GardenChannel, GardenRoot } from "@/components/IdeaGarden";
import BlockImage from "@/components/BlockImage";
import HoverLink from "@/components/HoverLink";
import BlockCard from "@/components/BlockCard";
import { shortDate } from "@/lib/format";
import HomeSearchField from "./HomeSearchField";
import HomeGarden from "./HomeGarden";

/**
 * The archive summary homepage (the bare "/"), laid out as a 12-column grid
 * with a wide left column and a narrower right one:
 *
 *   [ name + intro + search (5) ][ live Garden, frameless (7) ]
 *   [ Just added blocks (12)                                  ]
 *   [ Channels (12)                                           ]
 *
 * Every card leads into its own part of the site. Stacks to one column on
 * phones in the same reading order. No frames around sections: everything
 * sits straight on the page, flat and matte (no glow).
 */

const DISPLAY = "font-[family-name:var(--font-display)] tracking-wider text-neutral-100";

function CardHead({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className={`${DISPLAY} text-3xl sm:text-4xl`}>{title}</h2>
      <Link
        href={href}
        className="shrink-0 text-sm text-neutral-400 transition-colors hover:text-neutral-100"
      >
        {label} →
      </Link>
    </div>
  );
}

function Thumb({ block }: { block: CardItem }) {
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

/* ── Channels ─────────────────────────────────────────────────────────────── */

function ChannelsCard({ channels }: { channels: IndexChannel[] }) {
  return (
    <section className="flex flex-col gap-5">
      <CardHead title="Channels" href="/?view=channels" label="All channels" />
      <ul className="-mx-3 grid gap-x-8 gap-y-1 lg:grid-cols-2">
        {channels.map((c) => (
          <li key={c.id}>
            <HoverLink
              href={`/channel/${c.slug}`}
              className="flex items-center gap-4 rounded-2xl px-3 py-2.5 transition-colors hover:bg-neutral-900"
            >
              <span className="flex w-36 shrink-0 flex-col sm:w-52">
                <span className="truncate text-base font-medium text-neutral-100">{c.title}</span>
                <span className="truncate text-xs text-neutral-500">
                  {c.block_count} block{c.block_count === 1 ? "" : "s"}
                  {c.last_connected_at ? ` · updated ${shortDate(c.last_connected_at)}` : ""}
                </span>
              </span>
              {/* As many of the newest thumbnails as fit the row. */}
              <span className="flex min-w-0 flex-1 gap-1.5 overflow-hidden">
                {c.blocks.slice(0, 10).map((b) => (
                  <Thumb key={b.id} block={b} />
                ))}
              </span>
            </HoverLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Page ─────────────────────────────────────────────────────────────────── */

export default function HomeView({
  newest,
  channels,
  gardens,
  roots,
}: {
  newest: BlockWithChannelTags[];
  channels: IndexChannel[];
  gardens: GardenChannel[];
  roots: GardenRoot[];
}) {
  const recentChannels = channels.filter((c) => c.block_count > 0).slice(0, 8);
  // Full rows only: 24 when available, otherwise rounded down to a multiple
  // of 6 (the desktop column count) so the last row is never ragged.
  const blocks =
    newest.length >= 6 ? newest.slice(0, Math.min(24, newest.length - (newest.length % 6))) : newest;

  return (
    <main className="grid grid-cols-1 gap-x-6 gap-y-14 px-5 pb-28 pt-6 sm:px-8 lg:grid-cols-12 lg:gap-y-20">
      {/* Row 1: name + intro + search (left), the live Garden floating (right) */}
      <section className="flex flex-col justify-center gap-3 py-4 lg:col-span-5">
        <h1 className={`${DISPLAY} text-[clamp(4.5rem,11vw,9rem)] leading-[0.9]`}>Svemir</h1>
        {/* w-fit: the intro text sets the width and the search bar fills
            exactly that, so the two always line up. */}
        <div className="flex w-fit max-w-full flex-col gap-6">
          <p className="max-w-xl text-[17px] leading-relaxed text-neutral-300">
            A personal universe of references: links, images, notes
            {/* Deliberate line break from sm up; phones wrap naturally. */}
            <br className="hidden sm:block" /> and research papers, collected over time and
            connected by theme.
          </p>
          <HomeSearchField />
        </div>
      </section>
      <section className="mt-[30px] flex flex-col lg:col-span-7">
        {/* No frame: the scene's sky is the page background, so it floats. */}
        <div className="relative h-[360px] sm:h-[480px]">
          <HomeGarden gardens={gardens} roots={roots} />
        </div>
        <div className="flex justify-end px-1 text-sm">
          <Link href="/graph" className="shrink-0 text-neutral-400 transition-colors hover:text-neutral-100">
            Enter the garden →
          </Link>
        </div>
      </section>

      {/* Row 2: Just added blocks, full width: four rows at every size
          (8 on phones at 2 across, 12 at 3 across, 24 on desktop at 6 across). */}
      {blocks.length > 0 && (
        <section className="flex flex-col gap-5 lg:col-span-12">
          <CardHead title="Just added blocks" href="/?view=blocks" label="All blocks" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {blocks.map((b, i) => (
              <div
                key={b.id}
                className={i >= 12 ? "hidden lg:block" : i >= 8 ? "hidden sm:block" : undefined}
              >
                <BlockCard block={b} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Row 3: Channels, full width */}
      {recentChannels.length > 0 && (
        <div className="lg:col-span-12">
          <ChannelsCard channels={recentChannels} />
        </div>
      )}
    </main>
  );
}
