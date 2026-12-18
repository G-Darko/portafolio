import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import { MotionConfig } from "motion/react";
import "./globals.css";
import { THEME_COLOR, buildJsonLd, rootMetadata } from "@/lib/seo";
import { DEFAULT_PALETTE_ID, PALETTE_IDS } from "@/lib/theme/hud-color-presets";
import { EraTravelProvider } from "@/components/eras/EraTravel";
import { LocaleBootstrap } from "@/components/LocaleBootstrap";
import { SkipLink } from "@/components/SkipLink";
import { ChunkReload } from "@/components/ChunkReload";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  // Only weights actually used in the code (200/300/800 never appear).
  weight: ["400", "500", "600", "700", "900"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Dark only: the site has no light mode (round 2).
  themeColor: THEME_COLOR,
};

export const metadata: Metadata = rootMetadata;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${poppins.variable} antialiased dark`}
      data-palette={DEFAULT_PALETTE_ID}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function () {
                try {
                  // Dark only: light mode was removed in round 2. The class is
                  // always on; stored values from the old light/dark toggle
                  // are ignored.
                  document.documentElement.classList.add("dark");
                  // Palette, restored from storage; the old 'skool' id
                  // migrates to 'electrico', anything unknown falls back to
                  // the violet default.
                  var allowed = ${JSON.stringify(PALETTE_IDS)};
                  var paletteRaw = localStorage.getItem("gdarko-hud-palette");
                  if (paletteRaw) {
                    var paletteState = JSON.parse(paletteRaw).state;
                    var paletteId = paletteState && paletteState.paletteId;
                    if (paletteId === "skool") paletteId = "electrico";
                    if (allowed.indexOf(paletteId) !== -1) {
                      document.documentElement.dataset.palette = paletteId;
                    }
                  }
                  // Locale, before first paint. A saved choice wins; otherwise
                  // the browser language. The React tree always hydrates in
                  // Spanish (the static HTML). When the resolved locale is
                  // English the body stays hidden until LocaleBootstrap
                  // swaps the copy, so there is no Spanish flash and no
                  // hydration mismatch.
                  var locale = "es";
                  var localeRaw = localStorage.getItem("gdarko-hud-locale");
                  if (localeRaw) {
                    var localeState = JSON.parse(localeRaw).state;
                    var stored = localeState && localeState.locale;
                    if (stored === "es" || stored === "en") locale = stored;
                  } else if (navigator.language && navigator.language.toLowerCase().indexOf("es") !== 0) {
                    locale = "en";
                  }
                  document.documentElement.lang = locale;
                  document.documentElement.dataset.bootLocale = locale;
                  if (locale !== "es") document.documentElement.classList.add("locale-pending");
                } catch (_) {}
              })();
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="min-h-dvh w-dvw overflow-x-hidden">
        <noscript>
          <style>{`html.locale-pending body { visibility: visible; }`}</style>
        </noscript>
        <LocaleBootstrap />
        <ChunkReload />
        <SkipLink />
        {/* Reduced motion: motion/* animations collapse to opacity-only,
            instant fades instead of spatial movement. */}
        <MotionConfig reducedMotion="user">
          <EraTravelProvider>{children}</EraTravelProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
