import { Suspense } from "react";
import { notFound } from "next/navigation";
import BlockDetail from "@/components/BlockDetail";
import Modal from "@/components/Modal";
import { getBlockWithChannels } from "@/lib/queries";

/**
 * Intercepted route. When the user navigates to /block/[id] from within the
 * app (e.g. clicking a BlockCard), this renders as a right-side panel layered
 * over whichever view they were on.
 *
 * On hard navigation (refresh, direct URL, share link), `(.)block` is NOT
 * matched and the full-page route renders instead.
 *
 * The panel is mounted ONCE here, synchronously, so it slides in a single time.
 * The data fetch happens inside a Suspense boundary, so only the inner content
 * swaps from skeleton → loaded - no second panel, no replayed animation. (Using
 * a segment-level loading.tsx would instead mount its own <Modal>, causing the
 * "double open" glitch.)
 */
export default function InterceptedBlockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    // size="fixed": full height from the first frame, so nothing resizes
    // while the block, its image and suggested connections load.
    <Modal size="fixed">
      <Suspense fallback={<BlockDetailSkeleton />}>
        <BlockDetailContent params={params} />
      </Suspense>
    </Modal>
  );
}

async function BlockDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const block = await getBlockWithChannels(id);
  if (!block) notFound();
  return <BlockDetail block={block} inModal />;
}

/**
 * Skeleton with the SAME two-column grid as BlockDetail (title + image left,
 * details + connections right), so swapping in the real content doesn't move
 * anything around.
 */
function BlockDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 px-8 py-8 md:grid-cols-[minmax(0,1fr)_24rem] md:gap-x-[76px]">
      <div className="flex min-w-0 flex-col gap-4 pr-10">
        <div className="h-8 w-3/4 animate-pulse rounded-xl bg-neutral-900" />
        <div className="h-4 w-full animate-pulse rounded bg-neutral-900" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-neutral-900" />
        <div className="mt-2 h-[50vh] w-full animate-pulse rounded-xl bg-neutral-900" />
      </div>
      <div className="flex flex-col gap-4">
        <div className="h-3 w-full animate-pulse rounded bg-neutral-900" />
        <div className="h-3 w-full animate-pulse rounded bg-neutral-900" />
        <div className="mt-4 h-3 w-1/3 animate-pulse rounded bg-neutral-900" />
        <div className="flex gap-1.5">
          <div className="h-6 w-24 animate-pulse rounded-full bg-neutral-900" />
          <div className="h-6 w-20 animate-pulse rounded-full bg-neutral-900" />
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-neutral-900" />
          ))}
        </div>
      </div>
    </div>
  );
}
