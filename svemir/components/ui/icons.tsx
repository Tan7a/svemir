/**
 * Icon set for svemir.
 *
 * Where Flero ships an equivalent, the icon is ported from the Flero icon
 * library (~/Desktop/flero/flero icons) with its hardcoded colours swapped for
 * `currentColor` so it inherits text colour and re-themes. Icons Flero doesn't
 * have (external link, refresh, upload, connect/unlink, star) keep svemir's own
 * thin-stroke art. Each icon renders at `size` px (default 16) and forwards a
 * className. No Material Design icons.
 */

type IconProps = { size?: number; className?: string };

/* ---- Flero-ported icons (recolored to currentColor) --------------------- */

/** Flero `view.svg` - used for the search field and "view". */
export function IconEye({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className={className} aria-hidden>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16 8.26666C21.3787 8.26666 26.248 11.2667 28.864 16C26.248 20.7333 21.3787 23.7333 16 23.7333C10.6213 23.7333 5.75201 20.7333 3.13601 16C5.75201 11.2667 10.6213 8.26666 16 8.26666ZM16 25.3333C22.4107 25.3333 27.9627 21.536 30.6667 16C27.9627 10.464 22.4107 6.66666 16 6.66666C9.58934 6.66666 4.03734 10.464 1.33334 16C4.03734 21.536 9.58934 25.3333 16 25.3333ZM16 12.2667C16.9902 12.2667 17.9397 12.66 18.6399 13.3601C19.34 14.0603 19.7333 15.0099 19.7333 16C19.7333 16.9901 19.34 17.9397 18.6399 18.6399C17.9397 19.34 16.9902 19.7333 16 19.7333C15.0099 19.7333 14.0603 19.34 13.3601 18.6399C12.66 17.9397 12.2667 16.9901 12.2667 16C12.2667 15.0099 12.66 14.0603 13.3601 13.3601C14.0603 12.66 15.0099 12.2667 16 12.2667ZM16 10.6667C14.5855 10.6667 13.229 11.2286 12.2288 12.2288C11.2286 13.2289 10.6667 14.5855 10.6667 16C10.6667 17.4145 11.2286 18.771 12.2288 19.7712C13.229 20.7714 14.5855 21.3333 16 21.3333C17.4145 21.3333 18.7711 20.7714 19.7712 19.7712C20.7714 18.771 21.3333 17.4145 21.3333 16C21.3333 14.5855 20.7714 13.2289 19.7712 12.2288C18.7711 11.2286 17.4145 10.6667 16 10.6667Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** svemir's own thin-stroke magnifier - the search button and panel. */
export function IconSearch({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
      <circle cx="8.75" cy="8.75" r="5.25" />
      <path d="M12.75 12.75L16.5 16.5" strokeLinecap="round" />
    </svg>
  );
}

/** svemir's own thin-stroke tag - the Garden's show/hide labels toggle. */
export function IconTag({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
      <path d="M3.5 3.5H10L16.5 10L10 16.5L3.5 10V3.5Z" strokeLinejoin="round" />
      <circle cx="7.25" cy="7.25" r="1.25" />
    </svg>
  );
}

/** svemir's own thin-stroke padlock - private channels. */
export function IconLock({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
      <rect x="4" y="9" width="12" height="8.5" rx="1.5" strokeLinejoin="round" />
      <path d="M6.75 9V6.25C6.75 4.45507 8.20507 3 10 3C11.7949 3 13.25 4.45507 13.25 6.25V9" strokeLinecap="round" />
    </svg>
  );
}

/** Flero `edit.svg` - pencil in a frame. */
export function IconEdit({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className={className} aria-hidden>
      <path d="M2.5 17.5H5.71418L17.5 5.71418L14.2854 2.5L2.5 14.2858V17.5Z" strokeLinejoin="round" />
      <path d="M11.4375 6.14954L13.9375 8.64954" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Flero `delete.svg` - filled trash can. */
export function IconTrash({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
      <path
        d="M6.32812 3.23437H6.1875C6.26484 3.23437 6.32812 3.17109 6.32812 3.09375V3.23437ZM6.32812 3.23437L11.6719 3.23437V3.09375C11.6719 3.17109 11.7352 3.23437 11.8125 3.23437H11.6719V4.5H12.9375V3.09375C12.9375 2.47324 12.433 1.96875 11.8125 1.96875L6.1875 1.96875C5.56699 1.96875 5.0625 2.47324 5.0625 3.09375V4.5H6.32812V3.23437ZM15.1875 4.5L2.8125 4.5C2.50137 4.5 2.25 4.75137 2.25 5.0625V5.625C2.25 5.70234 2.31328 5.76562 2.39063 5.76562H3.45234L3.88652 14.959C3.91465 15.5584 4.41035 16.0312 5.00977 16.0312H12.9902C13.5914 16.0312 14.0854 15.5602 14.1135 14.959L14.5477 5.76562H15.6094C15.6867 5.76562 15.75 5.70234 15.75 5.625V5.0625C15.75 4.75137 15.4986 4.5 15.1875 4.5ZM12.8549 14.7656L5.14512 14.7656L4.71973 5.76562L13.2803 5.76562L12.8549 14.7656Z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Flero `copy.svg` - overlapping sheets. */
export function IconCopy({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.0944" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M13.7434 5.46411H7.71036C7.52009 5.4646 7.33177 5.5026 7.15619 5.57594C6.98062 5.64928 6.82122 5.75652 6.68713 5.89152C6.55303 6.02652 6.44687 6.18663 6.37471 6.3627C6.30256 6.53877 6.26582 6.72733 6.26661 6.91761V14.4836C6.26661 15.2861 6.91311 15.9371 7.71036 15.9371H13.7434C13.9336 15.9366 14.122 15.8986 14.2975 15.8253C14.4731 15.7519 14.6325 15.6447 14.7666 15.5097C14.9007 15.3747 15.0069 15.2146 15.079 15.0385C15.1512 14.8625 15.1879 14.6739 15.1871 14.4836V6.91761C15.1871 6.11511 14.5406 5.46411 13.7434 5.46411Z" />
      <path d="M11.7335 5.46413V3.51563C11.7335 3.13013 11.5812 2.76038 11.3105 2.48813C11.1768 2.35335 11.0178 2.24633 10.8426 2.17322C10.6675 2.10011 10.4796 2.06236 10.2897 2.06213H4.25674C3.87424 2.06213 3.50674 2.21513 3.23674 2.48813C2.96578 2.76152 2.81352 3.13072 2.81299 3.51563V11.0816C2.81299 11.4671 2.96524 11.8369 3.23599 12.1091C3.50674 12.3814 3.87349 12.5351 4.25674 12.5351H6.27049" />
    </svg>
  );
}

/** Flero `Workflow_export.svg` - tray with an up arrow. */
export function IconDownload({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M1 13.004V14C1 14.7956 1.31607 15.5587 1.87868 16.1213C2.44129 16.6839 3.20435 17 4 17H14C14.7956 17 15.5587 16.6839 16.1213 16.1213C16.6839 15.5587 17 14.7956 17 14V13M9 12.5V1.5M5.5 5L9 1.5L12.5 5" />
    </svg>
  );
}

/** Flero `Workflow_information.svg` - i-in-a-circle. */
export function IconInfo({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.125" strokeMiterlimit="10" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M8.8725 10.5V10.0342C8.87214 9.7273 8.95264 9.42567 9.10589 9.15971C9.25914 8.89375 9.47975 8.67286 9.7455 8.51925C10.59 8.02425 10.881 6.9765 10.386 6.132C9.891 5.2875 8.84325 4.9965 7.99875 5.4915C7.47375 5.8125 7.125 6.36525 7.125 7.00575M9 12.75H8.994M16.5 9C16.5 4.85775 13.1422 1.5 9 1.5C4.85775 1.5 1.5 4.85775 1.5 9C1.5 13.1422 4.85775 16.5 9 16.5C13.1422 16.5 16.5 13.1422 16.5 9Z" />
    </svg>
  );
}

/** Flero `Workflow_share.svg` - three linked nodes. */
export function IconShare({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.0944" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M10.3806 5.20185L6.92786 7.61878M10.3806 12.7979L6.92786 10.381M6.92786 8.99989C6.92786 9.45775 6.74597 9.89686 6.42221 10.2206C6.09846 10.5444 5.65934 10.7263 5.20148 10.7263C4.74361 10.7263 4.3045 10.5444 3.98074 10.2206C3.65698 9.89686 3.4751 9.45775 3.4751 8.99989C3.4751 8.54202 3.65698 8.10291 3.98074 7.77915C4.3045 7.45539 4.74361 7.2735 5.20148 7.2735C5.65934 7.2735 6.09846 7.45539 6.42221 7.77915C6.74597 8.10291 6.92786 8.54202 6.92786 8.99989ZM13.8334 13.4885C13.8334 13.9463 13.6515 14.3855 13.3277 14.7092C13.004 15.033 12.5649 15.2149 12.107 15.2149C11.6491 15.2149 11.21 15.033 10.8863 14.7092C10.5625 14.3855 10.3806 13.9463 10.3806 13.4885C10.3806 13.0306 10.5625 12.5915 10.8863 12.2677C11.21 11.944 11.6491 11.7621 12.107 11.7621C12.5649 11.7621 13.004 11.944 13.3277 12.2677C13.6515 12.5915 13.8334 13.0306 13.8334 13.4885ZM13.8334 4.51129C13.8334 4.96916 13.6515 5.40827 13.3277 5.73203C13.004 6.05579 12.5649 6.23768 12.107 6.23768C11.6491 6.23768 11.21 6.05579 10.8863 5.73203C10.5625 5.40827 10.3806 4.96916 10.3806 4.51129C10.3806 4.05343 10.5625 3.61432 10.8863 3.29056C11.21 2.9668 11.6491 2.78491 12.107 2.78491C12.5649 2.78491 13.004 2.9668 13.3277 3.29056C13.6515 3.61432 13.8334 4.05343 13.8334 4.51129Z" />
    </svg>
  );
}

/** Flero `New_folder.svg` - folder. */
export function IconFolder({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12.9998 7.66663L9.6665 7.66663" />
      <path d="M2.33325 5.63331C2.33325 5.04465 2.33325 4.75065 2.37992 4.50531C2.4794 3.97854 2.73534 3.49398 3.11435 3.11485C3.49336 2.73572 3.97784 2.47963 4.50459 2.37998C4.75059 2.33331 5.04525 2.33331 5.63325 2.33331C5.89059 2.33331 6.01992 2.33331 6.14392 2.34465C6.67795 2.3948 7.18444 2.60483 7.59725 2.94731C7.69325 3.02665 7.78392 3.11731 7.96659 3.29998L8.33325 3.66665C8.87725 4.21065 9.14925 4.48265 9.47459 4.66331C9.6534 4.76298 9.84309 4.84172 10.0399 4.89798C10.3986 4.99998 10.7833 4.99998 11.5519 4.99998H11.8013C13.5559 4.99998 14.4339 4.99998 15.0039 5.51331C15.0568 5.55998 15.1066 5.60976 15.1533 5.66265C15.6666 6.23265 15.6666 7.11065 15.6666 8.86531V10.3333C15.6666 12.8473 15.6666 14.1046 14.8853 14.8853C14.1039 15.666 12.8473 15.6666 10.3333 15.6666L7.66659 15.6666C5.15259 15.6666 3.89525 15.6666 3.11459 14.8853C2.33392 14.104 2.33325 12.8473 2.33325 10.3333L2.33325 5.63331Z" />
    </svg>
  );
}

/** Flero `Toolbar_Zoomin.svg` - plus. */
export function IconPlus({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className={className} aria-hidden>
      <path d="M10 4V16M16 10H4" />
    </svg>
  );
}

/** Send - a filled right-pointing triangle, for the guestbook Submit button. */
export function IconSend({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden>
      <path d="M3.2 2.4 13 8 3.2 13.6a.6.6 0 0 1-.9-.6l1-4.4a.6.6 0 0 1 0-.2l-1-4.4a.6.6 0 0 1 .9-.6Z" />
    </svg>
  );
}

/* ---- svemir originals (no Flero equivalent) ----------------------------- */

const s24 = {
  fill: "none" as const,
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function IconExternal({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M15 3h6v6" />
      <path d="M10 14L21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

export function IconRefresh({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
      <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
    </svg>
  );
}

export function IconStar({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export function IconUpload({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

export function IconConnect({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

export function IconUnlink({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M18.84 12.25l1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M5.16 11.75l-1.72 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      <line x1="2" y1="2" x2="22" y2="22" />
    </svg>
  );
}

/* ---- More Flero icons (recolored to currentColor) - ready for later use -- */

export function IconArchive({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.125" strokeLinecap="round" className={className} aria-hidden>
      <path d="M6.75 9C6.75 8.6505 6.75 8.47575 6.807 8.33775C6.88328 8.15435 7.0292 8.00869 7.21275 7.93275C7.35075 7.875 7.5255 7.875 7.875 7.875L10.125 7.875C10.4745 7.875 10.6493 7.875 10.7873 7.932C10.9707 8.00828 11.1163 8.1542 11.1923 8.33775C11.25 8.47575 11.25 8.6505 11.25 9C11.25 9.3495 11.25 9.52425 11.193 9.66225C11.1167 9.84565 10.9708 9.99131 10.7873 10.0673C10.6493 10.125 10.4745 10.125 10.125 10.125H7.875C7.5255 10.125 7.35075 10.125 7.21275 10.068C7.02935 9.99172 6.88369 9.8458 6.80775 9.66225C6.75 9.52425 6.75 9.3495 6.75 9Z" />
      <path d="M15.375 5.25V9.75C15.375 12.5782 15.375 13.9927 14.496 14.871C13.617 15.7492 12.2032 15.75 9.375 15.75H8.625C5.79675 15.75 4.38225 15.75 3.504 14.871C2.62575 13.992 2.625 12.5782 2.625 9.75L2.625 5.25" />
      <path d="M1.5 3.75C1.5 3.04275 1.5 2.6895 1.71975 2.46975C1.9395 2.25 2.29275 2.25 3 2.25L15 2.25C15.7073 2.25 16.0605 2.25 16.2803 2.46975C16.5 2.6895 16.5 3.04275 16.5 3.75C16.5 4.45725 16.5 4.8105 16.2803 5.03025C16.0605 5.25 15.7073 5.25 15 5.25L3 5.25C2.29275 5.25 1.9395 5.25 1.71975 5.03025C1.5 4.8105 1.5 4.45725 1.5 3.75Z" />
    </svg>
  );
}

export function IconDuplicate({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.125" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M14.3086 4.5L6.50391 4.5C5.39718 4.5 4.5 5.39718 4.5 6.50391L4.5 14.3086C4.5 15.4153 5.39718 16.3125 6.50391 16.3125H14.3086C15.4153 16.3125 16.3125 15.4153 16.3125 14.3086V6.50391C16.3125 5.39718 15.4153 4.5 14.3086 4.5Z" />
      <path d="M13.4824 4.5L13.5 3.65625C13.4985 3.13456 13.2906 2.63466 12.9217 2.26577C12.5528 1.89688 12.0529 1.68898 11.5312 1.6875L3.9375 1.6875C3.3413 1.68926 2.77003 1.92688 2.34846 2.34846C1.92688 2.77003 1.68926 3.3413 1.6875 3.9375L1.6875 11.5312C1.68898 12.0529 1.89688 12.5528 2.26577 12.9217C2.63466 13.2906 3.13456 13.4985 3.65625 13.5H4.5M10.4063 7.59375V13.2187M13.2188 10.4062H7.59375" />
    </svg>
  );
}

export function IconPin({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M0.799986 9.00007L5.71137 8.99954M5.71668 8.99954L5.71668 6.05091C5.71615 5.03957 7.30873 4.46522 8.04377 5.11328C8.70827 5.69824 9.92803 7.3709 10.89 7.3709L13.5311 7.3709C14.186 7.37037 14.7111 6.42956 15.094 6.00424C15.602 5.43466 17.1246 5.62611 17.1246 6.5351L17.1241 11.4645C17.1251 12.3756 15.6026 12.5618 15.094 11.9959C14.7111 11.5706 14.1855 10.6292 13.5306 10.6287H10.8895C9.92803 10.6292 8.70827 12.3008 8.0443 12.8863C7.30873 13.5349 5.71615 12.9606 5.71615 11.9476L5.71668 8.99954Z" />
    </svg>
  );
}

export function IconBell({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M12.7737 14.625C12.7737 14.9697 12.7058 15.3111 12.5739 15.6295C12.442 15.948 12.2486 16.2374 12.0049 16.4812C11.7611 16.7249 11.4717 16.9183 11.1533 17.0502C10.8348 17.1821 10.4934 17.25 10.1487 17.25C9.804 17.25 9.46265 17.1821 9.14417 17.0502C8.82569 16.9183 8.53632 16.7249 8.29256 16.4812C8.04881 16.2374 7.85545 15.948 7.72353 15.6295C7.59161 15.3111 7.52372 14.9697 7.52372 14.625M15.572 14.625H4.72622C4.46385 14.6249 4.2074 14.547 3.9893 14.4012C3.77119 14.2553 3.60123 14.0481 3.50089 13.8057C3.40054 13.5632 3.37433 13.2965 3.42557 13.0392C3.4768 12.7819 3.60317 12.5455 3.78872 12.36L4.24022 11.9077C4.66193 11.4858 4.89879 10.9136 4.89872 10.317V8.25C4.89872 6.85761 5.45184 5.52226 6.43641 4.53769C7.42097 3.55312 8.75633 3 10.1487 3C11.5411 3 12.8765 3.55312 13.861 4.53769C14.8456 5.52226 15.3987 6.85761 15.3987 8.25V10.317C15.3988 10.9137 15.636 11.4859 16.058 11.9077L16.5102 12.36C16.6954 12.5456 16.8214 12.782 16.8725 13.0392C16.9235 13.2964 16.8972 13.5629 16.7969 13.8052C16.6967 14.0475 16.5269 14.2546 16.309 14.4005C16.0911 14.5464 15.8342 14.6245 15.572 14.625Z" />
    </svg>
  );
}

export function IconSort({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
      <path fillRule="evenodd" clipRule="evenodd" d="M2.9127 10.8521L2.2158 12.5718C2.18084 12.6498 2.13094 12.7117 2.0661 12.7574C2.00069 12.8031 1.92204 12.8259 1.83013 12.8259C1.67733 12.8259 1.55893 12.7674 1.47491 12.6503C1.39034 12.5328 1.37737 12.4043 1.43601 12.265L4.25069 5.4274C4.28452 5.34937 4.33526 5.28751 4.40292 5.24181C4.47059 5.19611 4.54811 5.17326 4.63551 5.17326H4.93998C5.02456 5.17326 5.09983 5.19527 5.1658 5.2393C5.2312 5.28333 5.28279 5.34603 5.32057 5.4274L8.09043 12.2424C8.14568 12.389 8.12961 12.5227 8.04222 12.6437C7.95539 12.7652 7.83585 12.8259 7.68362 12.8259C7.59284 12.8259 7.50939 12.8003 7.43327 12.749C7.35772 12.6988 7.30246 12.6292 7.2675 12.54L6.62473 10.8513L2.9127 10.8521ZM3.19349 10.1056H6.30334L4.80043 6.26339H4.70571L3.19349 10.1056ZM11.9665 12.061H16.0126C16.1203 12.061 16.2119 12.0992 16.2875 12.1755C16.3631 12.2519 16.4006 12.341 16.4 12.443C16.3994 12.545 16.3619 12.6342 16.2875 12.7105C16.2131 12.7869 16.1215 12.8253 16.0126 12.8259H11.1724C11.1081 12.8259 11.0537 12.8044 11.0091 12.7615C10.964 12.7181 10.9415 12.6657 10.9415 12.6044V12.2533C10.9415 12.1819 10.9527 12.1134 10.9753 12.0476C10.9979 11.9813 11.0283 11.9186 11.0666 11.8595L15.3428 5.93819H11.498C11.3903 5.93819 11.2989 5.90001 11.224 5.82366C11.149 5.74731 11.1112 5.65813 11.1106 5.55614C11.1101 5.45415 11.1478 5.36498 11.224 5.28863C11.3001 5.21227 11.3914 5.17382 11.498 5.17326H16.1268C16.1911 5.17326 16.2455 5.19472 16.29 5.23763C16.3351 5.2811 16.3577 5.33349 16.3577 5.3948V5.74591C16.3577 5.81669 16.3464 5.88524 16.3239 5.95157C16.3013 6.01789 16.2709 6.08059 16.2325 6.13966L11.9665 12.061ZM7.40875 2.98715C7.32924 2.98715 7.27512 2.95343 7.24636 2.88599C7.21817 2.81856 7.23424 2.75502 7.29457 2.69539L8.90151 1.10701C8.97368 1.03567 9.05628 1 9.14931 1C9.24235 1 9.32354 1.03623 9.39289 1.10868L10.9981 2.69622C11.0579 2.75586 11.0737 2.81939 11.0455 2.88683C11.0173 2.95371 10.9632 2.98715 10.8831 2.98715H7.40875ZM8.89897 16.8896L7.29372 15.3046C7.23339 15.2455 7.21732 15.1823 7.24551 15.1148C7.27371 15.0474 7.32783 15.0134 7.4079 15.0129H10.8823C10.9618 15.0129 11.0159 15.0469 11.0447 15.1148C11.0728 15.1817 11.0571 15.245 10.9973 15.3046L9.39035 16.893C9.31818 16.9643 9.23558 17 9.14255 17C9.04951 17 8.96776 16.9638 8.89728 16.8913" fill="currentColor" />
    </svg>
  );
}

export function IconGrid({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.00706" strokeMiterlimit="10" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M6.58307 2.95776L4.03186 2.95776C3.74697 2.95776 3.47375 3.07094 3.2723 3.27239C3.07085 3.47384 2.95767 3.74706 2.95767 4.03196L2.95767 6.58316C2.95767 6.86806 3.07085 7.14128 3.2723 7.34273C3.47375 7.54418 3.74697 7.65736 4.03187 7.65736L6.58307 7.65736C6.86797 7.65736 7.14119 7.54418 7.34264 7.34273C7.54409 7.14128 7.65727 6.86806 7.65727 6.58316L7.65727 4.03196C7.65727 3.74706 7.54409 3.47384 7.34264 3.27239C7.14119 3.07094 6.86797 2.95776 6.58307 2.95776ZM13.9681 2.95776L11.4169 2.95776C11.132 2.95776 10.8588 3.07094 10.6574 3.27239C10.4559 3.47384 10.3427 3.74706 10.3427 4.03196L10.3427 6.58316C10.3427 6.86806 10.4559 7.14128 10.6574 7.34273C10.8588 7.54418 11.132 7.65736 11.4169 7.65736L13.9681 7.65736C14.253 7.65736 14.5263 7.54418 14.7277 7.34273C14.9292 7.14128 15.0423 6.86806 15.0423 6.58316L15.0423 4.03196C15.0423 3.74706 14.9292 3.47384 14.7277 3.27239C14.5263 3.07094 14.253 2.95776 13.9681 2.95776ZM6.58307 10.3428L4.03187 10.3428C3.74697 10.3428 3.47375 10.456 3.2723 10.6575C3.07085 10.8589 2.95767 11.1321 2.95767 11.417L2.95767 13.9682C2.95767 14.2531 3.07085 14.5264 3.2723 14.7278C3.47375 14.9293 3.74697 15.0424 4.03187 15.0424L6.58307 15.0424C6.86797 15.0424 7.14119 14.9293 7.34264 14.7278C7.54409 14.5264 7.65727 14.2531 7.65727 13.9682L7.65727 11.417C7.65727 11.1321 7.54409 10.8589 7.34264 10.6575C7.14119 10.456 6.86797 10.3428 6.58307 10.3428ZM13.9681 10.3428L11.4169 10.3428C11.132 10.3428 10.8588 10.456 10.6574 10.6575C10.4559 10.8589 10.3427 11.1321 10.3427 11.417L10.3427 13.9682C10.3427 14.2531 10.4559 14.5264 10.6574 14.7278C10.8588 14.9293 11.132 15.0424 11.4169 15.0424L13.9682 15.0424C14.253 15.0424 14.5263 14.9293 14.7277 14.7278C14.9292 14.5264 15.0423 14.2531 15.0423 13.9682L15.0423 11.417C15.0423 11.1321 14.9292 10.8589 14.7277 10.6575C14.5263 10.456 14.253 10.3428 13.9681 10.3428Z" />
    </svg>
  );
}

export function IconList({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.34274" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M2.95767 4.30042L2.96439 4.30042M2.95767 9.00001L2.96439 9.00001M2.95767 13.6996L2.96439 13.6996M6.31452 4.30041L15.0423 4.30041M6.31453 9.00001L15.0423 9.00001M6.31453 13.6996L15.0423 13.6996" />
    </svg>
  );
}

/** Double chevron - also handy as an expand/collapse or up-down control. */
export function IconExpand({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.125" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M4 11.5455L9 16L14 11.5455M14 6.45455L9 2L4 6.45455" />
    </svg>
  );
}

export function IconUndo({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.375" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M3.45801 7.20825L13.083 7.20825C13.083 7.20825 17.6663 7.20825 17.6663 11.5221C17.6663 16.3749 13.083 16.3749 13.083 16.3749H5.09517" />
      <path d="M6.20833 10.4167L3 7.20833L6.20833 4" />
    </svg>
  );
}

export function IconRedo({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.375" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M16.5417 7.20825L6.91675 7.20825C6.91675 7.20825 2.33341 7.20825 2.33341 11.5221C2.33341 16.3749 6.91675 16.3749 6.91675 16.3749H14.9046" />
      <path d="M13.7917 10.4167L17 7.20833L13.7917 4" />
    </svg>
  );
}

export function IconSave({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.21" strokeLinecap="round" className={className} aria-hidden>
      <path d="M13.3333 17.5V15.8333C13.3333 14.2617 13.3333 13.4767 12.8449 12.9883C12.3566 12.5 11.5716 12.5 9.99992 12.5H9.16659C7.59492 12.5 6.80992 12.5 6.32159 12.9883C5.83325 13.4767 5.83325 14.2617 5.83325 15.8333V17.5" />
      <path d="M5.83325 6.66663L9.99992 6.66663" />
      <path d="M2.5 7.5C2.5 5.14333 2.5 3.96417 3.2325 3.2325C3.96417 2.5 5.14333 2.5 7.5 2.5L13.4767 2.5C13.8167 2.5 13.9875 2.5 14.14 2.56333C14.2925 2.62667 14.4142 2.74667 14.655 2.98833L17.0117 5.345C17.2533 5.58667 17.3733 5.70667 17.4367 5.86C17.5 6.0125 17.5 6.18333 17.5 6.52333V12.5C17.5 14.8567 17.5 16.0358 16.7675 16.7675C16.0358 17.5 14.8567 17.5 12.5 17.5H7.5C5.14333 17.5 3.96417 17.5 3.2325 16.7675C2.5 16.0358 2.5 14.8567 2.5 12.5L2.5 7.5Z" />
    </svg>
  );
}

export function IconHome({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" className={className} aria-hidden>
      <path d="M2 3C2 2.73478 2.10536 2.48043 2.29289 2.29289C2.48043 2.10536 2.73478 2 3 2H7C7.26522 2 7.51957 2.10536 7.70711 2.29289C7.89464 2.48043 8 2.73478 8 3V8C8 8.26522 7.89464 8.51957 7.70711 8.70711C7.51957 8.89464 7.26522 9 7 9H3C2.73478 9 2.48043 8.89464 2.29289 8.70711C2.10536 8.51957 2 8.26522 2 8V3ZM12 3C12 2.73478 12.1054 2.48043 12.2929 2.29289C12.4804 2.10536 12.7348 2 13 2H17C17.2652 2 17.5196 2.10536 17.7071 2.29289C17.8946 2.48043 18 2.73478 18 3V5C18 5.26522 17.8946 5.51957 17.7071 5.70711C17.5196 5.89464 17.2652 6 17 6H13C12.7348 6 12.4804 5.89464 12.2929 5.70711C12.1054 5.51957 12 5.26522 12 5V3ZM2 14C2 13.7348 2.10536 13.4804 2.29289 13.2929C2.48043 13.1054 2.73478 13 3 13H7C7.26522 13 7.51957 13.1054 7.70711 13.2929C7.89464 13.4804 8 13.7348 8 14V17C8 17.2652 7.89464 17.5196 7.70711 17.7071C7.51957 17.8946 7.26522 18 7 18H3C2.73478 18 2.48043 17.8946 2.29289 17.7071C2.10536 17.5196 2 17.2652 2 17V14ZM12 11C12 10.7348 12.1054 10.4804 12.2929 10.2929C12.4804 10.1054 12.7348 10 13 10H17C17.2652 10 17.5196 10.1054 17.7071 10.2929C17.8946 10.4804 18 10.7348 18 11V17C18 17.2652 17.8946 17.5196 17.7071 17.7071C17.5196 17.8946 17.2652 18 17 18H13C12.7348 18 12.4804 17.8946 12.2929 17.7071C12.1054 17.5196 12 17.2652 12 17V11Z" />
    </svg>
  );
}

export function IconLogout({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" className={className} aria-hidden>
      <path d="M9 2.4375C9.14918 2.4375 9.29226 2.49676 9.39775 2.60225C9.50324 2.70774 9.5625 2.85082 9.5625 3C9.5625 3.14918 9.50324 3.29226 9.39775 3.39775C9.29226 3.50324 9.14918 3.5625 9 3.5625C7.55789 3.5625 6.17484 4.13538 5.15511 5.15511C4.13538 6.17484 3.5625 7.55789 3.5625 9C3.5625 10.4421 4.13538 11.8252 5.15511 12.8449C6.17484 13.8646 7.55789 14.4375 9 14.4375C9.14918 14.4375 9.29226 14.4968 9.39775 14.6023C9.50324 14.7077 9.5625 14.8508 9.5625 15C9.5625 15.1492 9.50324 15.2923 9.39775 15.3977C9.29226 15.5032 9.14918 15.5625 9 15.5625C7.25952 15.5625 5.59032 14.8711 4.35961 13.6404C3.1289 12.4097 2.4375 10.7405 2.4375 9C2.4375 7.25952 3.1289 5.59032 4.35961 4.35961C5.59032 3.1289 7.25952 2.4375 9 2.4375Z" fill="currentColor" />
      <path d="M12.3525 7.14763C12.2531 7.041 12.199 6.89996 12.2016 6.75424C12.2042 6.60851 12.2632 6.46947 12.3663 6.36641C12.4693 6.26335 12.6084 6.20432 12.7541 6.20175C12.8998 6.19918 13.0409 6.25327 13.1475 6.35263L15.3975 8.60263C15.5028 8.7081 15.562 8.85107 15.562 9.00013C15.562 9.14919 15.5028 9.29216 15.3975 9.39763L13.1475 11.6476C13.096 11.7029 13.0339 11.7472 12.9649 11.778C12.8959 11.8087 12.8214 11.8252 12.7459 11.8266C12.6704 11.8279 12.5953 11.814 12.5253 11.7857C12.4553 11.7574 12.3916 11.7153 12.3382 11.6619C12.2848 11.6085 12.2427 11.5449 12.2144 11.4748C12.1861 11.4048 12.1722 11.3298 12.1736 11.2542C12.1749 11.1787 12.1914 11.1042 12.2222 11.0352C12.2529 10.9662 12.2972 10.9041 12.3525 10.8526L13.6425 9.56263H7.5C7.35082 9.56263 7.20774 9.50337 7.10225 9.39788C6.99676 9.29239 6.9375 9.14931 6.9375 9.00013C6.9375 8.85095 6.99676 8.70787 7.10225 8.60238C7.20774 8.49689 7.35082 8.43763 7.5 8.43763H13.6425L12.3525 7.14763Z" fill="currentColor" />
    </svg>
  );
}

/** Filled check in a rounded square (Flero form checkmark). */
export function IconCheckSquare({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" className={className} aria-hidden>
      <path d="M7.04162 10.3531L4.72726 8.03818L5.49854 7.2669L7.04162 8.80945L10.1267 5.72382L10.8985 6.49563L7.04162 10.3531Z" fill="currentColor" />
      <path fillRule="evenodd" clipRule="evenodd" d="M2 4.18181C2 3.60316 2.22987 3.04821 2.63904 2.63904C3.04821 2.22987 3.60316 2 4.18181 2H11.8182C12.3968 2 12.9518 2.22987 13.3609 2.63904C13.7701 3.04821 14 3.60316 14 4.18181V11.8182C14 12.3968 13.7701 12.9518 13.3609 13.3609C12.9518 13.7701 12.3968 14 11.8182 14H4.18181C3.60316 14 3.04821 13.7701 2.63904 13.3609C2.22987 12.9518 2 12.3968 2 11.8182V4.18181ZM4.18181 3.09091H11.8182C12.1075 3.09091 12.385 3.20584 12.5896 3.41043C12.7941 3.61501 12.9091 3.89249 12.9091 4.18181V11.8182C12.9091 12.1075 12.7941 12.385 12.5896 12.5896C12.385 12.7941 12.1075 12.9091 11.8182 12.9091H4.18181C3.89249 12.9091 3.61501 12.7941 3.41043 12.5896C3.20584 12.385 3.09091 12.1075 3.09091 11.8182V4.18181C3.09091 3.89249 3.20584 3.61501 3.41043 3.41043C3.61501 3.20584 3.89249 3.09091 4.18181 3.09091Z" fill="currentColor" />
    </svg>
  );
}

/** Hamburger - three lines, for the mobile nav toggle. */
export function IconMenu({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}

/** Close - an X, for dismissing the mobile nav. */
export function IconClose({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M18 6L6 18M6 6l12 12" />
    </svg>
  );
}

/** Chevron-down inside a circle (Flero dropdown marker). */
export function IconDropdownCircle({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d="M5 7.19995L8 10.2L11 7.19995" />
      <path d="M8 1.5C11.5899 1.5 14.5 4.41015 14.5 8C14.5 11.5899 11.5899 14.5 8 14.5C4.41015 14.5 1.5 11.5899 1.5 8C1.5 4.41015 4.41015 1.5 8 1.5Z" />
    </svg>
  );
}

/* ---- Playback + sound (Map and Garden ambient controls) ------------------ */

/** Play - a triangle, for resuming the camera drift. */
export function IconPlay({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M8 5.5v13l10-6.5-10-6.5z" strokeLinejoin="round" />
    </svg>
  );
}

/** Pause - two bars, for holding the camera still. */
export function IconPause({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M9.5 5v14M14.5 5v14" />
    </svg>
  );
}

/** Sound on - speaker with two waves. */
export function IconSoundOn({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M5 9.5h3L12 6v12l-4-3.5H5z" strokeLinejoin="round" />
      <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" />
      <path d="M18 7a7 7 0 0 1 0 10" />
    </svg>
  );
}

/** Sound off - speaker with an X. */
export function IconSoundOff({ size = 16, className = "" }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...s24} className={className} aria-hidden>
      <path d="M5 9.5h3L12 6v12l-4-3.5H5z" strokeLinejoin="round" />
      <path d="M16 10l4 4M20 10l-4 4" />
    </svg>
  );
}
