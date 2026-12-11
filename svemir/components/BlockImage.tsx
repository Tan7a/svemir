"use client";

import { useState } from "react";
import Image from "next/image";
import { thumbUrl } from "@/lib/thumb-url";

/**
 * A block's image for grids, strips and rows: the light thumbnail, or the
 * original when there is no thumbnail (yet). Fills its parent, which must be
 * positioned. The block's own page shows the full image instead.
 */
export default function BlockImage({
  src,
  alt,
  sizes,
  className,
  eager = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  /** Load straight away: for images visible as soon as the page opens. */
  eager?: boolean;
}) {
  // Remembers WHICH image's thumbnail is missing, so a changed image gets a
  // fresh try without an effect to reset anything.
  const [missingFor, setMissingFor] = useState<string | null>(null);
  const thumb = missingFor === src ? null : thumbUrl(src);

  return (
    <Image
      src={thumb ?? src}
      alt={alt}
      fill
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className={className}
      onError={thumb ? () => setMissingFor(src) : undefined}
    />
  );
}
