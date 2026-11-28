/**
 * The bare "/" is the archive summary homepage. Blocks and Channels live at
 * /?view=blocks and /?view=channels. Any of these params means the visitor is
 * in the Blocks/Channels browser, not on the summary.
 */
const BROWSE_PARAMS = ["view", "order", "facet", "filterKind", "filterTheme", "filterSource"];

export function isHomeSummary(get: (key: string) => string | null | undefined): boolean {
  return BROWSE_PARAMS.every((k) => !(get(k) ?? "").trim());
}
