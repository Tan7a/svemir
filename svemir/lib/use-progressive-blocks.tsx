"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";

const STEP = 60;
// Start adding cards while the end of the grid is still this far below.
const LOOKAHEAD = "1500px";

type Rest<T> = { after: T[]; list: T[] };

// How far each grid was scrolled open, so coming Back lands where you left.
// Lives as long as the tab; a full reload starts fresh.
const opened = new Map<string, { count: number; rest: Rest<unknown> | null }>();

/**
 * Infinite scroll: put only the first 60 cards on the page and add more as the
 * end of the grid comes near.
 *
 * `blocks` is what the page sent. With `moreUrl`, that is only the first page,
 * and the remainder is fetched from there once you approach the end of it.
 */
export function useProgressiveBlocks<T extends { id: string }>(
  blocks: T[],
  { moreUrl, memoKey }: { moreUrl?: string; memoKey?: string } = {}
): { all: T[]; shown: T[]; more: ReactNode } {
  // Fixed at mount: opening a block changes the URL while this grid stays put.
  const [key] = useState(memoKey);
  const memo = key ? opened.get(key) : undefined;
  const [count, setCount] = useState(memo?.count ?? STEP);
  const [rest, setRest] = useState<Rest<T> | null>(
    (memo?.rest as Rest<T> | null | undefined) ?? null
  );
  const [failed, setFailed] = useState(false);
  const [end, setEnd] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (key) opened.set(key, { count, rest });
  }, [key, count, rest]);

  // After a refresh `blocks` is a new list, so the rest is fetched again too.
  const needsRest = !!moreUrl && count > blocks.length && rest?.after !== blocks && !failed;
  useEffect(() => {
    if (!needsRest || !moreUrl) return;
    const abort = new AbortController();
    fetch(moreUrl, { signal: abort.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { blocks: T[] }) => setRest({ after: blocks, list: d.blocks }))
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true);
      });
    return () => abort.abort();
  }, [needsRest, moreUrl, blocks]);

  const all = useMemo(() => {
    if (!rest) return blocks;
    const have = new Set(blocks.map((b) => b.id));
    return [...blocks, ...rest.list.filter((b) => !have.has(b.id))];
  }, [blocks, rest]);
  const shown = useMemo(() => all.slice(0, count), [all, count]);
  const hasMore = shown.length < all.length || (!!moreUrl && !rest);

  // Re-created after every batch, so if the end is still close it fires again.
  useEffect(() => {
    if (!end) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setCount((c) => Math.max(c, shown.length + STEP));
        }
      },
      { rootMargin: LOOKAHEAD }
    );
    io.observe(end);
    return () => io.disconnect();
  }, [end, shown.length]);

  const more = hasMore ? (
    <div ref={setEnd} className="flex h-24 items-center justify-center text-sm text-neutral-500">
      {failed ? (
        <button
          type="button"
          onClick={() => setFailed(false)}
          className="underline underline-offset-4 hover:text-neutral-100"
        >
          Couldn’t load more blocks. Try again
        </button>
      ) : (
        "Loading…"
      )}
    </div>
  ) : null;

  return { all, shown, more };
}
