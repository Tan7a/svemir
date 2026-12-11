/**
 * Button atom - the four canonical button treatments in svemir.
 *
 *   primary   - filled light, for the main commit action (Save, Sign in)
 *   secondary - outlined, for secondary actions (Connect, Actions, Cancel, Add)
 *   large     - big outlined, for opening more of a page (See more)
 *   icon      - square icon-only button (close ×, "⋯" trigger)
 *
 * Thin pass-through over <button>; colours use `neutral-*` tokens so it
 * retheme automatically. Every variant gets the shared white `hover-frame`
 * (app/globals.css) on hover. Existing call sites still use inline classes and can
 * migrate to this incrementally.
 */

type Variant = "primary" | "secondary" | "large" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary:
    "hover:hover-frame hover:outline-offset-2 rounded-xl bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-50 disabled:opacity-60",
  secondary:
    "hover:hover-frame rounded-xl border border-neutral-700 px-3 py-1.5 text-xs text-neutral-200 transition-colors hover:bg-neutral-900 disabled:opacity-50",
  large:
    "hover:hover-frame h-[52px] w-56 rounded-xl border border-neutral-700 text-base text-neutral-100 transition-colors hover:bg-neutral-900 disabled:opacity-50",
  icon: "hover:hover-frame flex h-7 w-7 items-center justify-center rounded-xl text-neutral-400 transition-colors hover:bg-neutral-900 hover:text-neutral-100",
};

export default function Button({
  variant = "secondary",
  className = "",
  type = "button",
  children,
  ...rest
}: {
  variant?: Variant;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={`${VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}
