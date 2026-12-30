"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Sparkles, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { useNyxheimStore } from "@/lib/nyxheim/useNyxheimStore";
import { useNarrowViewport } from "@/lib/nyxheim/useNyxheimSettings";
import { GuiaNotaMovil } from "./GuiaAstronauta";

/**
 * History of the universe: its own universe-level panel (`/historia`),
 * opened from the Historia chip in the dock. It is not part of the
 * Nyxheim profile, which stays summary, experience, Git and contact.
 * Paragraphs stay separate so a future narrated animation can reuse
 * them scene by scene.
 */
export function UniverseHistoryPanel() {
  const { t } = useTranslation();
  const goUniverse = useNyxheimStore((s) => s.goUniverse);
  const closeRef = useRef<HTMLButtonElement>(null);
  const narrow = useNarrowViewport();

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    return () => {
      if (previous && document.contains(previous) && previous.getClientRects().length > 0) {
        previous.focus();
      } else {
        document.getElementById("exordia-welcome-toggle")?.focus();
      }
    };
  }, []);

  return (
    <motion.aside
      // Same shell as the detail panel: same entry/exit from the edge the
      // panel lives on, same opaque base, always below the top bar (the
      // bar wraps to two rows on a phone and can wrap until xl on
      // desktop; z-10 keeps the z-20 bar above it mid-transition).
      initial={narrow ? { opacity: 0, y: 24 } : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={narrow ? { opacity: 0, y: 24 } : { opacity: 0, x: 24 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-modal={narrow}
      aria-labelledby="nyx-history-title"
      className="pointer-events-auto absolute z-10 flex flex-col overflow-hidden rounded-2xl border border-hud-border/80 bg-hud-bg shadow-[0_0_40px_oklch(0.65_0.18_255/0.18)] max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[min(calc(55dvh+2.75rem),calc(100dvh-8.75rem))] max-md:rounded-b-none max-md:[padding-bottom:env(safe-area-inset-bottom)] md:top-[calc(max(0.75rem,env(safe-area-inset-top))+6.5rem)] md:right-4 md:bottom-24 md:w-[min(30rem,44vw)] xl:top-[calc(max(0.75rem,env(safe-area-inset-top))+4rem)]"
      style={{
        background:
          "radial-gradient(120% 320px at 50% -60px, oklch(0.8 0.12 85 / 0.22), transparent 70%), linear-gradient(180deg, oklch(0.8 0.12 85 / 0.08), transparent 260px), oklch(0.15 0.02 260)",
      }}
    >
      <div
        aria-hidden
        className="h-1 w-full shrink-0"
        style={{
          background:
            "linear-gradient(90deg, transparent, oklch(0.85 0.13 85) 35%, oklch(0.85 0.13 85) 65%, transparent)",
        }}
      />
      <div aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-hud-border md:hidden" />
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-amber-200 ring-1 ring-white/15"
            style={{ backgroundColor: "oklch(0.8 0.12 85 / 0.16)" }}
          >
            <Sparkles size={22} aria-hidden />
          </span>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => goUniverse()}
              className="hud-focus-ring block rounded font-mono text-xs tracking-[0.2em] text-hud-cyan uppercase transition-colors hover:text-foreground"
            >
              {t.nyxheim.universe} <span aria-hidden className="text-muted-foreground">/</span>
            </button>
            <h2 id="nyx-history-title" className="truncate text-xl leading-tight font-bold tracking-tight text-white">
              {t.nyxheim.universeHistory}
            </h2>
            <p className="font-mono text-sm leading-snug text-pretty text-muted-foreground">
              {t.nyxheim.systemName}
            </p>
          </div>
        </div>
        <button
          ref={closeRef}
          type="button"
          onClick={() => goUniverse()}
          className="hud-focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded font-mono text-sm text-muted-foreground transition-colors hover:bg-hud-cyan/10 hover:text-hud-red"
          aria-label={t.nyxheim.close}
        >
          <X size={16} aria-hidden />
        </button>
      </div>

      <GuiaNotaMovil bodyId="historia" />
      <div className="min-h-0 flex-1 overflow-y-auto p-4 pb-16 md:p-5">
        {t.nyxheim.universeHistoryParagraphs.some((paragraph) => paragraph.trim()) && (
        <div className="space-y-4 rounded-2xl border border-hud-border/60 bg-gradient-to-br from-amber-200/10 via-hud-bg/60 to-transparent px-4 py-4">
          {t.nyxheim.universeHistoryParagraphs.filter((paragraph) => paragraph.trim()).map((paragraph) => (
            <p key={paragraph} className="text-base leading-relaxed text-pretty text-muted-foreground">
              {paragraph}
            </p>
          ))}
        </div>
        )}
      </div>

      <div aria-hidden className="h-2 shrink-0 bg-hud-bg/95" />
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-2 border-t border-hud-border/50 bg-hud-bg/95 px-3 py-2">
        <button
          type="button"
          onClick={() => goUniverse()}
          className="hud-focus-ring min-h-10 rounded-lg px-2 py-2 font-mono text-sm text-muted-foreground transition-colors hover:text-hud-cyan"
        >
          ← {t.nyxheim.backToUniverse}
        </button>
      </div>
    </motion.aside>
  );
}
