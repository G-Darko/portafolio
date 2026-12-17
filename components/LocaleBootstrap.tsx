"use client";

import { useLayoutEffect } from "react";
import { resolveLocale, useLocaleStore } from "@/lib/store/useLocaleStore";

/**
 * Applies the visitor's locale before the browser paints. The store (and
 * the static HTML) always start in Spanish so server and client markup
 * match; this effect switches to the saved choice or the browser language
 * in the same frame, and drops the `locale-pending` hide the head script
 * set when that language is not Spanish.
 */
export function LocaleBootstrap() {
  const setLocale = useLocaleStore((s) => s.setLocale);

  useLayoutEffect(() => {
    const next = resolveLocale();
    if (useLocaleStore.getState().locale !== next) setLocale(next);
    else document.documentElement.lang = next;
    document.documentElement.classList.remove("locale-pending");
  }, [setLocale]);

  return null;
}
