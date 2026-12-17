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
          uIntensity: { value: 0.7 },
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

function BodyLabel({ body }: { body: NyxheimBody }) {
  const name = useBodyName(body);
  const focus = useNyxheimStore((s) => s.focus);
  const setHovered = useNyxheimStore((s) => s.setHovered);
  const focusedId = useNyxheimStore((s) => s.focusedId);
  const hoveredId = useNyxheimStore((s) => s.hoveredId);
  const overviewOpen = useNyxheimStore((s) => s.overviewOpen);
  const labelMode = useNyxheimSettings((s) => s.labelMode);
  const narrow = useNarrowViewport();
  const focused = focusedId === body.id;
  // Labels never paint above a panel or the welcome card: drei Html
  // elements sit in a higher z-range and used to cover their text. In
  // "hover" mode (default) only the hovered body's label is shown, so
  // labels stop overlapping each other in the overview.
  if (focusedId !== null || overviewOpen) return null;
  if (labelMode === "hover" && hoveredId !== body.id) return null;
  // On a phone the camera sits far back, so distanceFactor shrinks every
  // tag except Sol into an unreadable sliver that is still a focusable
  // button. Those tags are not mounted: the dock lists every destination
  // with a readable name. Sol stays, at a fixed screen size.
  if (narrow && body.kind !== "sun") return null;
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
      distanceFactor={14}
      zIndexRange={[60, 0]}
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
        className={`${labelMode === "hover" ? "pointer-events-none" : "pointer-events-auto"} flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-xs font-bold whitespace-nowrap backdrop-blur-md transition-colors hud-focus-ring ${
          focused
            ? "border-hud-cyan bg-hud-cyan/25 text-foreground"
            : "border-hud-border/70 bg-hud-bg/85 text-foreground hover:border-hud-cyan/60"
        }`}
        style={{ boxShadow: focused ? "0 0 16px oklch(0.65 0.18 255 / 0.35)" : undefined }}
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
                opacity={0.07}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          </>
        ) : body.kind === "station" ? (
          <>
            <mesh rotation-x={Math.PI / 2}>
              <torusGeometry args={[body.size, 0.14, 12, 48]} />
              <meshStandardMaterial color={body.color} roughness={0.4} metalness={0.7} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[body.size * 0.45, body.size * 0.45, 0.5, 24]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.8} />
            </mesh>
            <mesh>
              <sphereGeometry args={[body.size * 0.22, 16, 16]} />
              <meshBasicMaterial color={body.color} />
            </mesh>
          </>
        ) : body.kind === "satellite" ? (
          <>
            <mesh>
              <octahedronGeometry args={[body.size * 0.7]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.85} />
            </mesh>
            <mesh position={[body.size * 1.3, 0, 0]}>
              <boxGeometry args={[body.size * 1.1, 0.06, body.size * 0.7]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.4} metalness={0.4} />
            </mesh>
            <mesh position={[-body.size * 1.3, 0, 0]}>
              <boxGeometry args={[body.size * 1.1, 0.06, body.size * 0.7]} />
              <meshStandardMaterial color="#1d4ed8" roughness={0.4} metalness={0.4} />
            </mesh>
            <mesh position={[0, body.size * 0.9, 0]}>
              <cylinderGeometry args={[0.03, 0.03, body.size * 0.9, 8]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} metalness={0.7} />
            </mesh>
            <mesh position={[0, body.size * 1.4, 0]}>
              <sphereGeometry args={[0.09, 12, 12]} />
              <meshBasicMaterial color="#f87171" />
            </mesh>
          </>
        ) : body.kind === "cv" ? (
          <>
            <mesh>
              <cylinderGeometry args={[body.size, body.size, 0.18, 40]} />
              <PlanetMaterial kind={body.texture} texture={texture} color={body.color} />
            </mesh>
            <mesh position={[0, 0.14, 0]} rotation-y={0.4}>
              <boxGeometry args={[body.size * 1.1, 0.06, body.size * 0.8]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} metalness={0} />
            </mesh>
          </>
        ) : body.kind === "contact" ? (
          <>
            <mesh>
              <sphereGeometry args={[body.size, 32, 32]} />
              <meshStandardMaterial
                color={body.color}
                emissive={body.color}
                emissiveIntensity={0.55}
                roughness={0.4}
                metalness={0.1}
              />
            </mesh>
            <mesh rotation-x={Math.PI / 2.5}>
              <torusGeometry args={[body.size * 1.9, 0.04, 8, 64]} />
              <meshBasicMaterial color={body.color} transparent opacity={0.5} />
            </mesh>
          </>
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
            {body.kind === "certs" && <CertDots reduced={reduced} />}
          </>
        )}
      </group>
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
        radius: 13 + ((i * 7) % 17),
        angle: (i / Math.max(1, CONSTELLATION_STARS.length - 1)) * Math.PI * 2 + (i % 5) * 0.35,
        speed: 0.004 + ((i * 3) % 7) * 0.0012,
        yBase: Math.sin(i * 1.7) * 1.6,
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
              <sphereGeometry args={[lit ? 0.24 : 0.13, 12, 12]} />
              <meshBasicMaterial color={lit ? "#ffffff" : star.color} transparent opacity={lit ? 1 : 0.9} />
            </mesh>
            {/* Hover/focus halo: the star lights up while its technology is hovered or focused. */}
            {lit && (
              <mesh>
                <sphereGeometry args={[0.42, 16, 16]} />
                <meshBasicMaterial
                  color={star.color}
                  transparent
                  opacity={0.35}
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

/** Lines joining same-category stars of Sinistra, redrawn every frame from
    their live positions so the web moves with the orbits. */
function SinistraLines() {
  const geomRef = useRef<THREE.BufferGeometry>(null);
  const segments = useMemo(() => {
    const pairs: [number, number][] = [];
    const byCategory = new Map<string, number[]>();
    CONSTELLATION_STARS.forEach((s, i) => {
      const list = byCategory.get(s.category) ?? [];
      list.push(i);
      byCategory.set(s.category, list);
    });
    for (const list of byCategory.values()) {
      for (let k = 0; k < list.length - 1; k++) pairs.push([list[k], list[k + 1]]);
    }
    return pairs;
  }, []);
  const positions = useMemo(() => new Float32Array(segments.length * 2 * 3), [segments]);

  useFrame(() => {
    segments.forEach(([a, b], s) => {
      const pa = liveStarPositions[a];
      const pb = liveStarPositions[b];
      if (!pa || !pb) return;
      positions[s * 6] = pa.x;
      positions[s * 6 + 1] = pa.y;
      positions[s * 6 + 2] = pa.z;
      positions[s * 6 + 3] = pb.x;
      positions[s * 6 + 4] = pb.y;
      positions[s * 6 + 5] = pb.z;
    });
    const attr = geomRef.current?.attributes.position as THREE.BufferAttribute | undefined;
    if (attr) attr.needsUpdate = true;
  });

  return (
    <lineSegments frustumCulled={false}>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color="#67e8f9" transparent opacity={0.3} />
    </lineSegments>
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
    sinistraPosition(angleRef.current, 22, 1.4, tmp);
    groupRef.current?.position.copy(tmp);
  });

  // Hidden while a panel or the welcome card is open, like every other
  // label; in "hover" mode only while Sinistra itself is hovered.
  if (narrow) return null;
  if (focusedId !== null || overviewOpen) return null;
  if (labelMode === "hover" && hoveredId !== "sinistra") return null;

  return (
    <group ref={groupRef}>
      <Html
        center
        distanceFactor={14}
        zIndexRange={[60, 0]}
        style={labelMode === "hover" ? { pointerEvents: "none" } : undefined}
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
          className={`${labelMode === "hover" ? "pointer-events-none" : "pointer-events-auto"} flex shrink-0 items-center gap-1.5 rounded-full border border-hud-border/70 bg-hud-bg/85 px-2.5 py-1 font-mono text-xs font-bold whitespace-nowrap text-foreground backdrop-blur-md transition-colors hud-focus-ring hover:border-hud-cyan/60`}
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

export function NyxheimBodies({ reduced }: { reduced: boolean }) {
  const bodies = NYXHEIM_BODIES.filter(
    (b) => b.kind !== "constellation" && b.kind !== "moon"
  );
  return (
    <>
      {bodies.map((body) => (
        <BodyMesh key={body.id} body={body} reduced={reduced} />
      ))}
      <Constellation reduced={reduced} />
      <SinistraLines />
      <SinistraLabel reduced={reduced} />
    </>
  );
}
