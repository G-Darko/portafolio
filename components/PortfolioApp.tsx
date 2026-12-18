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
        <div className="fixed inset-0 bg-background" />
      ) : (
        <HUDShell />
      )}
    </HudThemeProvider>
  );
}
