import { Fragment } from "react";
import { toSegments } from "@/lib/highlight";

/**
 * Renders `text` with the parts that match `q` wrapped in <mark>. Plain React
 * text nodes only (never innerHTML), so stored content can't inject markup.
 * Flat tint, no glow.
 */
export default function Highlight({ text, q }: { text: string; q: string }) {
  const segments = toSegments(text, q);
  return (
    <>
      {segments.map((s, i) =>
        s.hit ? (
          <mark
            key={i}
            className="rounded-[3px] bg-neutral-700/80 px-0.5 text-neutral-50"
          >
            {s.text}
          </mark>
        ) : (
          <Fragment key={i}>{s.text}</Fragment>
        )
      )}
    </>
  );
}
