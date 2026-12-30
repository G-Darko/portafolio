/**
 * Nyxheim settings, persisted in localStorage (unlike the world focus,
 * which lives in the URL). Same pattern as the theme: the user picks once
 * and the world remembers.
 */
import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

/** How body labels behave in the scene. */
export type LabelMode =
  /** Only the label of the hovered body is shown (default). */
  | "hover"
  /** Every body label is always visible (round-2 behavior). */
  | "always";

interface NyxheimSettingsState {
  labelMode: LabelMode;
  setLabelMode: (mode: LabelMode) => void;
  /** Astronaut guide: welcome tour on/off. */
  guiaTour: boolean;
  setGuiaTour: (v: boolean) => void;
  /** Astronaut guide: per-planet explanations on/off. */
  guiaExplicaciones: boolean;
  setGuiaExplicaciones: (v: boolean) => void;
  /**
   * Astronaut guide explicitly closed by the visitor. Persisted so a
   * reload, a deep link or an era trip does not wake him up: only
   * tapping the sleeping sprite (or starting the tour) wakes him.
   * False is also the first-visit default, so a new visitor still
   * gets the welcome.
   */
  guiaDormido: boolean;
  setGuiaDormido: (v: boolean) => void;
  /** Transient: a tour is running right now (not a user setting). */
  tourActivo: boolean;
  setTourActivo: (v: boolean) => void;
  /** Transient tour step shown inside the mobile panel. */
  tourUi: { titulo: string; texto: string; paso: number; total: number; pose: string } | null;
  setTourUi: (v: NyxheimSettingsState["tourUi"]) => void;
}

/**
 * On a touch device there is no hover, so the round-6 default ("hover")
 * leaves every planet anonymous in the overview. First visit on a
 * coarse pointer starts with labels always visible instead; an explicit
 * choice in Settings is persisted and always wins over this default.
 * Module scope, not render: the store is created once per session and
 * the pointer type does not change while the page is open.
 */
/**
 * Portrait / narrow layout, where distance-scaled planet tags shrink into
 * unreadable slivers. The world is client-only, so the first read can use
 * `window` and the tags never mount on a phone.
 */
export function useNarrowViewport(): boolean {
  const [match, setMatch] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const apply = () => setMatch(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return match;
}

export function isCoarsePointer(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches
  );
}

export const useNyxheimSettings = create<NyxheimSettingsState>()(
  persist(
    (set) => ({
      labelMode: isCoarsePointer() ? "always" : "hover",
      setLabelMode: (labelMode) => set({ labelMode }),
      guiaTour: true,
      setGuiaTour: (guiaTour) => set({ guiaTour }),
      guiaExplicaciones: true,
      setGuiaExplicaciones: (guiaExplicaciones) => set({ guiaExplicaciones }),
      guiaDormido: false,
      setGuiaDormido: (guiaDormido) => set({ guiaDormido }),
      tourActivo: false,
      setTourActivo: (tourActivo) => set({ tourActivo }),
      tourUi: null,
      setTourUi: (tourUi) => set({ tourUi }),
    }),
    {
      name: "gdarko-nyxheim-settings",
      partialize: (s) => ({
        labelMode: s.labelMode,
        guiaTour: s.guiaTour,
        guiaExplicaciones: s.guiaExplicaciones,
        guiaDormido: s.guiaDormido,
      }),
    }
  )
);
