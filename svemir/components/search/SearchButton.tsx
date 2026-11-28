"use client";

import { IconSearch } from "@/components/ui/icons";
import { openSearch } from "./SearchPalette";

/**
 * TopBar entry point for the quick search panel. From lg: a quiet field-like
 * pill with the "/" key hint. Below lg (where the centred nav needs the room):
 * just the magnifier icon.
 */
export default function SearchButton() {
  return (
    <button
      type="button"
      onClick={() => openSearch()}
      aria-label="Search svemir"
      aria-keyshortcuts="/ Meta+K Control+K"
      className="flex items-center gap-2 rounded-full text-sm text-neutral-500 transition-colors hover:text-neutral-200 lg:w-56 lg:border lg:border-neutral-800 lg:px-3 lg:py-1 lg:hover:border-neutral-700"
    >
      <IconSearch size={16} className="shrink-0" />
      <span className="hidden lg:inline">Search svemir</span>
      <kbd className="ml-auto hidden px-1 text-xs leading-4 text-neutral-500 lg:inline">
        /
      </kbd>
    </button>
  );
}
