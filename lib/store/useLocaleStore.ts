import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Locale } from "@/lib/data/api";

export type { Locale };

interface LocaleState {
  locale: Locale;
  setLocale: (l: Locale) => void;
  toggleLocale: () => void;
}

const LOCALE_STORAGE_KEY = "gdarko-hud-locale";

/** Locale saved by the persist middleware, if it is a real choice. */
export function readStoredLocale(): Locale | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (!raw) return null;
    const locale = JSON.parse(raw)?.state?.locale;
    if (locale === "es" || locale === "en") return locale;
  } catch {
    /* ignore broken storage */
  }
  return null;
}

/** Browser language. Spanish for `es*`, English otherwise. SSR has no navigator. */
export function detectNavigatorLocale(): Locale {
  if (typeof navigator === "undefined") return "es";
  return navigator.language.toLowerCase().startsWith("es") ? "es" : "en";
}

/**
 * Locale the visitor should see: an explicit saved choice, otherwise the
 * browser language. The store itself always *starts* at `"es"` so the
 * server HTML and the first client render match (static export is built
 * without `navigator`). `LocaleBootstrap` applies this value in a layout
 * effect, before paint.
 */
export function resolveLocale(): Locale {
  return readStoredLocale() ?? detectNavigatorLocale();
}

/** Keep <html lang> in sync so screen readers and search engines see the
    active language (the attribute is also restored pre-hydration in
    app/layout.tsx). */
function applyHtmlLang(l: Locale) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = l;
  }
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set, get) => ({
      // Stable across SSR and hydration. LocaleBootstrap applies the real
      // locale (storage, else navigator) before the browser paints.
      locale: "es",
      setLocale: (l) => {
        applyHtmlLang(l);
        set({ locale: l });
      },
      toggleLocale: () => {
        const next = get().locale === "es" ? "en" : "es";
        applyHtmlLang(next);
        set({ locale: next });
      },
    }),
    {
      name: LOCALE_STORAGE_KEY,
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        applyHtmlLang(state.locale);
      },
    }
  )
);
