"use client";

import { useTranslation } from "@/lib/i18n/useTranslation";

/** First tab stop. Visually hidden until focused. */
export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:rounded-lg focus:bg-hud-cyan focus:px-4 focus:py-3 focus:font-mono focus:text-sm focus:font-bold focus:text-[#0b1020]"
    >
      {t.nyxheim.skipToContent}
    </a>
  );
}
