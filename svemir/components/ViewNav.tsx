"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { VIEW_OPTIONS, type ViewKind } from "./FilterBar";
import { isHomeSummary } from "@/lib/home";

/**
 * Horizontal view switcher, centered in the TopBar. Channels / Blocks set the
 * ?view= param on the homepage; Garden / Research / System are their own pages.
 * Rendered on EVERY page (the menu is always reachable, incl. inside a channel
 * or block). Blocks / Channels highlight only on home; off-home nothing in the
 * pair is active and clicking one navigates home with a fresh ?view=. Absolutely
 * centered so it stays mid-bar regardless of the left/right widths.
 */
export default function ViewNav() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const onHome = pathname === "/";
  const onGraph = pathname === "/graph";
  const onFacets = pathname === "/facets";
  const onDesignSystem = pathname === "/design-system";

  // Blocks / Channels only reflect state on home; elsewhere neither is active.
  // On the bare "/" summary homepage neither is active either.
  const activeView: ViewKind | null =
    !onHome || isHomeSummary((k) => searchParams.get(k))
    ? null
    : searchParams.get("view") === "channels"
      ? "channels"
      : "blocks";

  function setView(v: ViewKind) {
    // On home preserve order / q; from any other page start fresh.
    const sp = new URLSearchParams(onHome ? searchParams.toString() : "");
    sp.set("view", v);
    router.push(`/?${sp.toString()}`, { scroll: false });
  }

  // Shared item shape: a rounded pill that fills on hover so every link reads
  // as interactive. Active = bright text; inactive = muted with a hover fill.
  // Uses the neutral ramp (not literal white) so the fill inverts per theme.
  const base = "rounded-full px-3 py-1 transition-colors";
  const cls = (isActive: boolean) =>
    isActive
      ? `${base} text-neutral-100`
      : `${base} text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100`;

  return (
    <nav className="hidden items-center gap-1 text-sm md:flex">
      {VIEW_OPTIONS.map((opt) => {
        const active = activeView === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setView(opt.value)}
            className={cls(active)}
          >
            {opt.label}
          </button>
        );
      })}
      <Link href="/graph" className={cls(onGraph)}>
        Garden
      </Link>
      <Link href="/facets" className={cls(onFacets)}>
        Research
      </Link>
      <Link href="/design-system" className={cls(onDesignSystem)}>
        System
      </Link>
    </nav>
  );
}
