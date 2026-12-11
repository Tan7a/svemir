import BlockImage from "@/components/BlockImage";
import type { ChannelHit, ConceptHit, SearchBlock } from "@/lib/search";
import { authorLine, shortDate, sourceLabel } from "@/lib/format";
import { IconFolder } from "@/components/ui/icons";
import Highlight from "./Highlight";

/**
 * Presentational search rows shared by the quick panel and the /search page.
 * They render only the inside of a row; the caller supplies the clickable
 * wrapper (a Link on the page, a keyboard-navigable button in the panel).
 */

const KIND_GLYPH: Record<string, string> = {
  link: "Link",
  image: "Image",
  text: "Note",
  paper: "Paper",
};

function Thumb({ block, size }: { block: SearchBlock; size: number }) {
  const box = { width: size, height: size };
  if (block.image_url) {
    return (
      <span
        className="relative shrink-0 overflow-hidden rounded-md bg-neutral-900"
        style={box}
      >
        <BlockImage
          src={block.image_url}
          alt=""
          sizes={`${size}px`}
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-[9px] uppercase tracking-wide text-neutral-500"
      style={box}
      aria-hidden
    >
      {KIND_GLYPH[block.kind] ?? "Block"}
    </span>
  );
}

export function BlockResult({
  block,
  q,
  size = "panel",
}: {
  block: SearchBlock;
  q: string;
  /** "panel": compact one-line snippet. "page": bigger thumb, 2-line snippet, chips. */
  size?: "panel" | "page";
}) {
  const isPaper = block.kind === "paper";
  const meta = isPaper
    ? [authorLine(block.paper_authors), block.paper_year, block.source_name]
    : [sourceLabel(block.source_name, block.url), shortDate(block.created_at)];
  const metaLine = meta.filter(Boolean).join(" · ");
  const page = size === "page";

  return (
    <span className={`flex min-w-0 items-start ${page ? "gap-4" : "gap-3"}`}>
      {!isPaper && <Thumb block={block} size={page ? 72 : 40} />}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={`${page ? "text-base" : "text-[15px]"} line-clamp-2 font-medium text-neutral-100`}
        >
          <Highlight text={block.title || "Untitled"} q={q} />
        </span>
        {metaLine && (
          <span className="truncate text-xs text-neutral-500">{metaLine}</span>
        )}
        {block.snippet && (
          <span
            // In the panel the preview pane shows the snippet from md up, so
            // the row keeps it only on phones (no preview pane there).
            className={`${page ? "line-clamp-2 text-sm" : "line-clamp-1 text-xs md:hidden"} text-neutral-400`}
          >
            <Highlight text={block.snippet} q={q} />
          </span>
        )}
        {page && block.channels.length > 0 && (
          <span className="mt-1.5 flex flex-wrap gap-1.5">
            {block.channels.slice(0, 4).map((c) => (
              <span
                key={c.slug}
                className="rounded-full border border-neutral-800 px-2 py-0.5 text-[11px] text-neutral-400"
              >
                {c.title}
              </span>
            ))}
            {block.channels.length > 4 && (
              <span className="px-1 text-[11px] text-neutral-500">
                +{block.channels.length - 4}
              </span>
            )}
          </span>
        )}
      </span>
    </span>
  );
}

export function ChannelResult({
  channel,
  q,
}: {
  channel: Pick<ChannelHit, "title" | "description" | "block_count">;
  q: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-neutral-800 text-neutral-400">
        <IconFolder size={16} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-neutral-100">
          <Highlight text={channel.title} q={q} />
        </span>
        <span className="truncate text-xs text-neutral-500">
          {channel.block_count} block{channel.block_count === 1 ? "" : "s"}
          {channel.description ? (
            <>
              {" · "}
              <Highlight text={channel.description} q={q} />
            </>
          ) : null}
        </span>
      </span>
    </span>
  );
}

export function ConceptResult({ concept, q }: { concept: ConceptHit; q: string }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-800 text-xs text-neutral-500">
        #
      </span>
      <span className="flex min-w-0 flex-1 items-baseline gap-2">
        <span className="truncate text-sm text-neutral-100">
          <Highlight text={concept.term} q={q} />
        </span>
        <span className="shrink-0 text-xs text-neutral-500">
          {concept.block_count} block{concept.block_count === 1 ? "" : "s"}
        </span>
      </span>
    </span>
  );
}
