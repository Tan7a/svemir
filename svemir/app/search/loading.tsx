import TopBar from "@/components/TopBar";

/** Instant skeleton while /search results load (flat grey shapes, no shimmer glow). */
export default function SearchLoading() {
  return (
    <>
      <TopBar />
      <div className="px-5 pt-4 sm:px-8" aria-busy="true" aria-label="Loading results">
        <div className="h-14 w-48 rounded-md bg-neutral-900" />
        <div className="mt-4 h-10 max-w-3xl border-b border-neutral-800" />
        <div className="mt-4 flex gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-7 w-20 rounded-full bg-neutral-900" />
          ))}
        </div>
        <ul className="mt-8 flex max-w-4xl flex-col gap-5">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="flex animate-pulse gap-4">
              <div className="h-[72px] w-[72px] shrink-0 rounded-md bg-neutral-900" />
              <div className="flex flex-1 flex-col gap-2 pt-1">
                <div className="h-4 w-2/3 rounded bg-neutral-900" />
                <div className="h-3 w-1/3 rounded bg-neutral-900" />
                <div className="h-3 w-5/6 rounded bg-neutral-900" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
