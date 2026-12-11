import Image from "next/image";
import BlockImage from "@/components/BlockImage";
import type { ChannelHit, ConceptHit, SearchBlock } from "@/lib/search";
import { shortDate, sourceLabel } from "@/lib/format";
import { toPlain } from "@/lib/highlight";
import { IconExternal, IconFolder } from "@/components/ui/icons";
import Highlight from "./Highlight";

/**
 * The right-hand preview pane of the search panel (md and up), Notion style:
 * whatever row is highlighted (arrow keys or mouse) is shown here in full, so
 * you can tell what something is without opening it.
 */

export type PreviewTarget =
  | { kind: "block"; block: SearchBlock }
  | {
      kind: "channel";
      channel: Pick<ChannelHit, "title" | "description" | "block_count" | "covers">;
    }
  | { kind: "concept"; concept: ConceptHit }
  | { kind: "recent"; term: string }
  | { kind: "all"; total: number; q: string }
  | null;

const LABEL = "text-[10px] uppercase tracking-wide text-neutral-500";

function OpenButton({ onOpen, label = "Open" }: { onOpen: () => void; label?: string }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="hover:hover-frame hover:outline-offset-2 rounded-full bg-neutral-100 px-4 py-1.5 text-sm font-medium text-neutral-900 transition-opacity hover:opacity-85"
    >
      {label}
    </button>
  );
}

function OriginalLink({ url, label }: { url: string; label: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="hover:hover-frame inline-flex items-center gap-1.5 rounded-full border border-neutral-800 px-4 py-1.5 text-sm text-neutral-300 transition-colors hover:text-neutral-100"
    >
      {label}
      <IconExternal size={13} />
    </a>
  );
}

export default function SearchPreview({
  target,
  q,
  onOpen,
}: {
  target: PreviewTarget;
  q: string;
  onOpen: () => void;
}) {
  if (!target) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-center text-sm text-neutral-600">
        Move through results to preview them here.
      </div>
    );
  }

  if (target.kind === "recent") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
        <p className="text-sm text-neutral-500">Search again for</p>
        <p className="text-xl text-neutral-100">“{target.term}”</p>
        <p className="text-xs text-neutral-600">Press ↵</p>
      </div>
    );
  }

  if (target.kind === "all") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
        <p className="text-xl text-neutral-100">
          {target.total} result{target.total === 1 ? "" : "s"} for “{target.q}”
        </p>
        <p className="text-sm text-neutral-500">
          Open the full results page to filter, sort and browse them all.
        </p>
        <OpenButton onOpen={onOpen} label="See all results" />
      </div>
    );
  }

  if (target.kind === "concept") {
    const c = target.concept;
    return (
      <div className="flex h-full flex-col gap-4 p-7">
        <p className={LABEL}>Concept</p>
        <h3 className="text-3xl font-light text-neutral-100">
          <Highlight text={c.term} q={q} />
        </h3>
        <p className="text-sm text-neutral-400">
          Mentioned in {c.block_count} block{c.block_count === 1 ? "" : "s"} across svemir.
        </p>
        <div>
          <OpenButton onOpen={onOpen} label="Open concept" />
        </div>
      </div>
    );
  }

  if (target.kind === "channel") {
    const ch = target.channel;
    const covers = (ch.covers ?? []).filter((c) => c.image_url).slice(0, 4);
    return (
      <div className="flex flex-col gap-4 p-7">
        {covers.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {covers.map((c) => (
              <span key={c.id} className="relative aspect-square overflow-hidden rounded-xl bg-neutral-900">
                <BlockImage src={c.image_url!} alt="" sizes="200px" className="object-cover" />
              </span>
            ))}
          </div>
        ) : (
          <span className="flex h-28 w-28 items-center justify-center rounded-2xl border border-neutral-800 text-neutral-500">
            <IconFolder size={28} />
          </span>
        )}
        <div>
          <p className={LABEL}>Channel</p>
          <h3 className="mt-1 text-2xl font-medium text-neutral-100">
            <Highlight text={ch.title} q={q} />
          </h3>
          <p className="mt-1 text-sm text-neutral-500">
            {ch.block_count} block{ch.block_count === 1 ? "" : "s"}
          </p>
        </div>
        {ch.description && (
          <p className="text-sm leading-relaxed text-neutral-300">
            <Highlight text={ch.description} q={q} />
          </p>
        )}
        <div>
          <OpenButton onOpen={onOpen} label="Open channel" />
        </div>
      </div>
    );
  }

  // Block or paper.
  const b = target.block;
  const isPaper = b.kind === "paper";
  const body = b.description ? toPlain(b.description) : "";
  const bodyShown = body.length > 900 ? body.slice(0, 900).trimEnd() + "…" : body;
  // Show the matched passage separately when it isn't just the description.
  const snippetPlain = b.snippet ? b.snippet.replace(/[]/g, "") : "";
  const showMatch = !!b.snippet && !body.includes(snippetPlain.slice(1, 60).trim());
  const source = sourceLabel(b.source_name, b.url);

  return (
    <div className="flex flex-col gap-4 p-7">
      {!isPaper && b.image_url && (
        <span className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-neutral-900">
          <Image src={b.image_url} alt="" fill sizes="460px" className="object-cover" />
        </span>
      )}
      <div>
        <p className={LABEL}>{isPaper ? "Paper" : b.kind === "text" ? "Note" : b.kind === "image" ? "Image" : "Link"}</p>
        <h3 className="mt-1 text-xl font-medium leading-snug text-neutral-100">
          <Highlight text={b.title || "Untitled"} q={q} />
        </h3>
        <p className="mt-1.5 text-sm text-neutral-500">
          {isPaper
            ? [b.paper_year, b.source_name].filter(Boolean).join(" · ")
            : [source, shortDate(b.created_at)].filter(Boolean).join(" · ")}
        </p>
        {isPaper && (b.paper_authors?.length ?? 0) > 0 && (
          <p className="mt-1.5 text-sm text-neutral-400">
            <Highlight text={(b.paper_authors ?? []).join(", ")} q={q} />
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <OpenButton onOpen={onOpen} />
        {b.url && <OriginalLink url={b.url} label={isPaper ? "Paper link" : "Original"} />}
      </div>

      {showMatch && (
        <div>
          <p className={`${LABEL} mb-1`}>Match</p>
          <p className="text-sm leading-relaxed text-neutral-300">
            <Highlight text={b.snippet!} q={q} />
          </p>
        </div>
      )}

      {bodyShown && (
        <div>
          {isPaper && <p className={`${LABEL} mb-1`}>Abstract</p>}
          <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-400">
            <Highlight text={bodyShown} q={q} />
          </p>
        </div>
      )}

      {b.channels.length > 0 && (
        <div>
          <p className={`${LABEL} mb-1.5`}>In channels</p>
          <div className="flex flex-wrap gap-1.5">
            {b.channels.map((c) => (
              <span
                key={c.slug}
                className="rounded-full border border-neutral-800 px-2.5 py-0.5 text-xs text-neutral-400"
              >
                {c.title}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
