"use client";

import { Stars } from "@react-three/drei";
import { NYXHEIM_BODIES } from "@/lib/nyxheim/bodies";
import { getSystem, systemIdOfBody } from "@/lib/nyxheim/systems";
import { useNyxheimStore } from "@/lib/nyxheim/useNyxheimStore";
import { NyxheimBodies } from "./NyxheimBodies";
import { NyxheimCameraRig } from "./NyxheimCameraRig";

/** Thin orbit guides around a center (readability, not to scale). */
function OrbitRings({
  center,
  radii,
  color = "#67e8f9",
  opacity = 0.16,
}: {
  center: [number, number, number];
  radii: number[];
  color?: string;
  opacity?: number;
}) {
  return (
    <group position={center}>
      {radii.map((r) => (
        <mesh key={r} rotation-x={Math.PI / 2} raycast={() => null}>
          <ringGeometry args={[r - 0.045, r + 0.045, 160]} />
          <meshBasicMaterial color={color} transparent opacity={opacity} side={2} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

export function NyxheimScene({ reduced }: { reduced: boolean }) {
  const systemId = useNyxheimStore((s) => s.systemId);
  const system = getSystem(systemId);
  // Orbit guides only exist where orbits exist: inside a system, one
  // ring per planet around its central star. At universe level the
  // systems are galaxies with no loose orbits, and only the small
  // retinue around Nyxheim keeps faint guides.
  const systemRadii = system
    ? NYXHEIM_BODIES.filter(
        (b) => b.orbitRadius > 0 && systemIdOfBody(b) === system.id
      ).map((b) => b.orbitRadius)
    : [];
  const universeRadii = NYXHEIM_BODIES.filter(
    (b) => b.dock && b.orbitRadius > 0 && b.orbitRadius < 20 && systemIdOfBody(b) === null
  ).map((b) => b.orbitRadius);

  return (
    <>
      <color attach="background" args={["#05070d"]} />
      <fog attach="fog" args={["#05070d", 140, 320]} />
      {/* Each system star is its key light (point light on the star
          mesh, with distance falloff): the ambient and the directional
          are only a faint fill, so the night side of every planet is
          actually dark and the terminator reads. */}
      <ambientLight intensity={0.5} color="#8fa5cc" />
      <directionalLight position={[16, 24, 10]} intensity={0.55} color="#fff1dc" />
      <directionalLight position={[20, 8, 30]} intensity={0.3} color="#6f9fff" />
      <Stars radius={190} depth={70} count={5600} factor={5} saturation={0.4} fade speed={reduced ? 0 : 0.5} />
      {system ? (
        <OrbitRings center={system.offset} radii={systemRadii} color={system.starColor} opacity={0.2} />
      ) : (
        <OrbitRings center={[0, 0, 0]} radii={universeRadii} opacity={0.08} />
      )}
      <NyxheimBodies reduced={reduced} />
      <NyxheimCameraRig reduced={reduced} />
    </>
  );
}
