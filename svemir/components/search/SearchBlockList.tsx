"use client";

import Link from "next/link";
import type { SearchBlock } from "@/lib/search";
import BlocksView from "@/components/BlocksView";
import { IconGrid, IconList } from "@/components/ui/icons";
import { BlockResult } from "./ResultRows";
import { setLocalPref, useLocalPref } from "@/lib/use-local-pref";

/**
 * Block results on /search, as rich rows (default) or the familiar image grid.
 * The choice is a per-browser convenience (lib/use-local-pref), so every
 * toggle on the page stays in sync.
 */

type Layout = "list" | "grid";
const KEY = "svemir:search-layout";
const LAYOUTS = ["list", "grid"] as const;

function useLayout(): Layout {
  return useLocalPref<Layout>(KEY, LAYOUTS, "list");
}

function setLayout(v: Layout) {
  setLocalPref(KEY, v);
}

export function LayoutToggle() {
  const layout = useLayout();
  const btn = (v: Layout, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setLayout(v)}
      aria-pressed={layout === v}
      aria-label={label}
      title={label}
      className={`hover:hover-frame rounded-md p-1.5 transition-colors ${
        layout === v ? "bg-neutral-800 text-neutral-100" : "text-neutral-500 hover:text-neutral-200"
      }`}
    >
      {icon}
    </button>
  );
  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-neutral-800 p-0.5">
      {btn("list", "Show as list", <IconList size={16} />)}
      {btn("grid", "Show as grid", <IconGrid size={16} />)}
    </div>
  );
}

export default function SearchBlockList({
  blocks,
  q,
}: {
  blocks: SearchBlock[];
  q: string;
}) {
  const layout = useLayout();
  if (layout === "grid") {
    return (
      <div className="-mx-3 sm:-mx-8">
        <BlocksView blocks={blocks} />
      </div>
    );
  }
  return (
    <ul className="flex flex-col">
      {blocks.map((b) => (
        <li key={b.id}>
          <Link
            href={`/block/${b.id}`}
            className="hover:hover-frame block rounded-xl px-3 py-3 transition-colors hover:bg-neutral-900"
          >
            <BlockResult block={b} q={q} size="page" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
