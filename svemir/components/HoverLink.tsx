"use client";

import { useState, type ComponentProps } from "react";
import Link from "next/link";

/**
 * A Link that prefetches (loads the next page ahead of the click) only once
 * the pointer, finger or keyboard reaches it. A normal Link prefetches as soon
 * as it scrolls into view, which on a grid of hundreds of cards means hundreds
 * of background requests fighting the images for bandwidth.
 */
export default function HoverLink({
  onMouseEnter,
  onTouchStart,
  onFocus,
  ...props
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [near, setNear] = useState(false);
  return (
    <Link
      {...props}
      prefetch={near ? null : false}
      onMouseEnter={(e) => {
        setNear(true);
        onMouseEnter?.(e);
      }}
      onTouchStart={(e) => {
        setNear(true);
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        setNear(true);
        onFocus?.(e);
      }}
    />
  );
}
