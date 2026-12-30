"use client";

import { useCallback, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Sparkles } from "lucide-react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { getSubMissionCopy } from "@/lib/i18n/missionContent";
import { NYXHEIM_BODIES, getBodyProject, type NyxheimBody } from "@/lib/nyxheim/bodies";
import { NYXHEIM_SYSTEMS, getSystem, systemIdOfBody, type NyxheimSystem } from "@/lib/nyxheim/systems";
import { useNyxheimStore } from "@/lib/nyxheim/useNyxheimStore";
import { ProjectLogo } from "./ProjectLogo";

function useDockLabel(body: NyxheimBody): string {
  const { t, locale } = useTranslation();
  if (body.projectSlug && body.missionId) {
    const project = getBodyProject(body);
    if (project) return getSubMissionCopy(locale, project).title;
  }
  if (body.kind === "certs") return t.header.certifications;
  if (body.kind === "cv") return "CV";
  if (body.kind === "contact") return t.header.contact;
  if (body.kind === "constellation") return t.nyxheim.sinistra;
  if (body.labelKey === "sun") return t.nyxheim.sun;
  if (body.labelKey === "base") return t.nyxheim.base;
  if (body.labelKey === "erebo") return t.nyxheim.erebo;
  return body.id;
}

function DockItem({ body }: { body: NyxheimBody }) {
  const label = useDockLabel(body);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const focus = useNyxheimStore((s) => s.focus);
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const focused = focusedId === body.id;
  const buttonRef = useRef<HTMLButtonElement>(null);

  const onClick = () => {
    focus(body.id);
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      data-dock-item={body.id}
      onClick={onClick}
      onPointerEnter={() => setHovered(body.id)}
      onPointerLeave={() => setHovered(null)}
      aria-label={label}
      aria-current={focused ? true : undefined}
      className="hud-focus-ring group relative flex h-auto w-auto min-w-11 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 backdrop-blur-md transition-colors will-change-transform md:min-w-14 md:px-2.5"
      style={{
        borderColor: focused ? body.color : "oklch(0.65 0.18 255 / 0.25)",
        backgroundColor: focused ? `${body.color}33` : "oklch(0.08 0.02 240 / 0.7)",
        boxShadow: focused ? `0 0 18px ${body.color}66` : undefined,
      }}
    >
      {/* Static copy of the icon: the shared element above flies to the
          detail panel header when this body is focused, which used to leave
          the dock cell empty. This copy stays put, so the cell always shows
          its icon. */}
      <span
        aria-hidden
        className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-bold md:h-8 md:w-8"
        style={{ backgroundColor: `${body.color}22`, color: body.color }}
      >
        {body.projectSlug ? (
          <ProjectLogo slug={body.projectSlug} label={label} color={body.color} size={26} />
        ) : (
          <span aria-hidden className="size-2.5 rounded-full" style={{ backgroundColor: body.color }} />
        )}
      </span>
      {/* Shared element: this chip morphs into the detail panel header. */}
      <motion.span
        layoutId={`nyx-chip-${body.id}`}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        aria-hidden
        className="hidden"
        style={{ backgroundColor: `${body.color}22`, color: body.color }}
      >
        {body.projectSlug ? (
          <ProjectLogo slug={body.projectSlug} label={label} color={body.color} size={26} />
        ) : (
          <span className="size-2.5 rounded-full" style={{ backgroundColor: body.color }} />
        )}
      </motion.span>
      <span className="text-center font-mono text-[10px] leading-tight font-bold whitespace-nowrap text-foreground md:text-[11px]">
        {label}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 rounded-full border border-hud-border/70 bg-hud-bg/95 px-2 py-0.5 font-mono text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
      >
        {label}
      </span>
      {focused && (
        <span
          aria-hidden
          className="absolute -bottom-1.5 h-1 w-1 rounded-full"
          style={{ backgroundColor: body.color }}
        />
      )}
    </button>
  );
}


/** Universe-level chip: one per system, flies the camera into it. */
const SYSTEM_SHORT_LABELS: Record<string, string> = {
  "black-sheep": "Black Sheep",
  "ni-tan-tan": "Ni Tan Tan",
};

function SystemChip({ system }: { system: NyxheimSystem }) {
  const { locale } = useTranslation();
  const enterSystem = useNyxheimStore((s) => s.enterSystem);
  const label = system.name[locale];
  const shortLabel = SYSTEM_SHORT_LABELS[system.id] ?? label;
  return (
    <button
      type="button"
      data-dock-item={`system:${system.id}`}
      onClick={() => enterSystem(system.id)}
      aria-label={label}
      className="hud-focus-ring group relative flex h-auto w-auto min-w-11 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 backdrop-blur-md transition-colors will-change-transform md:min-w-14 md:px-2.5"
      style={{
        borderColor: "oklch(0.65 0.18 255 / 0.25)",
        backgroundColor: "oklch(0.08 0.02 240 / 0.7)",
      }}
    >
      <span
        aria-hidden
        className="flex h-7 w-7 items-center justify-center rounded-full md:h-8 md:w-8"
        style={{ backgroundColor: `${system.starColor}22` }}
      >
        <span
          className="size-3 rounded-full"
          style={{ backgroundColor: system.starColor, boxShadow: `0 0 10px ${system.starColor}` }}
        />
      </span>
      <span className="text-center font-mono text-[10px] leading-tight font-bold whitespace-nowrap text-foreground md:hidden">
        {shortLabel}
      </span>
      <span className="hidden text-center font-mono text-[11px] leading-tight font-bold whitespace-nowrap text-foreground md:block">
        {label}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 rounded-full border border-hud-border/70 bg-hud-bg/95 px-2 py-0.5 font-mono text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
      >
        {label}
      </span>
    </button>
  );
}

/** Universe-level chip: history of the universe, its own panel. */
function HistoryChip() {
  const { t } = useTranslation();
  const historyOpen = useNyxheimStore((s) => s.historyOpen);
  const openHistory = useNyxheimStore((s) => s.openHistory);
  return (
    <button
      type="button"
      data-dock-item="historia"
      onClick={() => openHistory()}
      aria-label={t.nyxheim.universeHistory}
      aria-current={historyOpen ? true : undefined}
      className="hud-focus-ring group relative flex h-auto w-auto min-w-11 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-xl border px-2 py-1.5 backdrop-blur-md transition-colors will-change-transform md:min-w-14 md:px-2.5"
      style={{
        borderColor: historyOpen ? "oklch(0.85 0.13 85)" : "oklch(0.65 0.18 255 / 0.25)",
        backgroundColor: historyOpen ? "oklch(0.8 0.12 85 / 0.2)" : "oklch(0.08 0.02 240 / 0.7)",
        boxShadow: historyOpen ? "0 0 18px oklch(0.8 0.12 85 / 0.4)" : undefined,
      }}
    >
      <span
        aria-hidden
        className="flex h-7 w-7 items-center justify-center rounded-full text-amber-200 md:h-8 md:w-8"
        style={{ backgroundColor: "oklch(0.8 0.12 85 / 0.16)" }}
      >
        <Sparkles size={16} aria-hidden />
      </span>
      <span className="text-center font-mono text-[10px] leading-tight font-bold whitespace-nowrap text-foreground md:text-[11px]">
        {t.nyxheim.history}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 rounded-full border border-hud-border/70 bg-hud-bg/95 px-2 py-0.5 font-mono text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
      >
        {t.nyxheim.universeHistory}
      </span>
      {historyOpen && (
        <span aria-hidden className="absolute -bottom-1.5 h-1 w-1 rounded-full bg-amber-200" />
      )}
    </button>
  );
}

/** Inside a system: the way back out to the universe. */
function UniverseChip() {
  const { t } = useTranslation();
  const goUniverse = useNyxheimStore((s) => s.goUniverse);
  return (
    <button
      type="button"
      data-dock-item="universe"
      onClick={() => goUniverse()}
      aria-label={t.nyxheim.backToUniverse}
      className="hud-focus-ring group relative flex h-auto w-auto min-w-11 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-xl border border-hud-cyan/50 bg-hud-cyan/10 px-2 py-1.5 backdrop-blur-md transition-colors will-change-transform md:h-12 md:w-12 md:flex-row md:gap-0 md:p-0"
    >
      <span aria-hidden className="flex h-7 w-7 items-center justify-center font-mono text-base text-hud-cyan md:h-8 md:w-8">
        ←
      </span>
      <span className="text-center font-mono text-[10px] leading-tight font-bold whitespace-nowrap text-foreground md:text-[11px]">
        {t.nyxheim.universe}
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 rounded-full border border-hud-border/70 bg-hud-bg/95 px-2 py-0.5 font-mono text-xs whitespace-nowrap text-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block"
      >
        {t.nyxheim.backToUniverse}
      </span>
    </button>
  );
}

/**
 * macOS-style magnification dock. The scale is applied directly to the DOM
 * (no React re-render per mousemove); it only runs with a fine pointer and
 * without reduced motion.
 */
export function NyxheimDock({ reduced }: { reduced: boolean }) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const systemId = useNyxheimStore((s) => s.systemId);
  const system = getSystem(systemId);
  // Universe level: the three systems plus the universe destinations.
  // Inside a system: back out, then every planet of that system.
  const universeBodies = NYXHEIM_BODIES.filter(
    (b) => b.dock && systemIdOfBody(b) === null
  );
  const systemBodies = system
    ? NYXHEIM_BODIES.filter((b) => systemIdOfBody(b) === system.id)
    : [];

  // Keep the focused chip in view: on narrow screens only 7-8 of the 11
  // chips fit, so traveling to a chip past the edge used to leave the
  // active one scrolled out of sight. No-op where everything fits.
  const historyOpen = useNyxheimStore((s) => s.historyOpen);
  useEffect(() => {
    const target = focusedId ?? (historyOpen ? "historia" : null);
    if (!target) return;
    containerRef.current
      ?.querySelector<HTMLElement>(`[data-dock-item="${target}"]`)
      ?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [focusedId, historyOpen]);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (reduced) return;
      if (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches) return;
      const container = containerRef.current;
      if (!container) return;
      const items = container.querySelectorAll<HTMLElement>("[data-dock-item]");
      items.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const dist = Math.abs(e.clientX - center);
        const scale = 1 + 0.5 * Math.max(0, 1 - dist / 110);
        item.style.transform = `scale(${scale.toFixed(3)}) translateY(${((scale - 1) * -14).toFixed(1)}px)`;
      });
    },
    [reduced]
  );

  const resetMagnification = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    container
      .querySelectorAll<HTMLElement>("[data-dock-item]")
      .forEach((item) => {
        item.style.transform = "";
      });
  }, []);

  {/* On desktop the 11 chips fit, so the strip overflows visibly: hover
      labels and the magnified icon are never clipped at the top
      (overflow-x-auto would clip the Y axis too). On mobile the strip
      scrolls, with a fade at the right edge hinting there is more, and
      end padding so the last chip can scroll fully into view. */}
  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetMagnification}
      role="navigation"
      aria-label={t.nyxheim.destinations}
      className="flex w-full max-w-[96vw] snap-x scroll-px-2 items-end gap-1.5 overflow-x-auto rounded-2xl border border-hud-border/60 bg-hud-bg/60 px-2 py-2 shadow-[0_0_30px_oklch(0.65_0.18_255/0.15)] backdrop-blur-xl max-md:[mask-image:linear-gradient(to_right,black_93%,transparent)] md:w-auto md:max-w-[98vw] md:gap-2 md:px-3 lg:overflow-visible"
      style={{ scrollbarWidth: "none" }}
    >
      {system ? (
        <>
          <UniverseChip />
          {systemBodies.map((body) => (
            <DockItem key={body.id} body={body} />
          ))}
        </>
      ) : (
        <>
          {NYXHEIM_SYSTEMS.map((s) => (
            <SystemChip key={s.id} system={s} />
          ))}
          <HistoryChip />
          {universeBodies.map((body) => (
            <DockItem key={body.id} body={body} />
          ))}
        </>
      )}
      <span aria-hidden className="w-6 shrink-0 md:hidden" />
    </div>
  );
}
