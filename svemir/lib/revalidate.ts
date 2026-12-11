import { revalidatePath, revalidateTag } from "next/cache";

/** Tag on the homepage's cached data (loadHomeData in app/page.tsx). */
export const HOME_TAG = "home";

/**
 * Throw away the homepage's cached copy so the next visit rebuilds it. The tag
 * is what the cache entry is really filed under; expire: 0 means "gone now",
 * not "serve the old one while fetching" (the default), so a just-saved block
 * is there on the very next load.
 */
export function revalidateHome(): void {
  revalidatePath("/");
  revalidateTag(HOME_TAG, { expire: 0 });
}
