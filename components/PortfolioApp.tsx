"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useHUDStore } from "@/lib/store/useHUDStore";
import HUDShell from "@/components/hud/HUDShell";
import HudThemeProvider from "@/components/HudThemeProvider";
import EasterEggManager from "@/components/hud/EasterEggManager";
import { ModeChooser } from "@/components/ModeChooser";
import { initHudAudio, syncHudAudioEnabled } from "@/lib/audio/audio";

export default function PortfolioApp() {
    const sessionActive = useHUDStore((s) => s.sessionActive);
  const bootupDone = useHUDStore((s) => s.bootupDone);
  const completeBoot = useHUDStore((s) => s.completeBoot);
  const effectsSoundEnabled = useHUDStore((s) => s.effectsSoundEnabled);
  const hydrated = useSyncExternalStore(
    (onChange) => useHUDStore.persist.onFinishHydration(onChange),
    () => useHUDStore.persist.hasHydrated(),
    () => false
  );

  useEffect(() => {
    if (!hydrated) return;
    initHudAudio(useHUDStore.getState().effectsSoundEnabled);
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    syncHudAudioEnabled(effectsSoundEnabled);
  }, [hydrated, effectsSoundEnabled]);

  // Deep links skip the boot gate so shared URLs open the destination directly
  useEffect(() => {
    if (!hydrated) return;
    if (!sessionActive && !bootupDone) completeBoot();
  }, [hydrated, sessionActive, bootupDone, completeBoot]);

  // Exordia has no boot gate: the ENTER/intro sequence belongs to the
  // HUD era (HudEraApp). First visit lands straight in the system and
  // the astronaut guide gives the welcome.

  return (
    <HudThemeProvider>
      <EasterEggManager />
      <ModeChooser />
      {!hydrated ? (
        <div role="status" aria-label="Cargando Exordia" className="fixed inset-0 flex flex-col items-center justify-center gap-4 bg-[#05070d]">
          <span aria-hidden className="relative flex h-16 w-16 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full border border-cyan-300/40" />
            <span className="absolute inset-2 animate-spin rounded-full border border-dashed border-amber-200/60 [animation-duration:2.4s]" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-200 shadow-[0_0_18px_#fde68a]" />
          </span>
          <p className="font-mono text-xs font-bold tracking-[0.3em] text-cyan-100 uppercase">Exordia</p>
        </div>
      ) : (
        <HUDShell />
      )}
    </HudThemeProvider>
  );
}
