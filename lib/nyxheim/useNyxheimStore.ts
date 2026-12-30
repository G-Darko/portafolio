/**
 * Nyxheim world state. Deliberately NOT persisted. The focus IS synced to
 * the URL (see useNyxheimRouting): every body opens by route, with browser
 * history and shareable links — the HUD store owns the session/boot gate,
 * the URL owns the world focus.
 */
import { useEffect, useState } from "react";
import { create } from "zustand";
import {
  playNavigate,
  playPanelClose,
  playWindowOpen,
} from "@/lib/audio/audio";
import { getNyxheimBody } from "./bodies";
import { systemIdOfBody } from "./systems";

interface NyxheimState {
  /** Focused body id, or null for the overview. */
  focusedId: string | null;
  /**
   * System the camera is inside (API mission id), or null at universe
   * level. Focusing a project body enters its system; focusing a
   * universe body (Nyxheim, Sinistra, Erebo, CV, contact, certs)
   * returns to universe level.
   */
  systemId: string | null;
  /** Hovered body id (labels, dock, constellation stars). */
  hoveredId: string | null;
  /** Skill id highlighted in the constellation (hovered in the panel). */
  hoveredSkillId: string | null;
  /** Skill the camera is flying to inside Sinistra (deep link / click). */
  focusedSkillId: string | null;
  /** The welcome card (Exordia) is born closed; it opens from the top bar. */
  overviewOpen: boolean;
  /** History of the universe panel, a universe-level destination of its
      own (`/historia`), never part of the Nyxheim profile. */
  historyOpen: boolean;
  /**
   * The astronaut guide is on screen over the overview (mobile). The
   * camera lifts the system so the guide's bottom band does not cover
   * planet targets.
   */
  guideChrome: boolean;
  /** Galaxy warp transition (enter/leave a system), rendered by the world.
      Null when idle. `key` retriggers the animation per trip. */
  warp: { key: number; systemId: string | null } | null;

  focus: (id: string, skillId?: string | null) => void;
  focusSkill: (skillId: string) => void;
  /** Enter a system: camera flies to its star, no body focused. */
  enterSystem: (systemId: string, opts?: { silent?: boolean }) => void;
  /** Open the history panel at universe level. */
  openHistory: () => void;
  /** Close the history panel back to the universe view. */
  closeHistory: () => void;
  /** Leave the current system back to the universe view. */
  goUniverse: (opts?: { silent?: boolean }) => void;
  clearWarp: () => void;
  goOverview: () => void;
  toggleOverview: () => void;
  setGuideChrome: (open: boolean) => void;
  setHovered: (id: string | null) => void;
  setHoveredSkill: (id: string | null) => void;
}

export const useNyxheimStore = create<NyxheimState>()((set, get) => ({
  focusedId: null,
  systemId: null,
  hoveredId: null,
  hoveredSkillId: null,
  focusedSkillId: null,
  overviewOpen: false,
  historyOpen: false,
  guideChrome: true,
  warp: null,

  // Cues (Cuelume, via the audio facade — never on hover): opening a body
  // blooms, traveling between bodies pages, closing droplets. The router
  // also drives focus (deep links, back/forward), which is a navigation
  // too; before the first user gesture the AudioContext is suspended and
  // play() is a silent no-op, so a deep-link load stays quiet.
  focus: (id, skillId = null) => {
    const prev = get().focusedId;
    const body = getNyxheimBody(id);
    const systemId = body ? systemIdOfBody(body) : get().systemId;
    if (prev === id && get().focusedSkillId === skillId) {
      set({ focusedId: id, focusedSkillId: skillId, systemId, overviewOpen: false, historyOpen: false, hoveredId: null, hoveredSkillId: null });
      return;
    }
    set({ focusedId: id, focusedSkillId: skillId, systemId, overviewOpen: false, historyOpen: false, hoveredId: null, hoveredSkillId: null });
    if (prev === null) playWindowOpen();
    else playNavigate();
  },
  enterSystem: (systemId, opts) => {
    if (get().systemId === systemId && get().focusedId === null && !get().historyOpen) return;
    const fromUniverse = get().systemId === null;
    set({
      systemId, focusedId: null, focusedSkillId: null, overviewOpen: false, historyOpen: false,
      hoveredId: null, hoveredSkillId: null,
      warp: !opts?.silent && fromUniverse ? { key: Date.now(), systemId } : get().warp,
    });
    playNavigate();
  },
  clearWarp: () => set({ warp: null }),
  openHistory: () => {
    if (get().historyOpen && get().focusedId === null && get().systemId === null) return;
    set({ historyOpen: true, focusedId: null, focusedSkillId: null, systemId: null, overviewOpen: false, hoveredId: null, hoveredSkillId: null });
    playWindowOpen();
  },
  closeHistory: () => {
    if (!get().historyOpen) return;
    set({ historyOpen: false });
    playPanelClose();
  },
  goUniverse: (opts) => {
    if (get().systemId === null && get().focusedId === null && !get().historyOpen) return;
    const fromSystem = get().systemId !== null;
    set({
      systemId: null, focusedId: null, focusedSkillId: null, overviewOpen: false, historyOpen: false,
      hoveredId: null, hoveredSkillId: null,
      warp: !opts?.silent && fromSystem ? { key: Date.now(), systemId: null } : get().warp,
    });
    playPanelClose();
  },
  focusSkill: (skillId) => {
    const { focusedId, focusedSkillId } = get();
    set({ focusedId: "sinistra", focusedSkillId: skillId, systemId: null, overviewOpen: false, historyOpen: false, hoveredId: null });
    if (focusedId === null) playWindowOpen();
    else if (focusedId !== "sinistra" || focusedSkillId !== skillId) playNavigate();
  },
  goOverview: () => {
    if (get().focusedId !== null || get().historyOpen) playPanelClose();
    set({ focusedId: null, focusedSkillId: null, overviewOpen: false, historyOpen: false, hoveredId: null, hoveredSkillId: null });
  },
  toggleOverview: () => {
    const { focusedId, systemId, overviewOpen } = get();
    if (focusedId) {
      // From a body: back to its system (or the universe) + welcome card.
      playWindowOpen();
      set({ focusedId: null, focusedSkillId: null, overviewOpen: true, historyOpen: false });
      return;
    }
    if (systemId && !overviewOpen) {
      // From a system: out to the universe and open the welcome card.
      playWindowOpen();
      set({ systemId: null, overviewOpen: true, historyOpen: false });
      return;
    }
    if (overviewOpen) playPanelClose();
    else playWindowOpen();
    set({ overviewOpen: !overviewOpen, historyOpen: overviewOpen ? get().historyOpen : false });
  },
  setGuideChrome: (guideChrome) => {
    if (get().guideChrome === guideChrome) return;
    set({ guideChrome });
  },
  setHovered: (id) => set({ hoveredId: id }),
  setHoveredSkill: (id) => set({ hoveredSkillId: id }),
}));

/** Live `prefers-reduced-motion` flag, same pattern as TechSphere. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduced;
}
