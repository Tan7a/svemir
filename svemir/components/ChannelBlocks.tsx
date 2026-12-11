"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import BlocksView from "./BlocksView";
import { MenuCheck, MenuItem, MenuPanel } from "./ui/Menu";
import Chevron from "./ui/Chevron";
import {
  CHANNEL_BLOCK_ORDERS,
  parseChannelBlockOrder,
  sortChannelBlocks,
  type ChannelBlock,
  type ChannelBlockOrder,
} from "@/lib/channel-order";

/**
 * A channel's block grid with its sort menu (Newest added by default).
 *
 * Sorting happens here in the browser from ?order= so the channel page itself
 * stays a cached (ISR) page: reading searchParams on the server would make
 * every visit a fresh render. The server already sends blocks newest-added
 * first, which is also what renders before this hydrates.
 */
export default function ChannelBlocks({ blocks }: { blocks: ChannelBlock[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const order = parseChannelBlockOrder(searchParams.get("order"));
  const sorted = useMemo(() => sortChannelBlocks(blocks, order), [blocks, order]);

  function choose(v: ChannelBlockOrder) {
    const sp = new URLSearchParams(searchParams.toString());
    if (v === "newest") sp.delete("order");
    else sp.set("order", v);
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <>
      <div className="flex items-center justify-end px-3 pb-3 sm:px-8">
        <OrderMenu value={order} onChange={choose} />
      </div>
      <BlocksView blocks={sorted} />
    </>
  );
}

function OrderMenu({
  value,
  onChange,
}: {
  value: ChannelBlockOrder;
  onChange: (v: ChannelBlockOrder) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const label = CHANNEL_BLOCK_ORDERS.find((o) => o.value === value)?.label ?? "Newest added";

  return (
    <div ref={ref} className="relative text-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="hover:hover-frame flex items-center gap-1.5 rounded-full px-3 py-1 text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100"
      >
        {label}
        <Chevron open={open} className="text-neutral-500" />
      </button>
      {open && (
        <MenuPanel className="absolute right-0 z-40 mt-1 min-w-[12rem]">
          {CHANNEL_BLOCK_ORDERS.map((opt) => {
            const active = value === opt.value;
            return (
              <MenuItem
                key={opt.value}
                selected={active}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                label={opt.label}
                trailing={active ? <MenuCheck /> : undefined}
              />
            );
          })}
        </MenuPanel>
      )}
    </div>
  );
}
