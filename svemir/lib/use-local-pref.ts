"use client";

import { useSyncExternalStore } from "react";

/**
 * A tiny per-browser preference (list vs grid, cards vs compact...) kept in
 * localStorage. Read through useSyncExternalStore so the server render and the
 * first client render agree on `fallback` (no hydration mismatch) and every
 * component using the same key re-renders together, without effects.
 */

const EVENT = "svemir:local-pref";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

export function useLocalPref<T extends string>(
  key: string,
  allowed: readonly T[],
  fallback: T
): T {
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        const v = localStorage.getItem(key);
        return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
      } catch {
        return fallback;
      }
    },
    () => fallback
  );
}

export function setLocalPref(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode): the change won't persist.
  }
  window.dispatchEvent(new Event(EVENT));
}
