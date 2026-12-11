import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, Bebas_Neue, Caveat } from "next/font/google";
import "./globals.css";
import FloatingAdd from "@/components/FloatingAdd";
import SignInGate from "@/components/SignInGate";
import RefreshOnReturn from "@/components/RefreshOnReturn";
import Intro from "@/components/Intro";
import SearchPalette from "@/components/search/SearchPalette";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const bebasNeue = Bebas_Neue({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
});

// Handwritten script for guestbook notes (the composer + the wall of cards).
const caveat = Caveat({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Svemir",
  description: "Personal universe of references: blocks, channels, graph.",
  icons: {
    icon: "/svemir.svg",
    apple: "/svemir.svg",
  },
};

/**
 * Root layout. Mounts the `@modal` parallel slot alongside `children` so the
 * intercepted block-detail route can render as an overlay over any page.
 *
 * See:
 *   node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/parallel-routes.md
 */
export default function RootLayout({
  children,
  modal,
}: Readonly<{
  children: React.ReactNode;
  modal: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${bebasNeue.variable} ${caveat.variable} antialiased`}
    >
      <body className="min-h-screen font-sans">
        {/* No-flash theme: apply the saved theme to <html> before first paint
            so a light-theme user never sees the dark default flash. Runs
            synchronously; suppressHydrationWarning on <html> covers the
            attribute the script mutates. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(t){document.documentElement.dataset.theme=t;}}catch(e){}})();`,
          }}
        />
        {children}
        {modal}
        {/* Site-wide maker credit, pinned bottom-right in a subtle pill.
            (The Guestbook link lives up in the TopBar next to the sort control.) */}
        <a
          href="https://www.linkedin.com/in/tanjaradovanovic/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:hover-frame fixed bottom-3 right-4 z-40 rounded-full border border-neutral-800 bg-neutral-900/70 px-3 py-1 text-xs text-neutral-400 backdrop-blur transition-colors hover:text-neutral-100"
        >
          designed &amp; built by Tanja Radovanovic
        </a>
        {/* Owner-only quick add (floating +, bottom-right). Self-hides for
            signed-out visitors; the addItem action re-checks real auth.
            Wrapped in Suspense - it reads useSearchParams to detect the garden. */}
        <Suspense fallback={null}>
          <FloatingAdd />
        </Suspense>
        {/* Keeps the sign-in popup reachable via /?signin=1 now that the Add
            button (its old trigger) is gone. */}
        <Suspense fallback={null}>
          <SignInGate />
        </Suspense>
        {/* Quick search panel: / or Cmd+K anywhere, or the TopBar button. */}
        <SearchPalette />
        {/* Owner-only: shows blocks saved elsewhere when you return to the tab. */}
        <RefreshOnReturn />
        {/* First-visit entrance overlay (self-hides once seen; replayable from
            the BrandMark menu). */}
        <Intro />
      </body>
    </html>
  );
}
