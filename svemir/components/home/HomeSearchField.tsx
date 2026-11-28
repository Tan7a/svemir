"use client";

import { IconSearch } from "@/components/ui/icons";
import { openSearch } from "@/components/search/SearchPalette";

/** The homepage's big search field: opens the search panel (same as / or Cmd+K). */
export default function HomeSearchField() {
  return (
    <button
      type="button"
      onClick={() => openSearch()}
      aria-label="Search svemir"
      className="group flex h-14 w-full max-w-[34rem] items-center gap-3 rounded-full border border-neutral-800 px-5 text-left text-lg text-neutral-500 transition-colors hover:border-neutral-600 hover:text-neutral-300"
    >
      <IconSearch size={20} className="shrink-0" />
      <span className="flex-1 truncate">Search blocks, papers, channels, concepts</span>
      <kbd className="hidden px-1 text-sm text-neutral-500 sm:inline">
        /
      </kbd>
    </button>
  );
}
