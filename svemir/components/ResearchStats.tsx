import Link from "next/link";
import type { ResearchStats } from "@/lib/research";
import { FACET_DIMENSION_BY_KEY } from "@/lib/constants";

/**
 * Overview of the Research library, shown above the theme directory on
 * /facets. Server component: everything is computed in lib/research.ts and
 * drawn with plain flat divs (no chart library, no shadows). Bars use the
 * neutral ramp, so every theme in globals.css re-colours them for free.
 *
 * Chart anatomy follows the dataviz rules: single series (no legend), bars
 * capped at 24px thick with a 4px rounded data-end and a square baseline,
 * values printed at bar tips, text in text tokens never the bar colour.
 */
export default function ResearchStatsView({ stats }: { stats: ResearchStats }) {
  const span =
    stats.yearMin !== null && stats.yearMax !== null
      ? stats.yearMin === stats.yearMax
        ? String(stats.yearMin)
        : `${stats.yearMin}–${stats.yearMax}`
      : "n/a";

  // One shared scale for every theme panel so bar lengths compare across
  // dimensions (all are "papers out of the library").
  const themeMax = Math.max(
    1,
    ...stats.byDimension.flatMap((g) => g.top.map((t) => t.count))
  );
  const sourceMax = Math.max(1, ...stats.topSources.map((s) => s.count));
  const pairMax = Math.max(1, ...stats.topPairs.map((p) => p.count));

  return (
    <section aria-labelledby="overview-heading" className="flex flex-col gap-10">
      <h2 id="overview-heading" className="sr-only">
        Overview
      </h2>

      {/* Headline numbers */}
      <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4">
        <Stat label="Papers" value={stats.paperCount.toLocaleString()} />
        <Stat label="Themes" value={stats.themeCount.toLocaleString()} />
        <Stat label="Sources" value={stats.sourceCount.toLocaleString()} />
        <Stat label="Published" value={span} />
      </dl>

      <YearChart stats={stats} />

      <div className="grid grid-cols-1 gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
        {stats.byDimension.map((g) => (
          <Panel
            key={g.key}
            title={g.label}
            meta={`top ${g.top.length} of ${g.themeCount}`}
          >
            <ul className="flex flex-col gap-1">
              {g.top.map((t) => (
                <li key={t.slug}>
                  <BarRow
                    href={`/facet/${t.slug}`}
                    label={t.value}
                    count={t.count}
                    max={themeMax}
                  />
                </li>
              ))}
            </ul>
          </Panel>
        ))}

        {stats.topSources.length > 0 && (
          <Panel title="Top sources" meta="where the papers are published">
            <ul className="flex flex-col gap-1">
              {stats.topSources.map((s) => (
                <li key={s.name}>
                  <BarRow label={s.name} count={s.count} max={sourceMax} />
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>

      {stats.topPairs.length > 0 && (
        <Panel
          title="Themes that appear together"
          meta="pairs of themes found on the same paper"
        >
          <ol className="grid grid-cols-1 gap-x-10 gap-y-1 lg:grid-cols-2">
            {stats.topPairs.map((p) => (
              <li
                key={`${p.a.slug}|${p.b.slug}`}
                className="rounded-lg px-2 py-1.5 transition-colors hover:hover-frame hover:bg-neutral-900"
              >
                <div className="flex flex-wrap items-baseline gap-x-1.5 text-sm">
                  <ThemeLink theme={p.a} />
                  <span className="text-neutral-600" aria-label="and">
                    +
                  </span>
                  <ThemeLink theme={p.b} />
                </div>
                <Bar count={p.count} max={pairMax} unit="papers" />
              </li>
            ))}
          </ol>
        </Panel>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-t border-neutral-800 pt-3">
      <dt className="text-xs text-neutral-500">{label}</dt>
      <dd className="whitespace-nowrap text-[28px] font-semibold leading-tight text-neutral-100 sm:text-4xl">
        {value}
      </dd>
    </div>
  );
}

function Panel({
  title,
  meta,
  children,
}: {
  title: string;
  meta?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <header className="flex flex-wrap items-baseline gap-x-2 px-2">
        <h3 className="text-base font-semibold text-neutral-100">{title}</h3>
        {meta && <span className="text-xs text-neutral-500">{meta}</span>}
      </header>
      {children}
    </section>
  );
}

/** Thin horizontal bar with its value at the tip. */
function Bar({ count, max, unit }: { count: number; max: number; unit: string }) {
  const pct = Math.max(2, (count / max) * 100);
  return (
    <div className="mt-1.5 flex items-center gap-2">
      <div className="h-2 min-w-0 flex-1">
        <div
          className="h-2 rounded-r-[4px] bg-neutral-400"
          style={{ width: `${pct}%` }}
          aria-hidden
        />
      </div>
      <span className="w-8 shrink-0 text-right text-xs tabular-nums text-neutral-400">
        {count}
        <span className="sr-only"> {unit}</span>
      </span>
    </div>
  );
}

function BarRow({
  label,
  count,
  max,
  href,
}: {
  label: string;
  count: number;
  max: number;
  href?: string;
}) {
  const body = (
    <>
      <span className="block truncate text-sm text-neutral-200">{label}</span>
      <Bar count={count} max={max} unit="papers" />
    </>
  );
  const row =
    "block rounded-lg px-2 py-1.5 transition-colors hover:hover-frame hover:bg-neutral-900";
  return href ? (
    <Link href={href} className={row}>
      {body}
    </Link>
  ) : (
    <div className={row}>{body}</div>
  );
}

function ThemeLink({ theme }: { theme: { slug: string; value: string; dimension: string } }) {
  const dim = FACET_DIMENSION_BY_KEY[theme.dimension];
  return (
    <Link
      href={`/facet/${theme.slug}`}
      title={dim ? `${dim.label} theme` : undefined}
      className="text-neutral-200 underline decoration-neutral-700 underline-offset-2 hover:text-neutral-100 hover:decoration-neutral-400"
    >
      {theme.value}
    </Link>
  );
}

/**
 * Papers per published year as columns. Each column's full-height slot is the
 * hover/focus target (bigger than the mark) and carries a CSS-only tooltip,
 * so this stays a server component. Only decade ticks and the peak are
 * labelled; every value is still reachable by hover, focus and screen reader.
 */
function YearChart({ stats }: { stats: ResearchStats }) {
  if (stats.years.length === 0) return null;
  const max = Math.max(1, ...stats.years.map((y) => y.count));
  const peak = stats.years.find((y) => y.count === max);

  return (
    <Panel
      title="Papers per year"
      meta={
        stats.undated > 0
          ? `by year published, ${stats.undated} without a year`
          : "by year published"
      }
    >
      <div className="px-2">
        <div
          role="list"
          aria-label="Papers per published year"
          className="relative flex h-40 items-end gap-[2px] border-b border-neutral-800 pt-5"
        >
          {stats.years.map((y, i) => {
            const isPeak = y === peak;
            // Edge columns anchor their tooltip inward so it never spills
            // past the page gutter.
            const n = stats.years.length;
            const tipPos =
              i < 3
                ? "left-0"
                : i > n - 4
                  ? "right-0"
                  : "left-1/2 -translate-x-1/2";
            const h = y.count === 0 ? 0 : Math.max(3, (y.count / max) * 100);
            return (
              <div
                key={y.year}
                role="listitem"
                tabIndex={0}
                aria-label={`${y.year}: ${y.count} paper${y.count === 1 ? "" : "s"}`}
                className="group relative flex h-full min-w-0 flex-1 items-end justify-center outline-none"
              >
                <div
                  className="w-full max-w-6 rounded-t-[4px] bg-neutral-400 transition-colors group-hover:bg-neutral-200 group-focus-visible:bg-neutral-200"
                  style={{ height: `${h}%` }}
                />
                {isPeak && (
                  <span
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 text-xs tabular-nums text-neutral-300"
                    style={{ bottom: `calc(${h}% + 4px)` }}
                    aria-hidden
                  >
                    {y.count}
                  </span>
                )}
                <span
                  className={`pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap ${tipPos} rounded-md border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-400 group-hover:block group-focus-visible:block`}
                  aria-hidden
                >
                  <span className="font-semibold text-neutral-100">{y.count}</span>{" "}
                  in {y.year}
                </span>
                {y.year % 10 === 0 && (
                  <span
                    className="pointer-events-none absolute left-1/2 top-full mt-1.5 -translate-x-1/2 text-[11px] tabular-nums text-neutral-500"
                    aria-hidden
                  >
                    {y.year}
                  </span>
                )}
              </div>
            );
          })}
        </div>
        {/* Room for the decade ticks hanging below the baseline. */}
        <div className="h-6" aria-hidden />
      </div>
    </Panel>
  );
}
