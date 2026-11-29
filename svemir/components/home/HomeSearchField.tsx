"use client";

import { IconSearch } from "@/components/ui/icons";
import { openSearch } from "@/components/search/SearchPalette";

/**
 * The homepage's big search field: opens the search panel (same as / or Cmd+K).
 * w-0 + min-w-full: it adds nothing to its fit-content parent's width but
 * stretches to fill it, so the intro text above alone sets the width.
 */
export default function HomeSearchField() {
  return (
    <button
      type="button"
      onClick={() => openSearch()}
      aria-label="Search svemir"
      className="group flex h-14 w-0 min-w-full items-center gap-3 rounded-full border border-neutral-800 px-5 text-left text-[17px] text-neutral-500 transition-colors hover:border-neutral-600 hover:text-neutral-300"
    >
      <IconSearch size={20} className="shrink-0" />
      <span className="flex-1 truncate">What are you curious about today?</span>
      <kbd className="hidden px-1 text-sm text-neutral-500 sm:inline">
        /
      </kbd>
    </button>
  );
}
