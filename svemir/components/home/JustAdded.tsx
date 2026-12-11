"use client";

import { useEffect, useMemo, useState } from "react";
import type { BlockWithChannelTags } from "@/lib/types";
import { HOME_BLOCK_COLUMNS, HOME_BLOCK_ROWS } from "@/lib/home";
import BlockCard from "@/components/BlockCard";
import Button from "@/components/ui/Button";

/** How many rows each click on "See more" opens. */
const MORE_ROWS = 5;

// What was opened with "See more", so coming Back to the homepage lands where
// you left. Lives as long as the tab; a full reload starts fresh.
const kept: { rows: number; extra: BlockWithChannelTags[] } = {
  rows: HOME_BLOCK_ROWS,
  extra: [],
};

/**
 * The homepage's "Just added" grid: the newest blocks, with a button that
 * opens five more rows at a time.
 *
 * It counts in rows, not cards, because a row is 2 cards wide on phones, 3 on
 * tablets and 6 on desktop. Cards past the current row count are hidden with
 * CSS at each size, so every screen gets exactly the same number of full rows.
 */
export default function JustAdded({ newest }: { newest: BlockWithChannelTags[] }) {
  const { phone, tablet, desktop } = HOME_BLOCK_COLUMNS;
  const [rows, setRows] = useState(kept.rows);
  const [extra, setExtra] = useState(kept.extra);
  // Fewer blocks than the grid asked for means the archive ends here.
  const [reachedEnd, setReachedEnd] = useState(newest.length < HOME_BLOCK_ROWS * desktop);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    kept.rows = rows;
    kept.extra = extra;
  }, [rows, extra]);

  const blocks = useMemo(() => {
    const have = new Set(newest.map((b) => b.id));
    return [...newest, ...extra.filter((b) => !have.has(b.id))];
  }, [newest, extra]);

  async function seeMore() {
    const nextRows = rows + MORE_ROWS;
    const missing = nextRows * desktop - blocks.length;
    if (missing > 0 && !reachedEnd) {
      setLoading(true);
      setFailed(false);
      try {
        const res = await fetch(
          `/api/blocks?order=newest&offset=${blocks.length}&limit=${missing}`
        );
        if (!res.ok) throw new Error(String(res.status));
        const { blocks: more } = (await res.json()) as { blocks: BlockWithChannelTags[] };
        setExtra((prev) => {
          const have = new Set(prev.map((b) => b.id));
          return [...prev, ...more.filter((b) => !have.has(b.id))];
        });
        if (more.length < missing) setReachedEnd(true);
      } catch {
        setFailed(true);
        return;
      } finally {
        setLoading(false);
      }
    }
    setRows(nextRows);
  }

  // Is there anything left to open at this screen size?
  const moreAt = (columns: number) => !reachedEnd || blocks.length > rows * columns;
  const buttonVisibility = moreAt(desktop)
    ? "flex"
    : moreAt(tablet)
      ? "flex lg:hidden"
      : moreAt(phone)
        ? "flex sm:hidden"
        : "hidden";

  return (
    <>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {blocks.slice(0, rows * desktop).map((b, i) => (
          <div
            key={b.id}
            className={
              i >= rows * tablet
                ? "hidden lg:block"
                : i >= rows * phone
                  ? "hidden sm:block"
                  : undefined
            }
          >
            <BlockCard block={b} />
          </div>
        ))}
      </div>
      <div className={`${buttonVisibility} items-center justify-end gap-3`}>
        {failed && (
          <span role="status" className="text-xs text-neutral-500">
            Couldn’t load more blocks.
          </span>
        )}
        <Button onClick={seeMore} disabled={loading} className="px-4 py-2 text-sm">
          {loading ? "Loading…" : failed ? "Try again" : "See more"}
        </Button>
      </div>
    </>
  );
}
