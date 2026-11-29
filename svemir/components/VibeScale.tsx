"use client";

import { useEffect, useRef } from "react";

type Props = {
  vibes: string[];
  index: number;
  /** Number of blocks in the currently-selected vibe. */
  count: number;
  onChange: (i: number) => void;
};

/**
 * Horizontal vibe scale, pinned under the TopBar while the Blocks view's
 * "Vibes" order is active. Every stop is labelled; click a label or drag
 * across the row to scrub, arrow keys / Home / End work when focused. On
 * narrow screens the row scrolls sideways.
 *
 * Opaque bg-background like TopBar, NOT backdrop-blurred: a backdrop-filter
 * would create a backdrop root that changes how the menus' glass samples the
 * page (see the comment in TopBar). Flat, no glow.
 *
 * Custom pointer handling (not a native <input type=range>) because the stops
 * have different label widths, so positions come from the measured stops
 * rather than an even split of the track.
 */
export default function VibeScale({ vibes, index, count, onChange }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const stopRefs = useRef<(HTMLDivElement | null)[]>([]);
  const max = Math.max(0, vibes.length - 1);
  const current = vibes[index] ?? "";

  // Keep the selected stop visible when it changes from the keyboard or a
  // shared ?vibe= link. Only scrolls the row sideways (a DOM side effect, no
  // React state), so it never jumps the page.
  // First run (page load) jumps instantly: a smooth scroll started during
  // load gets cut off. Later changes glide.
  const mountedRef = useRef(false);
  useEffect(() => {
    const row = scrollRef.current;
    const stop = stopRefs.current[index];
    const behavior: ScrollBehavior = mountedRef.current ? "smooth" : "instant";
    mountedRef.current = true;
    if (!row || !stop) return;
    const left = stop.offsetLeft;
    const right = left + stop.offsetWidth;
    if (left < row.scrollLeft) {
      row.scrollTo({ left: left - 16, behavior });
    } else if (right > row.scrollLeft + row.clientWidth) {
      row.scrollTo({ left: right - row.clientWidth + 16, behavior });
    }
  }, [index]);

  /** Stop whose center is nearest a pointer position. */
  function indexFromX(clientX: number): number {
    let best = index;
    let bestDist = Infinity;
    stopRefs.current.forEach((el, i) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const d = Math.abs(clientX - (r.left + r.width / 2));
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  }

  function onPointerDown(e: React.PointerEvent) {
    // Mouse/pen: press-and-drag scrubs, so pick on down and capture the
    // pointer so the drag keeps working off the row. Touch: a swipe must
    // scroll the row, so wait for pointerup (the browser cancels the pointer
    // instead when it turns into a pan).
    if (e.pointerType === "touch") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    onChange(indexFromX(e.clientX));
  }

  function onPointerMove(e: React.PointerEvent) {
    if (e.pointerType === "touch" || e.buttons === 0) return; // hover
    onChange(indexFromX(e.clientX));
  }

  function onPointerUp(e: React.PointerEvent) {
    if (e.pointerType === "touch") onChange(indexFromX(e.clientX));
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(max, index + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(0, index - 1));
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(0);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(max);
    }
  }

  return (
    // top-12 = directly under the 48px TopBar; z-20 stays below its z-30 so
    // header menus open over this bar.
    <div className="sticky top-12 z-20 -mx-3 mb-4 flex items-center gap-3 border-b border-neutral-800/70 bg-background px-3 sm:-mx-8 sm:mb-6 sm:gap-5 sm:px-8">
      <span className="hidden shrink-0 text-[10px] uppercase tracking-wide text-neutral-500 sm:block">
        Vibe
      </span>

      <div
        ref={scrollRef}
        // relative: makes this row the stops' offsetParent, so offsetLeft in
        // the scroll-into-view effect is measured inside the scrolling row.
        className="relative min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div
          role="slider"
          tabIndex={0}
          aria-label="Vibe"
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={index}
          aria-valuetext={current}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onKeyDown={onKeyDown}
          className="flex min-w-full cursor-pointer touch-pan-x select-none rounded-lg focus:outline-none focus-visible:ring-1 focus-visible:ring-neutral-500"
        >
          {vibes.map((v, i) => {
            const active = i === index;
            return (
              <div
                key={`${v}-${i}`}
                ref={(el) => {
                  stopRefs.current[i] = el;
                }}
                // flex-1 + shrink-0: stops spread across the full width when
                // they fit, and keep their label width (row scrolls) when not.
                className="relative flex flex-1 shrink-0 flex-col items-center gap-1.5 px-2.5 pb-2.5 pt-2"
              >
                <span
                  className={`whitespace-nowrap text-xs transition-colors ${
                    active
                      ? "font-medium text-neutral-100"
                      : "text-neutral-500 hover:text-neutral-300"
                  }`}
                >
                  {v}
                </span>
                {/* Hairline track: each stop draws its own segment, trimmed
                    to the dot on the first and last stop, so the line runs
                    continuously from the first dot to the last. */}
                <span className="relative flex h-3 w-full items-center justify-center">
                  {vibes.length > 1 && (
                    <span
                      className={`absolute top-1/2 h-px -translate-y-1/2 bg-neutral-800 ${
                        i === 0
                          ? "left-1/2 right-0"
                          : i === max
                            ? "left-0 right-1/2"
                            : "inset-x-0"
                      }`}
                    />
                  )}
                  <span
                    className={`relative rounded-full transition-all duration-150 ${
                      active
                        ? "h-3 w-5 bg-neutral-100"
                        : "h-1.5 w-1.5 bg-neutral-600"
                    }`}
                  />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <span className="shrink-0 text-[10px] tabular-nums text-neutral-500">
        {count} block{count === 1 ? "" : "s"}
      </span>
    </div>
  );
}
