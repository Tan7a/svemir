/**
 * The bare "/" is the archive summary homepage. Blocks and Channels live at
 * /?view=blocks and /?view=channels. Any of these params means the visitor is
 * in the Blocks/Channels browser, not on the summary.
 */
const BROWSE_PARAMS = ["view", "order", "facet", "filterKind", "filterTheme", "filterSource"];

export function isHomeSummary(get: (key: string) => string | null | undefined): boolean {
  return BROWSE_PARAMS.every((k) => !(get(k) ?? "").trim());
}

/** The homepage's "Just added" grid: cards per row at each screen size. */
export const HOME_BLOCK_COLUMNS = { phone: 2, tablet: 3, desktop: 6 };

/** Rows shown before "See more" is clicked. */
export const HOME_BLOCK_ROWS = 7;

/** Blocks the homepage needs for that on the widest layout. */
export const HOME_BLOCK_COUNT = HOME_BLOCK_ROWS * HOME_BLOCK_COLUMNS.desktop;
