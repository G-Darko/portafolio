/**
 * Exordia as a universe (2026-12-29): every workplace or stage of
 * Gael's trajectory is a star system, and its projects are planets
 * orbiting that system's star. The system of a project is its API
 * mission (`lib/data/missions`), so no extra field is needed in the
 * snapshot: Black Sheep Labs, Ni Tan Tan Studios and Génesis (the
 * `academia` mission, presented as Génesis only in Exordia; HUD and
 * LEGACY keep the API title, same information in every era).
 *
 * From the universe each system is a spiral galaxy, Milky Way style:
 * no loose planets show until you enter. Inside, the star sits at the
 * center and its planets orbit it. Bodies that belong to no system
 * (Nyxheim station, Sinistra, Erebo, CV, contact, certifications)
 * live at the universe center and never inside a system.
 */
import type { Locale } from "@/lib/store/useLocaleStore";

export interface NyxheimSystem {
  /** API mission id; also the store's `systemId`. */
  id: string;
  /** URL segment under `/sistema/`. */
  slug: string;
  name: Record<Locale, string>;
  /** Star color: the system's identity in labels, dock and glow. */
  starColor: string;
  /** World offset of the system's star from the universe center. */
  offset: [number, number, number];
  /** Camera distance that frames the whole system on a wide screen. */
  overviewRadius: number;
  /** Spiral galaxy disc radius at universe level (Milky Way view). */
  galaxyRadius: number;
  /** Secondary nebula hue for the galaxy arms and dust. */
  nebulaColor: string;
  /** Galaxy disc inclination, so each system reads as its own galaxy. */
  galaxyTilt: [number, number, number];
}

export const NYXHEIM_SYSTEMS: NyxheimSystem[] = [
  {
    id: "black-sheep",
    slug: "black-sheep-labs",
    name: { es: "Black Sheep Labs", en: "Black Sheep Labs" },
    starColor: "#ffb347",
    offset: [-23, 7, -16],
    overviewRadius: 46,
    galaxyRadius: 14.5,
    nebulaColor: "#7c6cff",
    galaxyTilt: [0.42, 0.2, -0.22],
  },
  {
    id: "ni-tan-tan",
    slug: "ni-tan-tan",
    name: { es: "Ni Tan Tan Studios", en: "Ni Tan Tan Studios" },
    starColor: "#f9a8d4",
    offset: [24, 9, -12],
    overviewRadius: 35,
    galaxyRadius: 12,
    nebulaColor: "#38bdf8",
    galaxyTilt: [0.55, -0.3, 0.28],
  },
  {
    id: "academia",
    slug: "genesis",
    name: { es: "Génesis", en: "Genesis" },
    starColor: "#7dd3fc",
    offset: [0, -11, 22],
    overviewRadius: 39,
    galaxyRadius: 13,
    nebulaColor: "#2dd4bf",
    // Génesis sits front and low, closer to the camera, so it needs a
    // smaller X tilt than the other two (0.42 / 0.55) to read as the
    // same ellipse from the universe view instead of face-on and round.
    galaxyTilt: [0.2, 0.32, -0.3],
  },
];

export function getSystem(id: string | null | undefined): NyxheimSystem | undefined {
  return NYXHEIM_SYSTEMS.find((s) => s.id === id);
}

export function getSystemBySlug(slug: string): NyxheimSystem | undefined {
  return NYXHEIM_SYSTEMS.find((s) => s.slug === slug);
}

/** System a body belongs to: its mission, or null for universe bodies. */
export function systemIdOfBody(body: { missionId?: string }): string | null {
  return body.missionId && getSystem(body.missionId) ? body.missionId : null;
}
