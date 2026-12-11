"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthed } from "@/lib/use-authed";
import { supabase } from "@/lib/supabase-client";

// The extension may still be saving when you switch back, so look again.
const RECHECK_MS = [0, 3000, 8000];

/** Id of the newest public block: one tiny query. */
async function newestId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase
    .from("items")
    .select("id")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/**
 * Owner only: when you come back to an open svemir tab after saving something
 * elsewhere (the Chrome extension), show it without a manual reload. The page
 * is only re-requested when there really is a newer block.
 */
export default function RefreshOnReturn() {
  const authed = useAuthed();
  const router = useRouter();

  useEffect(() => {
    if (!authed) return;
    let known: string | null = null;
    let timers: number[] = [];

    newestId().then((id) => (known ??= id)).catch(() => {});

    const stop = () => {
      timers.forEach((t) => clearTimeout(t));
      timers = [];
    };
    const check = async () => {
      const id = await newestId().catch(() => null);
      if (!id || id === known) return;
      const first = known === null;
      known = id;
      if (!first) {
        stop();
        router.refresh();
      }
    };
    const onReturn = () => {
      stop();
      if (document.visibilityState !== "visible") return;
      timers = RECHECK_MS.map((ms) => window.setTimeout(check, ms));
    };

    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("focus", onReturn);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("focus", onReturn);
    };
  }, [authed, router]);

  return null;
}
