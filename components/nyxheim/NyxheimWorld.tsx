"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { AnimatePresence, motion } from "motion/react";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { NYXHEIM_STATS } from "@/lib/nyxheim/bodies";
import { useNyxheimStore, usePrefersReducedMotion } from "@/lib/nyxheim/useNyxheimStore";
import { framingFov } from "@/lib/nyxheim/cameraFraming";
import { NyxheimScene } from "./NyxheimScene";
import { NyxheimDock } from "./NyxheimDock";
import { NyxheimDetailPanel, AvatarImg } from "./NyxheimDetailPanel";
import { UniverseHistoryPanel } from "./UniverseHistoryPanel";
import { NyxheimTopBar } from "./NyxheimTopBar";
import { GuiaAstronauta } from "./GuiaAstronauta";
import { useNyxheimRouting } from "./useNyxheimRouting";
import { getNyxheimBody } from "@/lib/nyxheim/bodies";
import { getSystem } from "@/lib/nyxheim/systems";
import { useHUDStore } from "@/lib/store/useHUDStore";
import { useNyxheimSettings } from "@/lib/nyxheim/useNyxheimSettings";
import { hasAmbientInteracted, noteAmbientGesture, setAmbientEnabled, startAmbient, stopAmbient } from "@/lib/audio/ambient";
import HudStatusDot from "@/components/hud/HudStatusDot";
import { useEraTravel } from "@/components/eras/EraTravel";

/**
 * The welcome card is born closed: it opens from the Exordia button in the
 * top bar (and closes again from there, or when a body is focused).
 */
function OverviewCard() {
  const { t } = useTranslation();
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      role="dialog"
      aria-labelledby="overview-title"
      className="pointer-events-auto w-full max-w-xs rounded-xl border border-hud-border/60 bg-hud-bg/60 p-4 backdrop-blur-xl md:w-auto md:max-w-sm md:p-5"
    >
      <div className="flex items-center gap-3">
        <AvatarImg size={52} />
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-xs tracking-[0.2em] text-hud-green uppercase">
            <HudStatusDot color="green" />
            {t.bootup.granted}
          </p>
          <h2 id="overview-title" className="mt-1 font-mono text-2xl font-bold tracking-[0.18em] text-foreground md:text-3xl">
            {t.nyxheim.systemName}
          </h2>
        </div>
      </div>
      <p className="mt-2 font-mono text-sm text-hud-cyan">{t.nyxheim.systemSubtitle}</p>
      <p className="mt-3 text-base leading-relaxed text-muted-foreground">{t.bootup.welcomeLead}</p>
      <p className="mt-2 font-mono text-xs text-muted-foreground md:text-sm">
        {t.nyxheim.location} — {t.nyxheim.coordinates}
      </p>
      <p className="mt-3 hidden font-mono text-xs text-muted-foreground md:block">
        {t.nyxheim.hintDrag} — {t.nyxheim.hintZoom}
      </p>
      <p className="mt-3 hidden font-mono text-xs text-muted-foreground md:block">
        {t.nyxheim.hintPan}
      </p>
      <p className="mt-1 font-mono text-xs text-muted-foreground md:hidden">
        {t.nyxheim.focusHint}
      </p>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground md:text-sm">
        <span className="whitespace-nowrap">
          <strong className="text-hud-cyan">{NYXHEIM_STATS.missions}</strong> {t.nyxheim.systems}
        </span>
        <span className="whitespace-nowrap">
          <strong className="text-hud-cyan">{NYXHEIM_STATS.projects}</strong> {t.nyxheim.projects}
        </span>
        <span className="whitespace-nowrap">
          <strong className="text-hud-cyan">{NYXHEIM_STATS.skills}</strong> {t.nyxheim.technologies}
        </span>
        <span className="whitespace-nowrap">
          <strong className="text-hud-cyan">{NYXHEIM_STATS.certifications}</strong> {t.nyxheim.certs}
        </span>
      </div>
    </motion.div>
  );
}

/** Viewport aspect for the camera fov: portrait phones get a wider fov
    (cameraFraming) so the system fits instead of cropping. Read from the
    window so the prop is right before the first frame; R3F recreates the
    camera and updates its projection matrix when the fov changes. */
function useViewportAspect(): number {
  const [aspect, setAspect] = useState(() =>
    typeof window === "undefined"
      ? 16 / 9
      : window.innerWidth / Math.max(1, window.innerHeight)
  );
  useEffect(() => {
    const update = () =>
      setAspect(window.innerWidth / Math.max(1, window.innerHeight));
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return aspect;
}

/** The loader belongs to the first arrival only. The CV panel lives
    under /era/exordia/cv/, a different Next route from every other
    body, so opening it remounts the world; without this flag that
    remount replayed the loader over the CV, the one panel that
    appeared to load while the rest did not. */
let universeLoaderShown = false;

/** Astral loader: deep links never sit on a bare black screen while the
    WebGL scene warms up. Fades out once the canvas has drawn. */
function UniverseLoader({ done }: { done: boolean }) {
  const { locale } = useTranslation();
  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          key="universe-loader"
          role="status"
          aria-label={locale === "en" ? "Loading Exordia" : "Cargando Exordia"}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 z-[120] flex flex-col items-center justify-center gap-4 bg-[#05070d]"
        >
          <span aria-hidden className="relative flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full border border-cyan-300/40" />
            <span className="absolute inset-2 animate-spin rounded-full border border-dashed border-amber-200/60 [animation-duration:2.4s]" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-200 shadow-[0_0_18px_#fde68a]" />
          </span>
          <p className="font-mono text-xs font-bold tracking-[0.3em] text-cyan-100 uppercase">
            Exordia
          </p>
          <p className="font-mono text-xs text-slate-400">
            {locale === "en" ? "Charting the universe" : "Trazando el universo"}
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Galaxy warp: a brief astral tunnel, kin to the era travel, when
    entering a galaxy or returning to the universe. It never blocks
    pointer or history, and reduced motion gets a short fade. */
function GalaxyWarp() {
  const systemId = useNyxheimStore((s) => s.systemId);
  const reduced = usePrefersReducedMotion();
  const { t, locale } = useTranslation();
  const [warp, setWarp] = useState<{ key: number; systemId: string | null } | null>(null);
  const prevSystem = useRef<string | null | undefined>(undefined);
  const mountedAt = useRef(0);
  useEffect(() => {
    if (!mountedAt.current) mountedAt.current = Date.now();
    const prev = prevSystem.current;
    prevSystem.current = systemId;
    if (prev === undefined || prev === systemId) return;
    // The URL sync right after a deep link also flips the system:
    // that first flip is arrival, not travel, so it gets the loader
    // instead of a warp.
    if (Date.now() - mountedAt.current < 1800) return;
    setWarp({ key: Date.now(), systemId });
    const id = window.setTimeout(() => setWarp(null), 550);
    return () => window.clearTimeout(id);
  }, [systemId, reduced]);
  const system = warp?.systemId ? getSystem(warp.systemId) : undefined;
  const color = system?.starColor ?? "#67e8f9";
  const label = system ? system.name[locale] : t.nyxheim.universe;
  if (!warp) return null;
  return (
    <div
      key={warp.key}
      aria-hidden
      className="pointer-events-none absolute inset-0 z-[110] flex items-center justify-center overflow-hidden"
      style={{ background: "radial-gradient(circle at center, transparent 0%, rgba(5,7,13,0.55) 55%, rgba(5,7,13,0.92) 100%)" }}
    >
      {!reduced && (
        <>
          <div
            className="absolute top-1/2 left-1/2 h-[85vmin] w-[85vmin] animate-[spin_0.55s_linear_infinite]"
            style={{
              background: `repeating-conic-gradient(from 0deg, ${color} 0deg 4deg, transparent 4deg 16deg, rgba(255,247,214,0.5) 16deg 19deg, transparent 19deg 38deg)`,
              maskImage: "radial-gradient(circle, black 0%, black 28%, transparent 68%)",
              WebkitMaskImage: "radial-gradient(circle, black 0%, black 28%, transparent 68%)",
              opacity: 0.75,
              translate: "-50% -50%",
            }}
          />
          <div
            className="absolute top-1/2 left-1/2 h-36 w-36 animate-ping rounded-full"
            style={{ border: `2px solid ${color}`, boxShadow: `0 0 42px 10px ${color}55, inset 0 0 24px ${color}66`, translate: "-50% -50%" }}
          />
        </>
      )}
      <p className="relative font-mono text-sm font-bold tracking-[0.35em] text-white uppercase drop-shadow-[0_0_12px_rgba(0,0,0,0.9)]">
        {label}
      </p>
    </div>
  );
}

export default function NyxheimWorld() {
  const reduced = usePrefersReducedMotion();
  const aspect = useViewportAspect();
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const systemId = useNyxheimStore((s) => s.systemId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const historyOpen = useNyxheimStore((s) => s.historyOpen);
  const closeHistory = useNyxheimStore((s) => s.closeHistory);
  const goOverview = useNyxheimStore((s) => s.goOverview);
  const goUniverse = useNyxheimStore((s) => s.goUniverse);
  const toggleOverview = useNyxheimStore((s) => s.toggleOverview);
  const { t, locale } = useTranslation();
  const wrapperRef = useRef<HTMLDivElement>(null);
  // Pause the WebGL loop when the tab is hidden or the world is offscreen,
  // same pattern as TechSphere.
  const [frameloop, setFrameloop] = useState<"always" | "never">("always");
  const [sceneReady, setSceneReady] = useState(universeLoaderShown);
  // During an era travel the tunnel overlay covers the world completely,
  // so the loop pauses: rendering behind an opaque overlay is wasted
  // work, and on software renderers it starves the travel timers.
  const { travelingTo } = useEraTravel();

  // Deep routes: every body opens by URL, with history and shareable links.
  useNyxheimRouting();

  useEffect(() => {
    const update = () => {
      const offscreen = wrapperRef.current
        ? !wrapperRef.current.getBoundingClientRect().width
        : false;
      setFrameloop(travelingTo || document.hidden || offscreen ? "never" : "always");
    };
    update();
    const onVisibility = () => update();
    document.addEventListener("visibilitychange", onVisibility);
    const observer = new IntersectionObserver(
      ([entry]) => setFrameloop(travelingTo || document.hidden || !entry.isIntersecting ? "never" : "always"),
      { threshold: 0 }
    );
    if (wrapperRef.current) observer.observe(wrapperRef.current);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      observer.disconnect();
    };
  }, [travelingTo]);

  // Esc returns to the overview. Arrows/WASD fly the camera (camera rig).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // A dialog above the world (era switcher) owns Esc first.
      if (document.querySelector("[data-era-switcher-dialog]")) return;
      if (document.fullscreenElement) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (historyOpen) {
        e.preventDefault();
        closeHistory();
        return;
      }
      if (focusedId) {
        e.preventDefault();
        goOverview();
        return;
      }
      if (overviewOpen) {
        e.preventDefault();
        toggleOverview();
        return;
      }
      if (systemId) {
        // Tour running inside a system: Esc closes the tour first
        // (guide handler), the next Esc leaves the system.
        if (useNyxheimSettings.getState().tourActivo) return;
        e.preventDefault();
        goUniverse();
      }
    };
    // Capture phase: Esc must work even when focus sits on a <video>
    // inside the panel, which swallows bubble-phase keys in some browsers.
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [focusedId, systemId, overviewOpen, historyOpen, goOverview, goUniverse, toggleOverview, closeHistory]);

  // Ambient drone: browsers block audio until the user interacts, so it
  // only starts on the first pointer/key gesture — and only if background
  // sound is enabled in the settings.
  useEffect(() => {
    const onFirstGesture = () => {
      noteAmbientGesture();
      startAmbient(useHUDStore.getState().backgroundSoundEnabled);
    };
    window.addEventListener("pointerdown", onFirstGesture, { once: true });
    window.addEventListener("keydown", onFirstGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
    };
  }, []);

  // The drone belongs to this world: it follows the background sound
  // switch while mounted and stops when the world unmounts — otherwise
  // the module singleton would keep playing the Exordia drone in the
  // HUD/LEGACY eras, where it was never meant to sound.
  const backgroundSoundEnabled = useHUDStore((s) => s.backgroundSoundEnabled);
  useEffect(() => {
    if (backgroundSoundEnabled) {
      if (hasAmbientInteracted()) startAmbient(true);
    } else {
      setAmbientEnabled(false);
    }
  }, [backgroundSoundEnabled]);
  useEffect(() => {
    return () => {
      stopAmbient();
    };
  }, []);

  const focusedBody = focusedId ? getNyxheimBody(focusedId) : undefined;
  const system = getSystem(systemId);

  // Tab title follows the language and the destination (Historia in
  // English must not keep the Spanish title from the static metadata).
  useEffect(() => {
    const name = historyOpen
      ? t.nyxheim.universeHistory
      : focusedId === "base"
        ? t.nyxheim.base
        : focusedId === "sinistra"
          ? t.nyxheim.sinistra
          : focusedId === "erebo"
            ? t.nyxheim.erebo
            : focusedId === "cv"
              ? "CV"
              : focusedId === "contacto"
                ? t.header.contact
                : focusedId === "certificaciones"
                  ? t.header.certifications
                  : system
                    ? system.name[locale]
                    : null;
    document.title = name
      ? `${name} | Isaac Gael Uribe Ortiz`
      : "Exordia | Isaac Gael Uribe Ortiz";
  }, [historyOpen, focusedId, system, t, locale]);

  return (
    <div ref={wrapperRef} className="absolute inset-0 overflow-hidden bg-[#05070d]">
      <Canvas
        aria-hidden
        camera={{ position: [0, 30, 98], fov: framingFov(aspect), near: 0.1, far: 600 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
        frameloop={frameloop}
        className="touch-none"
        onCreated={() => {
          window.setTimeout(() => {
            universeLoaderShown = true;
            setSceneReady(true);
          }, 150);
        }}
      >
        <NyxheimScene reduced={reduced} />
      </Canvas>

      <UniverseLoader done={sceneReady} />
      <GalaxyWarp />

      {/* HTML overlay: top bar, welcome card, dock, detail panel. */}
      <div className="pointer-events-none absolute inset-0 z-[70]">
        <NyxheimTopBar />
        <main id="main" className="pointer-events-none absolute inset-0">

        <div className="absolute top-28 left-3 max-md:right-3 md:top-16 md:left-6">
          <AnimatePresence>
            {overviewOpen && !focusedBody && <OverviewCard key="overview" />}
          </AnimatePresence>
        </div>

        {/* Inside a system with no panel open: where you are and the
            way back out to the universe. */}
        {system && !focusedBody && (
          <div className="absolute top-28 left-3 md:top-16 md:left-6">
            <button
              type="button"
              onClick={() => goUniverse()}
              className="hud-focus-ring pointer-events-auto flex min-h-11 items-center gap-2 rounded-full border border-hud-border/60 bg-hud-bg/60 px-3 py-2 font-mono text-xs font-bold text-foreground backdrop-blur-xl transition-colors hover:border-hud-cyan/50"
            >
              <span aria-hidden>←</span>
              {t.nyxheim.universe}
              <span aria-hidden className="text-muted-foreground">/</span>
              <span
                aria-hidden
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: system.starColor, boxShadow: `0 0 8px ${system.starColor}` }}
              />
              {system.name[locale]}
            </button>
          </div>
        )}
        {!system && !focusedBody && !overviewOpen && !historyOpen && (
          <p className="absolute bottom-24 left-1/2 hidden -translate-x-1/2 font-mono text-xs text-muted-foreground md:block">
            {t.nyxheim.enterSystemHint}
          </p>
        )}

        {/* Keyboard hint: only with no panel open — with a panel it would
            slide under the panel's edge. */}
        {!focusedBody && !historyOpen && (
          <p className="absolute right-3 bottom-24 hidden font-mono text-xs text-muted-foreground md:right-6 md:bottom-24 md:block">
            {t.nyxheim.hintKeys}
          </p>
        )}

        {/* The dock: on mobile it is a scrollable strip that fits the
            viewport (inset-x-3 + full width) instead of a centered row
            wider than the screen, which used to clip at both edges. */}
        <div
          className={`absolute inset-x-3 bottom-3 z-40 flex justify-center md:inset-x-auto md:bottom-6 md:left-1/2 md:-translate-x-1/2 ${
            focusedBody || historyOpen ? "max-md:hidden" : ""
          }`}
          style={{ paddingBottom: "max(0px, env(safe-area-inset-bottom))" }}
        >
          <div className="pointer-events-auto w-full md:w-auto">
            <NyxheimDock reduced={reduced} />
          </div>
        </div>

        {/* No inert wrapper: on mobile the guide hides itself when a
            body is open, and during the tour its buttons must stay
            clickable above the panel. */}
        <GuiaAstronauta />

        <AnimatePresence>
          {focusedBody ? (
            <NyxheimDetailPanel key={focusedBody.id} body={focusedBody} />
          ) : historyOpen ? (
            <UniverseHistoryPanel key="historia" />
          ) : null}
        </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
