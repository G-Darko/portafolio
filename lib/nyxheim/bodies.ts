/**
 * Exordia universe map: every body in the 3D world, derived from the
 * API profile snapshot. Project bodies orbit their system's star
 * (see `lib/nyxheim/systems`); universe bodies orbit the center. No project, skill or certification is invented here:
 * project bodies come from `missions` (via lib/data/missions), the
 * constellation from `buildSkills` (31 skills, no Prisma — it is not in
 * the data), the cert ring from `getCertifications`.
 *
 * The moon is data-driven: the first enabled white-label project of
 * Duplica (its `parentSlug` is "duplica" in the API snapshot) becomes
 * its moon — today Zermat (zermat.duplicamlm.app, same stack, own
 * branding). CRESER used to be the moon; it was disabled in the API
 * when its company stopped paying for the service, so the moon follows
 * the data instead of a hardcoded tenant.
 */
import * as THREE from "three";
import { getFirstChildProject, getSubMissionBySlug, missions, type SubMission } from "@/lib/data/missions";
import { buildSkills } from "@/lib/data/skills";
import { profileSnapshot } from "@/lib/data/snapshot";

export type NyxheimBodyKind =
  | "sun"
  | "station"
  | "planet"
  | "moon"
  | "minor"
  // Non-project bodies are artificial satellites around Nyxheim at
  // universe level (panels, antenna, beacon), never planets and never
  // inside a system. Their kinds stay distinct for panel and labels.
  | "certs"
  | "cv"
  | "contact"
  | "constellation"
  | "blackhole";

export type PlanetTextureKind =
  | "sun"
  | "duplica"
  | "zermat"
  | "notebook"
  | "containers"
  | "aerial"
  | "yiza"
  | "rock"
  | "paper"
  | "metal"
  | "accretion";

export interface NyxheimBody {
  id: string;
  kind: NyxheimBodyKind;
  /** Project bodies: mission + slug in the snapshot. */
  missionId?: string;
  projectSlug?: string;
  /** Special bodies: translation key under `nyxheim` (sun, base...). */
  labelKey?: string;
  color: string;
  /** Mesh radius in world units. */
  size: number;
  /** Orbit radius around the sun (0 = the sun itself). Moons/satellites
      of Duplica use `parentId` and orbit around it instead. */
  orbitRadius: number;
  parentId?: string;
  orbitAngle: number;
  orbitSpeed: number;
  orbitY: number;
  spinSpeed: number;
  texture: PlanetTextureKind;
  ring?: boolean;
  /** In the dock and in the arrow-key cycle. */
  dock: boolean;
}

/**
 * A project body, or undefined when the project is not in the snapshot.
 * Missing projects are skipped with a build warning instead of throwing:
 * the API can disable a project (CRESER) and the next build must still
 * pass — a throw here used to break the whole site when that happened.
 */
function projectBody(
  missionId: string,
  slug: string,
  kind: NyxheimBodyKind = "planet",
  partial: Omit<NyxheimBody, "id" | "kind" | "missionId" | "projectSlug">
): NyxheimBody | undefined {
  const sub = getSubMissionBySlug(missionId, slug);
  if (!sub) {
    console.warn(`Nyxheim: project ${missionId}/${slug} not in snapshot, skipping body`);
    return undefined;
  }
  return { id: `project-${slug}`, kind, missionId, projectSlug: slug, ...partial };
}

/**
 * Moon look per white-label tenant (brand color + texture kind). The
 * moon's identity is data-driven (see `moonBody`); only its look needs
 * a one-line entry per tenant. Unknown tenants fall back to a neutral
 * rock texture so a new white label never breaks the build.
 */
const MOON_STYLE: Record<string, { color: string; texture: PlanetTextureKind }> = {
  zermat: { color: "#f90247", texture: "zermat" },
};

/**
 * The moon of Duplica, from the data: the first enabled white-label
 * project whose `parentSlug` is "duplica". Undefined when no white
 * label is enabled — Duplica then stands alone, no crash.
 */
function moonBody(): NyxheimBody | undefined {
  const found = getFirstChildProject("duplica");
  if (!found) return undefined;
  const { missionId, project } = found;
  const style = MOON_STYLE[project.slug];
  if (!style) {
    console.warn(`Nyxheim: no moon style for white-label ${project.slug}, using neutral fallback`);
  }
  return {
    id: `project-${project.slug}`,
    kind: "moon",
    missionId,
    projectSlug: project.slug,
    parentId: "project-duplica",
    color: style?.color ?? "#94a3b8",
    size: 0.55,
    orbitRadius: 3.6,
    orbitAngle: 1.1,
    orbitSpeed: 0.25,
    orbitY: 0.4,
    spinSpeed: 0.3,
    texture: style?.texture ?? "rock",
    dock: true,
  };
}

/**
 * Bodies that fail to resolve (disabled projects) are filtered out
 * here, so the list below always holds real bodies only.
 */
const BODIES: (NyxheimBody | undefined)[] = [
  {
    id: "sol",
    kind: "sun",
    labelKey: "sun",
    color: "#ffb347",
    size: 3,
    orbitRadius: 0,
    orbitAngle: 0,
    orbitSpeed: 0,
    orbitY: 0,
    spinSpeed: 0.05,
    texture: "sun",
    // The sun is scenery and light: it does nothing on click, it is not a
    // destination, and the profile only opens from Nyxheim (the station).
    dock: false,
  },
  {
    id: "base",
    kind: "station",
    labelKey: "base",
    color: "#67e8f9",
    // Universe centerpiece: big enough to read as the central station
    // from the universe view, still well inside its entourage orbits
    // (CV/contact/certs at 6+), so it never covers a galaxy.
    size: 2.6,
    orbitRadius: 0,
    orbitAngle: 0.6,
    orbitSpeed: 0,
    orbitY: 0,
    spinSpeed: 0.3,
    texture: "metal",
    dock: true,
  },
  projectBody("black-sheep", "black-sync", "minor", {
    color: "#cbd5e1",
    size: 0.7,
    orbitRadius: 7,
    orbitAngle: 2.4,
    orbitSpeed: 0.03,
    orbitY: -0.6,
    spinSpeed: 0.4,
    texture: "metal",
    dock: true,
  }),
  projectBody("black-sheep", "duplica", "planet", {
    color: "#2dd4bf",
    size: 2.3,
    orbitRadius: 10,
    orbitAngle: 4.0,
    orbitSpeed: 0.012,
    orbitY: 0,
    spinSpeed: 0.25,
    texture: "duplica",
    ring: true,
    dock: true,
  }),
  moonBody(),
  {
    id: "certificaciones",
    kind: "certs",
    color: "#fbbf24",
    size: 1.15,
    // Satélites de Nyxheim: ángulos repartidos y misma velocidad
    // angular, para que la separación entre etiquetas se conserve
    // orbitando en vez de juntarse cada cierto tiempo.
    orbitRadius: 8,
    orbitAngle: 3.65,
    orbitSpeed: 0.012,
    orbitY: 1.8,
    spinSpeed: 0.35,
    texture: "metal",
    dock: true,
  },
  projectBody("black-sheep", "skool", "planet", {
    color: "#f8fafc",
    size: 1.5,
    orbitRadius: 13.5,
    orbitAngle: 5.2,
    orbitSpeed: 0.014,
    orbitY: -0.8,
    spinSpeed: 0.2,
    texture: "notebook",
    dock: true,
  }),
  projectBody("black-sheep", "krkn", "planet", {
    color: "#f97316",
    size: 1.4,
    orbitRadius: 16.5,
    orbitAngle: 2.9,
    orbitSpeed: 0.011,
    orbitY: 0.6,
    spinSpeed: 0.22,
    texture: "containers",
    dock: true,
  }),
  projectBody("ni-tan-tan", "ntt-landing", "planet", {
    color: "#fb7185",
    size: 1.5,
    orbitRadius: 8,
    orbitAngle: 1.4,
    orbitSpeed: 0.014,
    orbitY: 0.4,
    spinSpeed: 0.22,
    texture: "notebook",
    dock: true,
  }),
  projectBody("ni-tan-tan", "number-rush", "planet", {
    color: "#38bdf8",
    size: 1.1,
    orbitRadius: 12,
    orbitAngle: 3.8,
    orbitSpeed: 0.011,
    orbitY: -0.6,
    spinSpeed: 0.25,
    texture: "rock",
    dock: false,
  }),
  projectBody("ni-tan-tan", "ultima-emision", "planet", {
    color: "#a78bfa",
    size: 1.25,
    orbitRadius: 16,
    orbitAngle: 5.5,
    orbitSpeed: 0.009,
    orbitY: 0.8,
    spinSpeed: 0.18,
    texture: "rock",
    dock: false,
  }),
  {
    id: "cv",
    kind: "cv",
    color: "#e2e8f0",
    size: 1.25,
    orbitRadius: 10.5,
    orbitAngle: 2.08,
    orbitSpeed: 0.012,
    orbitY: -1.6,
    spinSpeed: 0.25,
    texture: "paper",
    dock: true,
  },
  projectBody("academia", "aerial-depot", "minor", {
    color: "#f59e0b",
    size: 1.1,
    orbitRadius: 8.5,
    orbitAngle: 3.6,
    orbitSpeed: 0.01,
    orbitY: 0.4,
    spinSpeed: 0.2,
    texture: "aerial",
    dock: false,
  }),
  projectBody("academia", "yiza", "minor", {
    color: "#84cc16",
    size: 1.0,
    orbitRadius: 11.5,
    orbitAngle: 5.6,
    orbitSpeed: 0.009,
    orbitY: -0.4,
    spinSpeed: 0.2,
    texture: "yiza",
    dock: false,
  }),
  {
    id: "contacto",
    kind: "contact",
    color: "#22d3ee",
    size: 1.05,
    orbitRadius: 12.5,
    orbitAngle: 0.5,
    orbitSpeed: 0.012,
    orbitY: 1.2,
    spinSpeed: 0.3,
    texture: "metal",
    dock: true,
  },
  projectBody("black-sheep", "rnme", "minor", {
    color: "#a78bfa",
    size: 0.8,
    orbitRadius: 19.5,
    orbitAngle: 4.4,
    orbitSpeed: 0.008,
    orbitY: 0.8,
    spinSpeed: 0.2,
    texture: "rock",
    dock: false,
  }),
  projectBody("black-sheep", "cpmx", "minor", {
    color: "#38bdf8",
    size: 0.7,
    orbitRadius: 22,
    orbitAngle: 0.9,
    orbitSpeed: 0.008,
    orbitY: -1.2,
    spinSpeed: 0.2,
    texture: "rock",
    dock: false,
  }),
  projectBody("academia", "leamsi", "minor", {
    color: "#f472b6",
    size: 0.7,
    orbitRadius: 14,
    orbitAngle: 3.1,
    orbitSpeed: 0.007,
    orbitY: 1.0,
    spinSpeed: 0.2,
    texture: "rock",
    dock: false,
  }),
  projectBody("academia", "tienko", "minor", {
    color: "#fb923c",
    size: 0.65,
    orbitRadius: 16.5,
    orbitAngle: 5.9,
    orbitSpeed: 0.007,
    orbitY: -0.8,
    spinSpeed: 0.2,
    texture: "rock",
    dock: false,
  }),
  projectBody("academia", "postgrados", "minor", {
    color: "#94a3b8",
    size: 0.65,
    orbitRadius: 19,
    orbitAngle: 2.2,
    orbitSpeed: 0.006,
    orbitY: 0.6,
    spinSpeed: 0.2,
    texture: "rock",
    dock: false,
  }),
  {
    id: "sinistra",
    kind: "constellation",
    color: "#e0f2fe",
    size: 0.5,
    orbitRadius: 0,
    orbitAngle: 0,
    orbitSpeed: 0,
    orbitY: 0,
    spinSpeed: 0,
    texture: "rock",
    dock: true,
  },
  {
    id: "erebo",
    kind: "blackhole",
    labelKey: "erebo",
    color: "#fb923c",
    size: 2.9,
    // Borde del universo, fijo: si orbitara, con el tiempo saldría
    // del encuadre móvil. El encuadre de retrato lo mantiene dentro.
    orbitRadius: 46,
    orbitAngle: 3.3,
    orbitSpeed: 0,
    orbitY: 1.0,
    spinSpeed: 0.05,
    texture: "accretion",
    dock: true,
  },
];

export const NYXHEIM_BODIES: NyxheimBody[] = BODIES.filter(
  (b): b is NyxheimBody => b !== undefined
);

/** The moon orbiting a body, if any (data-driven: the body's white-label child). */
export function getMoonBody(parentId: string): NyxheimBody | undefined {
  return NYXHEIM_BODIES.find((b) => b.kind === "moon" && b.parentId === parentId);
}

/** Dock order: the 11 dock chips. The panel footer walks NAV_CYCLE
    instead, so every body is reachable with the arrows. */
export const DOCK_BODIES: NyxheimBody[] = NYXHEIM_BODIES.filter((b) => b.dock);

/**
 * Full navigation cycle for the panel footer arrows: every navigable
 * body except the sun (it is scenery, not a destination), in orbital
 * order. The moon rides right after its parent; Sinistra sits just
 * before Erebo at the edge, and after Erebo the cycle wraps back to
 * Nyxheim. The dock keeps its own 11-item list.
 *
 * The moon is not listed here: its id is `project-<slug>` and follows
 * the data (today Zermat), so it is inserted after its parent below.
 * Missing ids are skipped with a warning instead of throwing.
 */
const NAV_CYCLE_IDS = [
  "base",
  // Black Sheep Labs
  "project-black-sync",
  "project-duplica",
  "project-skool",
  "project-krkn",
  "project-rnme",
  "project-cpmx",
  // Ni Tan Tan Studios
  "project-ntt-landing",
  "project-number-rush",
  "project-ultima-emision",
  // Génesis
  "project-aerial-depot",
  "project-yiza",
  "project-leamsi",
  "project-tienko",
  "project-postgrados",
  // Universe bodies
  "certificaciones",
  "cv",
  "contacto",
  "sinistra",
  "erebo",
];

export const NAV_CYCLE: NyxheimBody[] = NAV_CYCLE_IDS.flatMap((id) => {
  const body = NYXHEIM_BODIES.find((b) => b.id === id);
  if (!body) {
    console.warn(`Nyxheim: NAV_CYCLE id ${id} is not in NYXHEIM_BODIES, skipping`);
    return [];
  }
  const moon = getMoonBody(body.id);
  return moon ? [body, moon] : [body];
});

/**
 * The footer cycle, projects only: the prev/next inside project panels
 * walks this, so both controls agree. (Sorting by orbitRadius would put
 * the moon first: its 3.6 is its orbit around Duplica, not the sun.)
 */
export const PROJECT_NAV_CYCLE: NyxheimBody[] = NAV_CYCLE.filter((b) => b.projectSlug);

/**
 * Real favicon/logo of each project, fetched from its own live site and
 * verified to load (GET 200, image content-type, 2026-11-14). Local files
 * (public/img/…), except CPMX and Leamsi, still hot-linked: cpmx
 * (cpmx.blck-sheep.com/cpmx.png) and leamsi
 * (leamsi.vercel.app/assets/Logo-leamsi-secundario.svg) were out of the
 * audit scope — localizing them is a follow-up. Local icons: Black Sync
 * (black-sync-icon.webp, 128px, 2.2 KB), Skool (skool-icon.webp, 128px,
 * 3.2 KB), Zermat (zermat-icon.svg, the tenant icon from
 * zermat.duplicamlm.app/api/tenant/icon.svg), Duplica
 * (duplica-icon.svg, the tenant icon from
 * duplicamlm.app/api/tenant/icon.svg), RNME (rnme-icon.png, 128px,
 * from redmexicoemprende.mx/icon.png) and KRKN (krkn-icon.png, 32px,
 * from krkn.mx/icons/favicon-32x32.png). Projects without a public site
 * or without an accessible favicon have no entry and keep their initial
 * letter: Aerial Depot (no public URL in the data), Tienko, Postgrados
 * and YIZA (repo only, GitHub has no per-repo favicon).
 */
export const PROJECT_FAVICONS: Record<string, string> = {
  duplica: "/img/duplica-icon.svg",
  zermat: "/img/zermat-icon.svg",
  skool: "/img/skool-icon.webp",
  rnme: "/img/rnme-icon.png",
  krkn: "/img/krkn-icon.png",
  cpmx: "https://cpmx.blck-sheep.com/cpmx.png",
  "black-sync": "/img/black-sync-icon.webp",
  leamsi: "https://leamsi.vercel.app/assets/Logo-leamsi-secundario.svg",
};

export function getProjectFavicon(slug: string): string | undefined {
  return PROJECT_FAVICONS[slug];
}

/** Constellation: one star per skill in the snapshot (31, no Prisma).
    Sinistra: the stars share the system with the planets (inclined orbits
    around the sun, connected by lines), they are not a separate layer. */
export const CONSTELLATION_STARS = buildSkills.map((skill) => ({
  id: skill.id,
  name: skill.name,
  color: skill.color ?? "#e0f2fe",
  icon: skill.icon,
  sprite: skill.sprite,
  uiIcon: skill.uiIcon,
  category: skill.category,
}));

/** Fallback camera target for Sinistra when no star position is live yet. */
export const SINISTRA_CENTER: [number, number, number] = [0, 18, -46];

/** Live world positions of the Sinistra stars (one per skill, same order
    as CONSTELLATION_STARS), written every frame by the constellation and
    read by the camera rig (focus centroid) and the connection lines. */
export const liveStarPositions: THREE.Vector3[] = CONSTELLATION_STARS.map(
  () => new THREE.Vector3(0, 18, -46)
);

/** Total missions / projects, for the overview panel. */
export const NYXHEIM_STATS = {
  missions: missions.length,
  projects: missions.reduce((acc, m) => acc + m.subMissions.length, 0),
  skills: buildSkills.length,
  certifications: profileSnapshot.certifications.length,
};

export function getNyxheimBody(id: string): NyxheimBody | undefined {
  return NYXHEIM_BODIES.find((b) => b.id === id);
}

export function getProjectBodyBySlug(slug: string): NyxheimBody | undefined {
  return NYXHEIM_BODIES.find((b) => b.projectSlug === slug);
}

export function getBodyProject(body: NyxheimBody): SubMission | undefined {
  if (!body.missionId || !body.projectSlug) return undefined;
  return getSubMissionBySlug(body.missionId, body.projectSlug);
}

/** Other projects of the same mission, for "also in this orbit". */
export function getSiblingProjects(body: NyxheimBody): SubMission[] {
  if (!body.missionId) return [];
  const mission = missions.find((m) => m.id === body.missionId);
  if (!mission) return [];
  return mission.subMissions.filter((s) => s.id !== getBodyProject(body)?.id);
}

/**
 * Live world positions, written every frame by the meshes and read by the
 * camera rig. Module-level mutable refs on purpose: the rig needs the
 * current position of a moving body without re-rendering React.
 */
export const liveBodyPositions = new Map<string, THREE.Vector3>();
/** Mesh root per body, for click raycasting. */
export const liveBodyObjects = new Map<string, THREE.Object3D>();

export function readBodyPosition(id: string, out: THREE.Vector3): boolean {
  const pos = liveBodyPositions.get(id);
  if (!pos) return false;
  out.copy(pos);
  return true;
}
