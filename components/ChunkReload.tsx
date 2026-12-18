"use client";

import { useEffect } from "react";

/** A tab left open across a deploy asks for JS chunks that no longer
    exist and dies on a blank page. Reload once to pick up the new
    build instead of showing the browser error screen. */
export function ChunkReload() {
  useEffect(() => {
    const KEY = "gdarko-chunk-reload";
    const onError = (e: ErrorEvent) => {
      const msg = `${e.message ?? ""} ${(e.target as HTMLElement | null)?.tagName ?? ""}`;
      const isChunk =
        /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module/i.test(msg) ||
        ((e.target as HTMLElement | null)?.tagName === "SCRIPT" &&
          ((e.target as HTMLScriptElement).src ?? "").includes("_next/static"));
      if (!isChunk) return;
      try {
        if (sessionStorage.getItem(KEY)) return;
        sessionStorage.setItem(KEY, "1");
      } catch {
        return;
      }
      window.location.reload();
    };
    window.addEventListener("error", onError, true);
    return () => window.removeEventListener("error", onError, true);
  }, []);
  return null;
}
