"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useTranslation } from "@/lib/i18n/useTranslation";
import { getSubMissionCopy } from "@/lib/i18n/missionContent";
import {
  CONSTELLATION_STARS,
  NYXHEIM_BODIES,
  getBodyProject,
  getMoonBody,
  liveBodyObjects,
  liveBodyPositions,
  liveStarPositions,
  type NyxheimBody,
  type PlanetTextureKind,
} from "@/lib/nyxheim/bodies";
import {
  getPlanetBumpMap,
  getPlanetRoughnessMap,
  getPlanetTexture,
  getRingTexture,
} from "@/lib/nyxheim/textures";
import { useNyxheimStore } from "@/lib/nyxheim/useNyxheimStore";
import {
  NYXHEIM_SYSTEMS,
  systemIdOfBody,
  type NyxheimSystem,
} from "@/lib/nyxheim/systems";
import { isCoarsePointer, useNarrowViewport, useNyxheimSettings } from "@/lib/nyxheim/useNyxheimSettings";

/** Surface recipe per texture kind: base roughness (the roughness map
    varies around it), metalness, bump strength, atmosphere tint, and
    the faint emissive lift on the night side. No kind shares one flat
    0.9 roughness anymore — that single value, plus a flat color map and
    even light, is what made every planet read as the same plastic ball.
    Sun and accretion are never planet materials; they keep their
    defaults so the table stays total over PlanetTextureKind. */
const PLANET_MATERIALS: Record<
  PlanetTextureKind,
  {
    roughness: number;
    metalness: number;
    bumpScale: number;
    atmosphere: string | null;
    emissive: number;
  }
> = {
  duplica: { roughness: 0.8, metalness: 0.05, bumpScale: 0.05, atmosphere: "#2dd4bf", emissive: 0.06 },
  zermat: { roughness: 0.85, metalness: 0, bumpScale: 0.06, atmosphere: "#f90247", emissive: 0.05 },
  notebook: { roughness: 0.95, metalness: 0, bumpScale: 0.02, atmosphere: null, emissive: 0.04 },
  containers: { roughness: 0.6, metalness: 0.25, bumpScale: 0.04, atmosphere: null, emissive: 0.04 },
  aerial: { roughness: 0.85, metalness: 0.05, bumpScale: 0.05, atmosphere: "#f59e0b", emissive: 0.05 },
  yiza: { roughness: 0.85, metalness: 0, bumpScale: 0.05, atmosphere: "#84cc16", emissive: 0.05 },
  rock: { roughness: 1.0, metalness: 0, bumpScale: 0.08, atmosphere: null, emissive: 0.03 },
  paper: { roughness: 0.95, metalness: 0, bumpScale: 0.015, atmosphere: null, emissive: 0.04 },
  metal: { roughness: 0.55, metalness: 0.35, bumpScale: 0.03, atmosphere: null, emissive: 0.03 },
  sun: { roughness: 1, metalness: 0, bumpScale: 0, atmosphere: null, emissive: 0 },
  accretion: { roughness: 1, metalness: 0, bumpScale: 0, atmosphere: null, emissive: 0 },
};

/** A planet's surface: color map + matching bump relief + a roughness
    map that varies around the kind's base (the material roughness is 1
    so the map carries the value) + a faint emissive lift in the body's
    own hue, so the night side is never dead black. */
function PlanetMaterial({
  kind,
  texture,
  color,
}: {
  kind: PlanetTextureKind;
  texture: THREE.CanvasTexture;
  color: string;
}) {
  const params = PLANET_MATERIALS[kind];
  return (
    <meshStandardMaterial
      map={texture}
      bumpMap={getPlanetBumpMap(kind)}
      bumpScale={params.bumpScale}
      roughnessMap={getPlanetRoughnessMap(kind, params.roughness)}
      roughness={1}
      metalness={params.metalness}
      emissive={color}
      emissiveIntensity={params.emissive}
    />
  );
}

const ATMOSPHERE_VERTEX = `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ATMOSPHERE_FRAGMENT = `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  void main() {
    float rim = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 2.5);
    gl_FragColor = vec4(uColor, rim * uIntensity);
  }
`;

/** Fresnel atmosphere: a slightly larger backside shell whose additive
    glow hugs the planet's limb and fades outward — the planet reads as
    a ball of gas and rock instead of a billboard. The planet itself
    occludes the shell's bright center, so only the halo shows. */
function AtmosphereGlow({ size, color }: { size: number; color: string }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uIntensity: { value: 1.2 },
        },
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    [color]
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh material={material}>
      <sphereGeometry args={[size * 1.22, 48, 48]} />
    </mesh>
  );
}

/** Display name of a body in the current locale. */
export function useBodyName(body: NyxheimBody): string {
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

/**
 * Screen-space label offsets at universe level, one quadrant per
 * center destination: Nyxheim up, Certificaciones left, CV down and
 * Contacto right. The satellites already orbit Nyxheim with spread
 * angles and one shared angular speed; these fixed offsets keep the
 * tags apart on screen even when an orbit crosses the center, in
 * desktop and on a phone alike.
 */
const UNIVERSE_LABEL_OFFSETS: Record<string, [number, number]> = {
  base: [0, -44],
  certificaciones: [-20, -20],
  cv: [-18, 30],
  contacto: [36, 20],
  erebo: [0, -16],
};
const UNIVERSE_LABEL_OFFSETS_NARROW: Record<string, [number, number]> = {
  base: [34, -18],
  certificaciones: [0, 26],
  cv: [-36, 26],
  contacto: [30, 14],
  erebo: [18, -14],
};

function BodyLabel({ body }: { body: NyxheimBody }) {
  const name = useBodyName(body);
  const focus = useNyxheimStore((s) => s.focus);
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const hoveredId = useNyxheimStore((s) => s.hoveredId);
  const systemId = useNyxheimStore((s) => s.systemId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const labelMode = useNyxheimSettings((s) => s.labelMode);
  const narrow = useNarrowViewport();
  const focused = focusedId === body.id;
  // At universe level the system star carries the name; planet tags
  // would overlap across systems. Hover still reveals a planet name,
  // and inside its system every tag follows the label mode as before.
  if (body.missionId && systemId !== body.missionId && hoveredId !== body.id) {
    return null;
  }
  // Labels never paint above a panel or the welcome card: drei Html
  // elements sit in a higher z-range and used to cover their text. In
  // "hover" mode (default) only the hovered body's label is shown, so
  // labels stop overlapping each other in the overview.
  if (focusedId !== null || overviewOpen) return null;
  // Key destinations and the planets of the system you are inside are
  // always named: hover-only labels left Nyxheim, the satellites, Erebo
  // and every planet anonymous in the QA pass.
  const alwaysNamed =
    body.kind === "station" || body.kind === "cv" || body.kind === "contact" ||
    body.kind === "certs" || body.kind === "blackhole" ||
    (body.missionId !== undefined && systemId === body.missionId);
  if (labelMode === "hover" && hoveredId !== body.id && !alwaysNamed) return null;
  // On a phone the camera sits far back, so distanceFactor shrinks every
  // tag except Sol into an unreadable sliver that is still a focusable
  // button. Those tags are not mounted: the dock lists every destination
  // with a readable name. Sol stays, at a fixed screen size.
  // Center destinations keep their tags on a phone too, with the
  // quadrant offsets above: without them the satellites orbiting
  // Nyxheim are anonymous in the mobile universe.
  if (
    narrow &&
    body.kind !== "sun" &&
    body.kind !== "station" &&
    body.kind !== "blackhole" &&
    body.kind !== "cv" &&
    body.kind !== "contact" &&
    body.kind !== "certs"
  )
    return null;
  // On a coarse pointer that is still wide, "always" shows only the dock
  // destinations (plus the sun): all 19 labels at once overlap, and the
  // minor projects stay reachable by tapping the planet or the panel arrows.
  if (labelMode === "always" && isCoarsePointer() && !body.dock && body.kind !== "sun") {
    return null;
  }
  // The sun is scenery: its tag is a name only, never a button.
  // The tag never intercepts the pointer: in "hover" mode the drei Html
  // wrapper defaults to pointer-events auto, so an intercepting tag
  // would steal the canvas pointermove, clear the hover that showed it,
  // and flicker on and off under a still cursor.
  if (body.kind === "sun") {
    return (
      <Html center {...(narrow ? {} : { distanceFactor: 14 })} zIndexRange={[60, 0]} style={{ pointerEvents: "none" }}>
        <span className="pointer-events-none flex shrink-0 items-center gap-1.5 rounded-full border border-hud-border/70 bg-hud-bg/85 px-2.5 py-1 font-mono text-xs font-bold whitespace-nowrap text-foreground backdrop-blur-md">
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: body.color, boxShadow: `0 0 8px ${body.color}` }}
          />
          {name}
        </span>
      </Html>
    );
  }
  // In "hover" mode the tag must not intercept the pointer: hover is
  // governed by the 3D mesh (BodyMesh onPointerOver), and an intercepting
  // tag would steal the canvas pointermove, clear the hover that showed
  // it, and flicker on and off under a still cursor. The planet itself
  // stays clickable, so the tag needs no pointer in this mode. In
  // "always" mode visibility does not depend on hover, so the tag stays
  // a clickable button.
  return (
    <Html
      center
      {...(narrow ? {} : { distanceFactor: systemId ? 34 : 100 })}
      zIndexRange={[60, 0]}
      position={[0, body.size + (systemId ? 1.6 : body.kind === "station" ? 3.4 : body.kind === "cv" || body.kind === "certs" || body.kind === "contact" ? 2.2 : 3.2), 0]}
      style={labelMode === "hover" ? { pointerEvents: "none" } : undefined}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          focus(body.id);
        }}
        onPointerEnter={() => setHovered(body.id)}
        onPointerLeave={() => setHovered(null)}
        aria-label={name}
        data-body-label={body.id}
        className={`${labelMode === "hover" ? "pointer-events-none" : "pointer-events-auto"} flex shrink-0 items-center gap-1.5 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap backdrop-blur-md transition-colors hud-focus-ring md:px-2.5 md:py-1 md:text-xs ${
          focused
            ? "border-hud-cyan bg-hud-cyan/25 text-foreground"
            : "border-hud-border/70 bg-hud-bg/85 text-foreground hover:border-hud-cyan/60"
        }`}
        style={{
          boxShadow: focused ? "0 0 16px oklch(0.65 0.18 255 / 0.35)" : undefined,
          transform: (() => {
            const offset = !systemId
              ? (narrow ? UNIVERSE_LABEL_OFFSETS_NARROW : UNIVERSE_LABEL_OFFSETS)[body.id]
              : undefined;
            return offset ? `translate(${offset[0]}px, ${offset[1]}px)` : undefined;
          })(),
        }}
      >
        <span
          aria-hidden
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: body.color, boxShadow: `0 0 8px ${body.color}` }}
        />
        {name}
      </button>
    </Html>
  );
}

/** A moon, child of its planet: its own orbit around the planet. */
function MoonBody({ body, reduced }: { body: NyxheimBody; reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.Mesh>(null);
  const angleRef = useRef(body.orbitAngle);
  const texture = useMemo(() => getPlanetTexture(body.texture), [body.texture]);
  const atmosphere = PLANET_MATERIALS[body.texture].atmosphere;
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const setHovered = useNyxheimStore((s) => s.setHovered);

  useFrame((_, delta) => {
    if (!reduced) angleRef.current += body.orbitSpeed * delta;
    const a = angleRef.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        Math.cos(a) * body.orbitRadius,
        body.orbitY,
        Math.sin(a) * body.orbitRadius
      );
    }
    if (meshRef.current && !reduced) meshRef.current.rotation.y += body.spinSpeed * delta;
    if (groupRef.current) {
      groupRef.current.getWorldPosition(tmp);
      const pos = liveBodyPositions.get(body.id) ?? new THREE.Vector3();
      pos.copy(tmp);
      liveBodyPositions.set(body.id, pos);
    }
  });

  useEffect(() => {
    if (groupRef.current) liveBodyObjects.set(body.id, groupRef.current);
    return () => {
      liveBodyObjects.delete(body.id);
    };
  }, [body.id]);

  return (
    <group
      ref={groupRef}
      onPointerOver={(e) => {
        // Stop at the moon: without this the event would bubble to
        // the parent's group and show the parent's tag over the moon.
        e.stopPropagation();
        setHovered(body.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(null);
      }}
    >
      <mesh ref={meshRef}>
        <sphereGeometry args={[body.size, 32, 32]} />
        <PlanetMaterial kind={body.texture} texture={texture} color={body.color} />
      </mesh>
      {atmosphere && <AtmosphereGlow size={body.size} color={atmosphere} />}
      <BodyLabel body={body} />
    </group>
  );
}

/** The 7 certifications as small dots orbiting the cert hub. */
function CertDots({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const angleRef = useRef(0);
  const dots = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        angle: (i / 7) * Math.PI * 2,
        y: (i % 2 === 0 ? 0.5 : -0.5) * (0.3 + (i % 3) * 0.2),
      })),
    []
  );
  useFrame((_, delta) => {
    if (!reduced && groupRef.current) {
      angleRef.current += delta * 0.4;
      groupRef.current.rotation.y = angleRef.current;
    }
  });
  return (
    <group ref={groupRef}>
      {dots.map((d, i) => (
        <mesh
          key={i}
          position={[Math.cos(d.angle) * 2.1, d.y, Math.sin(d.angle) * 2.1]}
        >
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshBasicMaterial color="#fbbf24" />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Artificial satellite: everything that is not a project (CV, contact,
 * certifications) is human-made hardware orbiting Nyxheim at universe
 * level, never a planet and never inside a system. Solar panel wings,
 * a foil-wrapped bus in the body color, an antenna mast with a blinking
 * beacon. Certifications keep their 7 gold dots around the satellite.
 */
function ArtificialSatellite({ body, reduced }: { body: NyxheimBody; reduced: boolean }) {
  const beaconRef = useRef<THREE.MeshBasicMaterial>(null);
  const s = body.size;
  useFrame(({ clock }) => {
    if (beaconRef.current) {
      beaconRef.current.opacity = reduced
        ? 0.9
        : 0.35 + 0.65 * Math.abs(Math.sin(clock.elapsedTime * 2.2));
    }
  });
  const panelCells = [-1, 1].flatMap((side) =>
    [0, 1, 2].map((i) => ({ side, x: side * (s * 0.95 + i * s * 0.62) }))
  );
  return (
    <group rotation-z={0.18}>
      {/* Bus: metal box with a foil band in the body color. */}
      <mesh>
        <boxGeometry args={[s * 0.85, s * 0.85, s * 0.85]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.85} />
      </mesh>
      <mesh>
        <boxGeometry args={[s * 0.9, s * 0.34, s * 0.9]} />
        <meshStandardMaterial
          color={body.color}
          emissive={body.color}
          emissiveIntensity={0.25}
          roughness={0.45}
          metalness={0.6}
        />
      </mesh>
      {body.kind === "cv" && (
        /* The document plate on the bus: this satellite carries the CV. */
        <mesh position={[0, 0, s * 0.46]} rotation-z={-0.12}>
          <boxGeometry args={[s * 0.55, s * 0.7, 0.04]} />
          <meshStandardMaterial color="#ffffff" roughness={0.9} metalness={0} />
        </mesh>
      )}
      {/* Solar wings: three blue cells per side on a boom. */}
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.045, 0.045, s * 4.6, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.8} />
      </mesh>
      {panelCells.map(({ side, x }, i) => (
        <mesh key={i} position={[x, 0, 0]}>
          <boxGeometry args={[s * 0.56, 0.05, s * 0.95]} />
          <meshStandardMaterial
            color={side < 0 ? "#1e40af" : "#1d4ed8"}
            emissive="#1d4ed8"
            emissiveIntensity={0.18}
            roughness={0.35}
            metalness={0.5}
          />
        </mesh>
      ))}
      {/* Antenna mast, dish and blinking beacon in the body color. */}
      <mesh position={[0, s * 0.85, 0]}>
        <cylinderGeometry args={[0.035, 0.035, s * 0.9, 8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.7} />
      </mesh>
      <mesh position={[0, s * 1.05, 0]} rotation-x={Math.PI}>
        <coneGeometry args={[s * 0.42, s * 0.3, 24, 1, true]} />
        <meshStandardMaterial
          color="#e2e8f0"
          roughness={0.35}
          metalness={0.75}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, s * 1.38, 0]}>
        <sphereGeometry args={[0.11, 12, 12]} />
        <meshBasicMaterial ref={beaconRef} color={body.color} transparent />
      </mesh>
      {body.kind === "contact" && (
        /* Signal rings around the beacon: this satellite transmits. */
        <mesh position={[0, s * 1.38, 0]} rotation-x={Math.PI / 2.4}>
          <torusGeometry args={[s * 0.55, 0.03, 8, 48]} />
          <meshBasicMaterial color={body.color} transparent opacity={0.55} />
        </mesh>
      )}
      {body.kind === "certs" && <CertDots reduced={reduced} />}
    </group>
  );
}

function BodyMesh({ body, reduced }: { body: NyxheimBody; reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const angleRef = useRef(body.orbitAngle);
  const texture = useMemo(() => getPlanetTexture(body.texture), [body.texture]);
  const atmosphere = PLANET_MATERIALS[body.texture].atmosphere;
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const moonBody = getMoonBody(body.id);
  // Hover is governed here, from the 3D mesh: until now no mesh carried
  // pointer handlers, so hovering a planet never set hoveredId and its
  // tag could never appear in "hover" mode (only the constellation
  // stars had handlers). The group covers the whole body (sphere, rings,
  // halo) so the tag stays up while the cursor moves across it.
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const hoveredId = useNyxheimStore((s) => s.hoveredId);
  const selected = focusedId === body.id || hoveredId === body.id;

  useFrame((_, delta) => {
    if (body.kind === "sun") {
      // The sun sits at the origin; still publish it for the camera rig.
      const pos = liveBodyPositions.get(body.id) ?? new THREE.Vector3();
      pos.set(0, 0, 0);
      liveBodyPositions.set(body.id, pos);
      return;
    }
    if (!reduced) angleRef.current += body.orbitSpeed * delta;
    const a = angleRef.current;
    if (groupRef.current) {
      groupRef.current.position.set(
        Math.cos(a) * body.orbitRadius,
        body.orbitY,
        Math.sin(a) * body.orbitRadius
      );
    }
    if (spinRef.current && !reduced) spinRef.current.rotation.y += body.spinSpeed * delta;
    if (groupRef.current) {
      groupRef.current.getWorldPosition(tmp);
      const pos = liveBodyPositions.get(body.id) ?? new THREE.Vector3();
      pos.copy(tmp);
      liveBodyPositions.set(body.id, pos);
    }
  });

  useEffect(() => {
    // The sun is never registered: it does nothing on click, so the
    // camera rig raycast must never match it.
    if (body.kind === "sun") return;
    if (groupRef.current) liveBodyObjects.set(body.id, groupRef.current);
    return () => {
      liveBodyObjects.delete(body.id);
    };
  }, [body.id, body.kind]);

  const isSun = body.kind === "sun";

  return (
    <group
      ref={groupRef}
      position={isSun ? [0, 0, 0] : undefined}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(body.id);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(null);
      }}
    >
      <group ref={spinRef}>
        {isSun ? (
          <>
            <mesh>
              <sphereGeometry args={[body.size, 48, 48]} />
              <meshBasicMaterial map={texture} />
            </mesh>
            {/* Corona: two additive shells around the sun. Pure glow, so
                they never raycast: a glow shell must not steal the hover
                from a planet that happens to sit behind it (its tag would
                never show, only the sun's). */}
            <mesh raycast={() => null}>
              <sphereGeometry args={[body.size * 1.25, 32, 32]} />
              <meshBasicMaterial
                color="#ffb347"
                transparent
                opacity={0.18}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh raycast={() => null}>
              <sphereGeometry args={[body.size * 1.6, 32, 32]} />
              <meshBasicMaterial
                color="#ff8c00"
                transparent
                opacity={0.08}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            {/* The sun is the key light: distance falloff (decay 1) so
                the inner planets are bright and the outer ones dimmer,
                instead of the same flat light everywhere. At Duplica's
                orbit (11 units) this is ~2.4; at the edge (~36) ~0.7. */}
            <pointLight intensity={26} decay={1} color="#ffd9a0" />
          </>
        ) : body.kind === "blackhole" ? (
          <>
            {/* Erebo: a pure black sphere (the event horizon) wrapped by a
                bright accretion disk and a thin photon ring, Gargantua-style. */}
            <mesh>
              <sphereGeometry args={[body.size, 48, 48]} />
              <meshBasicMaterial color="#000000" />
            </mesh>
            <mesh rotation-x={Math.PI / 2.35}>
              <ringGeometry args={[body.size * 1.05, body.size * 2.6, 96]} />
              <meshBasicMaterial
                map={texture}
                transparent
                opacity={0.95}
                side={THREE.DoubleSide}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <mesh rotation-x={Math.PI / 2.35}>
              <torusGeometry args={[body.size * 1.02, 0.05, 12, 96]} />
              <meshBasicMaterial
                color="#fff7d6"
                transparent
                opacity={0.9}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            {/* Outer glow shell: pure glow, never a hover target, same as
                the sun's corona — it must not steal the hover from a body
                sitting behind it. */}
            <mesh raycast={() => null}>
              <sphereGeometry args={[body.size * 1.5, 32, 32]} />
              <meshBasicMaterial
                color="#ff8c1a"
                transparent
                opacity={0.16}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </>
        ) : body.kind === "station" ? (
          <>
            <mesh rotation-x={Math.PI / 2}>
              <torusGeometry args={[body.size, 0.2, 12, 64]} />
              <meshStandardMaterial
                color={body.color}
                emissive={body.color}
                emissiveIntensity={0.35}
                roughness={0.4}
                metalness={0.7}
              />
            </mesh>
            <mesh>
              <cylinderGeometry args={[body.size * 0.45, body.size * 0.45, 0.7, 24]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
            </mesh>
            <mesh>
              <sphereGeometry args={[body.size * 0.22, 16, 16]} />
              <meshBasicMaterial color={body.color} />
            </mesh>
            {/* Halo so the central station shines from the universe view.
                Pure glow, never a hover target, same as the sun corona. */}
            <mesh raycast={() => null}>
              <sphereGeometry args={[body.size * 1.45, 32, 32]} />
              <meshBasicMaterial
                color={body.color}
                transparent
                opacity={0.13}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <pointLight intensity={14} decay={1} color={body.color} />
          </>
        ) : body.kind === "certs" || body.kind === "cv" || body.kind === "contact" ? (
          <ArtificialSatellite body={body} reduced={reduced} />
        ) : (
          <>
            <mesh>
              <sphereGeometry args={[body.size, 48, 48]} />
              <PlanetMaterial kind={body.texture} texture={texture} color={body.color} />
            </mesh>
            {atmosphere && <AtmosphereGlow size={body.size} color={atmosphere} />}
            {body.ring && (
              <mesh rotation-x={Math.PI / 2.3}>
                <ringGeometry args={[body.size * 1.35, body.size * 2.1, 96]} />
                <meshBasicMaterial
                  map={getRingTexture()}
                  transparent
                  opacity={0.9}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            )}
          </>
        )}
      </group>
      {selected && body.kind !== "sun" && (
        <mesh rotation-x={Math.PI / 2.4} raycast={() => null}>
          <torusGeometry args={[body.size * 1.55 + 0.35, 0.045, 8, 72]} />
          <meshBasicMaterial color={body.color} transparent opacity={0.9} depthWrite={false} />
        </mesh>
      )}
      {moonBody && <MoonBody body={moonBody} reduced={reduced} />}
      <BodyLabel body={body} />
    </group>
  );
}

/**
 * Sinistra: one star per skill, but integrated into the system — every star
 * orbits the sun on the same inclined band the planets share, and stars of
 * the same category are joined by lines. The band weaves through the
 * planetary orbits instead of floating off in its own layer.
 */
const SINISTRA_TILT = 0.42;

/**
 * Below this camera distance a star (core + halo) shrinks in proportion to
 * its distance, so its apparent size never exceeds what it looks like at
 * this range. Farther away a star is exactly as before: from the overview
 * the closest star is ~7 units away, and the Sinistra focus sits 16 units
 * from its anchor star, so those views look the same — only a camera flown
 * right up to a star stops seeing a giant disc.
 */
const STAR_CLOSE_RANGE = 6;

/** Position on the tilted Sinistra band for a given orbit angle. */
function sinistraPosition(
  angle: number,
  radius: number,
  yBase: number,
  out: THREE.Vector3
): THREE.Vector3 {
  out.set(
    Math.cos(angle) * radius,
    Math.sin(angle) * radius * Math.sin(SINISTRA_TILT) + yBase,
    Math.sin(angle) * radius * Math.cos(SINISTRA_TILT)
  );
  return out;
}

function Constellation({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const focusSkill = useNyxheimStore((s) => s.focusSkill);
  const setHoveredSkill = useNyxheimStore((s) => s.setHoveredSkill);
  const hoveredSkillId = useNyxheimStore((s) => s.hoveredSkillId);
  const focusedSkillId = useNyxheimStore((s) => s.focusedSkillId);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const labelMode = useNyxheimSettings((s) => s.labelMode);
  const narrow = useNarrowViewport();
  const tmp = useMemo(() => new THREE.Vector3(), []);

  // Deterministic orbit per star (stable layout, no random jumps).
  const orbits = useMemo(
    () =>
      CONSTELLATION_STARS.map((_, i) => ({
        radius: 40 + ((i * 7) % 19),
        angle: (i / Math.max(1, CONSTELLATION_STARS.length - 1)) * Math.PI * 2 + (i % 5) * 0.35,
        speed: 0.004 + ((i * 3) % 7) * 0.0012,
        yBase: 18 + Math.sin(i * 1.7) * 3,
      })),
    []
  );
  const anglesRef = useRef(orbits.map((o) => o.angle));

  useFrame(({ camera, clock }, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const t = clock.getElapsedTime();
    group.children.forEach((child, i) => {
      const orbit = orbits[i];
      if (!orbit) return;
      if (!reduced) anglesRef.current[i] += orbit.speed * delta;
      sinistraPosition(anglesRef.current[i], orbit.radius, orbit.yBase, tmp);
      child.position.copy(tmp);
      liveStarPositions[i]?.copy(tmp);
      // Distance attenuation: shrink the star core and its halo when the
      // camera gets close, so neither ever blows up into a disc.
      const closeScale = THREE.MathUtils.clamp(
        camera.position.distanceTo(tmp) / STAR_CLOSE_RANGE,
        0,
        1
      );
      const core = child.children[0];
      if (core instanceof THREE.Mesh) core.scale.setScalar(closeScale);
      const halo = child.children[1];
      if (halo instanceof THREE.Mesh) halo.scale.setScalar(closeScale);
      if (!reduced) {
        const mesh = child.children[0] as THREE.Mesh | undefined;
        if (mesh) {
          const mat = mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = 0.65 + Math.sin(t * 1.6 + i * 0.9) * 0.3;
        }
      }
    });
  });

  return (
    <group ref={groupRef}>
      {CONSTELLATION_STARS.map((star, i) => {
        // Star name tags only ride the scene while no panel or welcome
        // card is open; with either open they would cover its text. The
        // label mode governs them like the body tags: in "always" mode
        // every star shows its name, in "hover" mode only the hovered
        // star does (they used to be hover-gated in both modes, so
        // "always" showed the planets but never the constellation).
        const showLabel =
          !narrow &&
          focusedId === null &&
          !overviewOpen &&
          (labelMode === "always" || hoveredSkillId === star.id);
        // Hover lights the star up — and so does being the focused
        // destination (deep link or click in the panel), so the star you
        // traveled to is always identifiable.
        const lit = hoveredSkillId === star.id || focusedSkillId === star.id;
        const initial = sinistraPosition(
          orbits[i].angle,
          orbits[i].radius,
          orbits[i].yBase,
          new THREE.Vector3()
        );
        return (
          <group key={star.id} position={[initial.x, initial.y, initial.z]}>
            <mesh
              onPointerOver={(e) => {
                e.stopPropagation();
                setHoveredSkill(star.id);
              }}
              onPointerOut={() => setHoveredSkill(null)}
              onClick={(e) => {
                e.stopPropagation();
                focusSkill(star.id);
              }}
            >
              <sphereGeometry args={[lit ? 0.3 : 0.2, 12, 12]} />
              <meshBasicMaterial color={lit ? "#ffffff" : star.color} transparent opacity={lit ? 1 : 0.9} />
            </mesh>
            {/* Hover/focus halo: the star lights up while its technology is hovered or focused. */}
            {(
              <mesh raycast={() => null}>
                <sphereGeometry args={[lit ? 0.5 : 0.34, 16, 16]} />
                <meshBasicMaterial
                  color={star.color}
                  transparent
                  opacity={lit ? 0.35 : 0.14}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}
            {/* The tag is a name only and never intercepts the pointer:
                the drei Html wrapper defaults to pointer-events auto, so
                without this the tag would steal the canvas pointermove,
                clear the star hover that showed it, and flicker on and
                off under a still cursor. */}
            {showLabel && (
              <Html center distanceFactor={12} zIndexRange={[55, 0]} style={{ pointerEvents: "none" }}>
                <span className="pointer-events-none rounded-full border border-hud-border/70 bg-hud-bg/90 px-2 py-0.5 font-mono text-xs font-bold whitespace-nowrap text-foreground backdrop-blur-md">
                  {star.name}
                </span>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** The Sinistra label rides the band so the constellation can be found and
    clicked in the scene, like any other body. */
function SinistraLabel({ reduced }: { reduced: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  const angleRef = useRef(-0.7);
  const focus = useNyxheimStore((s) => s.focus);
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const hoveredId = useNyxheimStore((s) => s.hoveredId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const labelMode = useNyxheimSettings((s) => s.labelMode);
  const narrow = useNarrowViewport();
  const { t } = useTranslation();
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    if (!reduced) angleRef.current += delta * 0.008;
    sinistraPosition(angleRef.current, 50, 18, tmp);
    groupRef.current?.position.copy(tmp);
  });

  // Hidden while a panel or the welcome card is open, like every other
  // label; in "hover" mode only while Sinistra itself is hovered.
  if (narrow) return null;
  if (focusedId !== null || overviewOpen) return null;
  void labelMode; void hoveredId;

  return (
    <group ref={groupRef}>
      <Html
        center
        distanceFactor={115}
        zIndexRange={[60, 0]}
        style={{ pointerEvents: "none" }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            focus("sinistra");
          }}
          onPointerEnter={() => setHovered("sinistra")}
          onPointerLeave={() => setHovered(null)}
          aria-label={t.nyxheim.sinistra}
          className="pointer-events-none flex shrink-0 items-center gap-1.5 rounded-full border border-hud-border/70 bg-hud-bg/85 px-2.5 py-1 font-mono text-xs font-bold whitespace-nowrap text-foreground backdrop-blur-md"
        >
          <span
            aria-hidden
            className="h-2 w-2 shrink-0 rounded-full bg-[#e0f2fe]"
            style={{ boxShadow: "0 0 8px #e0f2fe" }}
          />
          {t.nyxheim.sinistra}
        </button>
      </Html>
    </group>
  );
}


/** Soft radial glow texture, tinted per use: galaxy discs and nebulas. */
function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.25, "rgba(255,255,255,0.55)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.16)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}
let sharedGlow: THREE.CanvasTexture | null = null;
function getGlowTexture(): THREE.CanvasTexture {
  if (!sharedGlow) sharedGlow = glowTexture();
  return sharedGlow;
}

/** Deterministic pseudo random, so a galaxy keeps its shape every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * One system seen from outside the universe: a spiral galaxy, Milky Way
 * style. Luminous core, two winding arms of star dust, inclined disc.
 * No planets show at this level; entering the galaxy reveals the star
 * at the center with its planets in orbit. Click or tap enters.
 */
function SystemGalaxy({ system, reduced }: { system: NyxheimSystem; reduced: boolean }) {
  const { locale } = useTranslation();
  const enterSystem = useNyxheimStore((s) => s.enterSystem);
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const hoveredId = useNyxheimStore((s) => s.hoveredId);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const narrow = useNarrowViewport();
  const spinRef = useRef<THREE.Group>(null);
  const hovered = hoveredId === `system:${system.id}`;
  const R = system.galaxyRadius;

  const geometry = useMemo(() => {
    const rand = seeded(system.id.length * 7919 + Math.round(R * 100));
    const count = system.id === "black-sheep" ? 5600 : 4200;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const core = new THREE.Color("#fff6e0");
    const star = new THREE.Color(system.starColor);
    const nebula = new THREE.Color(system.nebulaColor);
    const outer = new THREE.Color("#93c5fd");
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const arm = i % 2;
      const inArm = rand() < 0.62;
      const r = Math.pow(rand(), 0.58) * R;
      const twist = r * 0.3;
      const spread = (rand() + rand() - 1) * (1.05 * (1 - r / R) + 0.22);
      const angle = inArm
        ? arm * Math.PI + twist + spread
        : rand() * Math.PI * 2;
      const thickness = (rand() + rand() - 1) * (1.5 * (1 - r / R) + 0.22);
      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = thickness;
      positions[i * 3 + 2] = Math.sin(angle) * r;
      const f = r / R;
      if (f < 0.22) c.copy(core).lerp(star, f / 0.22);
      else if (f < 0.62) c.copy(star).lerp(nebula, (f - 0.22) / 0.4);
      else c.copy(nebula).lerp(outer, (f - 0.62) / 0.38);
      const bright = 0.55 + rand() * 0.75;
      colors[i * 3] = c.r * bright;
      colors[i * 3 + 1] = c.g * bright;
      colors[i * 3 + 2] = c.b * bright;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [system.id, system.starColor, system.nebulaColor, R]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (!reduced && spinRef.current) spinRef.current.rotation.y += delta * 0.02;
  });

  const showLabel = focusedId === null && !overviewOpen;
  return (
    <group>
      <group rotation={system.galaxyTilt}>
        <group ref={spinRef}>
          <points geometry={geometry}>
            <pointsMaterial
              map={getGlowTexture()}
              size={hovered ? 0.46 : 0.4}
              vertexColors
              transparent
              opacity={0.95}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              sizeAttenuation
            />
          </points>
          {/* Dust disc under the arms: soft luminous body of the galaxy. */}
          <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
            <circleGeometry args={[R * 1.08, 64]} />
            <meshBasicMaterial
              map={getGlowTexture()}
              color={system.nebulaColor}
              transparent
              opacity={hovered ? 0.42 : 0.34}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} raycast={() => null}>
            <circleGeometry args={[R * 0.52, 48]} />
            <meshBasicMaterial
              map={getGlowTexture()}
              color={system.starColor}
              transparent
              opacity={0.62}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
        {/* Bright nucleus: the star that will sit at the center inside. */}
        <mesh raycast={() => null}>
          <sphereGeometry args={[1.15, 24, 24]} />
          <meshBasicMaterial color="#fff6e0" />
        </mesh>
        <mesh raycast={() => null}>
          <sphereGeometry args={[2.3, 24, 24]} />
          <meshBasicMaterial
            color={system.starColor}
            transparent
            opacity={hovered ? 0.32 : 0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Invisible disc: the whole galaxy is the door into the system. */}
        <mesh
          rotation-x={-Math.PI / 2}
          onClick={(e) => {
            if (e.delta > 6) return;
            e.stopPropagation();
            enterSystem(system.id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(`system:${system.id}`);
          }}
          onPointerOut={() => setHovered(null)}
        >
          <circleGeometry args={[R * 1.05, 48]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <pointLight intensity={18} decay={1} color={system.starColor} />
      {showLabel && (
        <Html
          center
          {...(narrow ? {} : { distanceFactor: 120 })}
          zIndexRange={[60, 0]}
          position={[0, R * 0.52 + 3.2, 0]}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              enterSystem(system.id);
            }}
            aria-label={system.name[locale]}
            className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-full border border-hud-border/70 bg-hud-bg/85 px-3 py-1 font-mono text-xs font-bold whitespace-nowrap text-foreground backdrop-blur-md transition-colors hud-focus-ring hover:border-hud-cyan/60"
          >
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: system.starColor, boxShadow: `0 0 8px ${system.starColor}` }}
            />
            {system.name[locale]}
          </button>
        </Html>
      )}
    </group>
  );
}

/**
 * Astral backdrop: soft nebulas and deep star dust behind everything,
 * at universe level and inside a system alike. Pure glow, far away,
 * never a pointer target and never competing with the labels.
 */
function AstralBackdrop({ reduced }: { reduced: boolean }) {
  const dustRef = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const rand = seeded(424243);
    const count = 1600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = ["#c7d2fe", "#a5f3fc", "#fbcfe8", "#fde68a"].map((h) => new THREE.Color(h));
    for (let i = 0; i < count; i++) {
      const r = 75 + rand() * 85;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.55;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 30;
      const c = palette[i % palette.length];
      const b = 0.35 + rand() * 0.65;
      colors[i * 3] = c.r * b;
      colors[i * 3 + 1] = c.g * b;
      colors[i * 3 + 2] = c.b * b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame((_, delta) => {
    if (!reduced && dustRef.current) dustRef.current.rotation.y += delta * 0.004;
  });
  const nebulas: { pos: [number, number, number]; scale: [number, number]; color: string; opacity: number }[] = [
    { pos: [-55, 26, -95], scale: [120, 70], color: "#4338ca", opacity: 0.3 },
    { pos: [60, 18, -100], scale: [110, 64], color: "#9d2c5f", opacity: 0.24 },
    { pos: [0, -42, -90], scale: [130, 66], color: "#0f766e", opacity: 0.22 },
    { pos: [-70, -18, -80], scale: [80, 50], color: "#1d4ed8", opacity: 0.2 },
    { pos: [72, -30, -85], scale: [86, 52], color: "#6d28d9", opacity: 0.22 },
  ];
  return (
    <group>
      {nebulas.map((n, i) => (
        <sprite key={i} position={n.pos} scale={[n.scale[0], n.scale[1], 1]} raycast={() => null}>
          <spriteMaterial
            map={getGlowTexture()}
            color={n.color}
            transparent
            opacity={n.opacity}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
      <points ref={dustRef} geometry={geometry} raycast={() => null}>
        <pointsMaterial
          map={getGlowTexture()}
          size={0.7}
          vertexColors
          transparent
          opacity={0.8}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

/**
 * A system's star, seen only from inside: it sits at the exact center
 * and every planet orbits it, key light included. From the universe
 * the same system is a spiral galaxy instead (SystemGalaxy).
 */
function SystemStar({ system }: { system: NyxheimSystem }) {
  const { locale } = useTranslation();
  const enterSystem = useNyxheimStore((s) => s.enterSystem);
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const systemId = useNyxheimStore((s) => s.systemId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const narrow = useNarrowViewport();
  const texture = useMemo(() => getPlanetTexture("sun"), []);
  const size = system.id === "black-sheep" ? 2.4 : 2.1;
  const inside = systemId === system.id;
  const showLabel = focusedId === null && !overviewOpen && inside && !narrow;

  return (
    <group>
      <mesh
        onClick={(e) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          if (!inside) enterSystem(system.id);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(`system:${system.id}`);
        }}
        onPointerOut={() => setHovered(null)}
      >
        <sphereGeometry args={[size, 48, 48]} />
        <meshBasicMaterial map={texture} color={system.id === "academia" ? "#fef9c3" : system.id === "ni-tan-tan" ? "#fff1f2" : "#fff7d6"} />
      </mesh>
      {/* Corona shells: pure glow, never a hover target. */}
      <mesh raycast={() => null}>
        <sphereGeometry args={[size * 1.25, 32, 32]} />
        <meshBasicMaterial
          color={system.starColor}
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh raycast={() => null}>
        <sphereGeometry args={[size * 1.6, 32, 32]} />
        <meshBasicMaterial
          color={system.starColor}
          transparent
          opacity={0.08}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <pointLight intensity={26} decay={1} color="#ffd9a0" />
      {showLabel && (
        <Html
          center
          {...(narrow ? {} : { distanceFactor: 44 })}
          zIndexRange={[60, 0]}
          position={[0, size + 3.4, 0]}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!inside) enterSystem(system.id);
            }}
            aria-label={system.name[locale]}
            className="pointer-events-auto flex shrink-0 items-center gap-1.5 rounded-full border border-hud-border/70 bg-hud-bg/85 px-3 py-1 font-mono text-xs font-bold whitespace-nowrap text-foreground backdrop-blur-md transition-colors hud-focus-ring hover:border-hud-cyan/60"
          >
            <span
              aria-hidden
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: system.starColor, boxShadow: `0 0 8px ${system.starColor}` }}
            />
            {system.name[locale]}
          </button>
        </Html>
      )}
    </group>
  );
}

/**
 * Ni Tan Tan's own crew running laps around their star: Darko, Luis
 * and Jones in the dash cycle from the studio landing sprites
 * (six frames each, cropped to a strip under public/img/ntt). They
 * run the outer lane, past Última Emisión's orbit, in formation.
 * The sprite flips when the lap carries them leftward on screen.
 */
const NTT_RUNNERS = [
  { id: "luis", src: "/img/ntt/luis-run.webp", aspect: 1, phase: -0.24 },
  { id: "darko", src: "/img/ntt/darko-run.webp", aspect: 400 / 256, phase: 0 },
  { id: "jones", src: "/img/ntt/jones-run.webp", aspect: 1, phase: 0.24 },
] as const;
const NTT_LAP_RADIUS = 19.2;
const NTT_LAP_Y = 2.3;

function NttRunner({
  runner,
  reduced,
}: {
  runner: (typeof NTT_RUNNERS)[number];
  reduced: boolean;
}) {
  const spriteRef = useRef<THREE.Sprite>(null);
  const materialRef = useRef<THREE.SpriteMaterial>(null);
  const initialAngle = 0.85 + runner.phase;
  const angleRef = useRef(initialAngle);
  const height = 4.2;
  const width = height * runner.aspect;
  const texture = useMemo(() => {
    const tex = new THREE.TextureLoader().load(runner.src);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(1 / 6, 1);
    return tex;
  }, [runner.src]);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(({ clock }, delta) => {
    const sprite = spriteRef.current;
    if (!sprite) return;
    if (!reduced) {
      angleRef.current += delta * 0.11;
      const frame =
        Math.floor(clock.elapsedTime * 12 + runner.phase * 10) % 6;
      if (materialRef.current?.map) {
        materialRef.current.map.offset.x = frame / 6;
      }
    }
    const a = angleRef.current;
    sprite.position.set(
      Math.cos(a) * NTT_LAP_RADIUS,
      NTT_LAP_Y +
        (reduced ? 0 : Math.abs(Math.sin(clock.elapsedTime * 12 + runner.phase * 10)) * 0.12),
      Math.sin(a) * NTT_LAP_RADIUS
    );
    // Dash sprites face right; flip on the leftward half of the lap.
    sprite.scale.set(-Math.sin(a) < 0 ? -width : width, height, 1);
  });

  return (
    <sprite
      ref={spriteRef}
      raycast={() => null}
      renderOrder={5}
      position={[
        Math.cos(initialAngle) * NTT_LAP_RADIUS,
        NTT_LAP_Y,
        Math.sin(initialAngle) * NTT_LAP_RADIUS,
      ]}
      scale={[width, height, 1]}
    >
      <spriteMaterial
        ref={materialRef}
        map={texture}
        transparent
        alphaTest={0.05}
        depthWrite={false}
      />
    </sprite>
  );
}

function NttRunners({ reduced }: { reduced: boolean }) {
  return (
    <group>
      {/* The lane they run: a faint pink ring past the outer planet. */}
      <mesh
        rotation-x={Math.PI / 2}
        position={[0, NTT_LAP_Y - 1.55, 0]}
        raycast={() => null}
      >
        <torusGeometry args={[NTT_LAP_RADIUS, 0.025, 8, 128]} />
        <meshBasicMaterial color="#f9a8d4" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      {NTT_RUNNERS.map((runner) => (
        <NttRunner key={runner.id} runner={runner} reduced={reduced} />
      ))}
    </group>
  );
}

export function NyxheimBodies({ reduced }: { reduced: boolean }) {
  const systemId = useNyxheimStore((s) => s.systemId);
  const bodies = NYXHEIM_BODIES.filter(
    (b) => b.kind !== "constellation" && b.kind !== "moon" && b.kind !== "sun"
  );
  const universeBodies = bodies.filter((b) => systemIdOfBody(b) === null);
  const inside = systemId !== null;
  return (
    <>
      <AstralBackdrop reduced={reduced} />
      {/* Universe bodies live only at universe level: Nyxheim at the
          center with CV, contact and certifications around it, Erebo
          at the edge. Inside a system none of them intrude. */}
      {!inside &&
        universeBodies.map((body) => (
          <BodyMesh key={body.id} body={body} reduced={reduced} />
        ))}
      {NYXHEIM_SYSTEMS.map((system) => (
        <group key={system.id} position={system.offset}>
          {!inside ? (
            <SystemGalaxy system={system} reduced={reduced} />
          ) : systemId === system.id ? (
            <>
              <SystemStar system={system} />
              {bodies
                .filter((b) => systemIdOfBody(b) === system.id)
                .map((body) => (
                  <BodyMesh key={body.id} body={body} reduced={reduced} />
                ))}
              {system.id === "ni-tan-tan" && <NttRunners reduced={reduced} />}
            </>
          ) : null}
        </group>
      ))}
      {!inside && <Constellation reduced={reduced} />}
      {!inside && <SinistraLabel reduced={reduced} />}
    </>
  );
}
