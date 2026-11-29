"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { GardenChannel, GardenRoot } from "@/components/IdeaGarden";

// Same heavy Three.js scene as /graph, loaded only in the browser.
const IdeaGarden = dynamic(() => import("@/components/IdeaGarden"), {
  ssr: false,
  loading: () => <Placeholder label="Growing garden…" />,
});

function Placeholder({ label }: { label: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center text-sm text-neutral-500">
      {label}
    </div>
  );
}

/**
 * The real Garden (the /graph scene) as a living preview on the homepage.
 *
 * The WebGL scene only mounts once the card scrolls near the viewport, so the
 * top of the homepage stays fast. It drifts on its own and can be dragged to
 * rotate (IdeaGarden's `preview` mode turns off wheel zoom so the page still
 * scrolls); the "Enter the garden" link below opens the full Garden.
 */
export default function HomeGarden({
  gardens,
  roots,
}: {
  gardens: GardenChannel[];
  roots: GardenRoot[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative h-full w-full">
      {gardens.length === 0 ? (
        <Placeholder label="No channels with blocks yet." />
      ) : visible ? (
        <IdeaGarden gardens={gardens} roots={roots} preview />
      ) : (
        <Placeholder label="Garden" />
      )}

    </div>
  );
}
