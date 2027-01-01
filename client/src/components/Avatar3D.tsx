// client/src/components/Avatar3D.tsx — avatar dari bentuk dasar Three.js (siap diganti GLB)
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Text } from "@react-three/drei";
import * as THREE from "three";
import type { AvatarConfig } from "../lib/api";

export default function Avatar3D({ avatar, name, status, moving, sitting, emote, typing }: {
  avatar: AvatarConfig; name: string; status?: string; moving?: boolean;
  sitting?: boolean; emote?: string; typing?: boolean;
}) {
  const g = useRef<THREE.Group>(null!);
  const armL = useRef<THREE.Group>(null!), armR = useRef<THREE.Group>(null!);
  const legL = useRef<THREE.Group>(null!), legR = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const swing = moving ? Math.sin(t * 9) * 0.65 : 0;
    legL.current.rotation.x = sitting ? -1.45 : swing;
    legR.current.rotation.x = sitting ? -1.45 : -swing;
    armL.current.rotation.x = typing ? -0.9 + Math.sin(t * 14) * 0.18 : emote === "clap" ? -1.2 + Math.sin(t * 16) * 0.35 : -swing * 0.8;
    armR.current.rotation.x = typing ? -0.9 + Math.cos(t * 14) * 0.18
      : emote === "wave" ? -2.7 + Math.sin(t * 10) * 0.45
      : emote === "thumbs" ? -1.5 : emote === "clap" ? -1.2 - Math.sin(t * 16) * 0.35 : swing * 0.8;
    g.current.position.y = sitting ? -0.42 : moving ? Math.abs(Math.sin(t * 9)) * 0.06 : Math.sin(t * 2) * 0.015;
  });
  return (
    <group ref={g}>
      {/* kaki */}
      <group ref={legL} position={[-0.14, 0.82, 0]}><mesh position={[0, -0.36, 0]} castShadow><boxGeometry args={[0.2, 0.74, 0.24]} /><meshStandardMaterial color="#334155" roughness={0.8} /></mesh></group>
      <group ref={legR} position={[0.14, 0.82, 0]}><mesh position={[0, -0.36, 0]} castShadow><boxGeometry args={[0.2, 0.74, 0.24]} /><meshStandardMaterial color="#334155" roughness={0.8} /></mesh></group>
      {/* badan / baju */}
      <mesh position={[0, 1.18, 0]} castShadow><capsuleGeometry args={[0.31, 0.52, 6, 14]} /><meshStandardMaterial color={avatar.shirt} roughness={0.65} /></mesh>
      {/* lengan */}
      <group ref={armL} position={[-0.4, 1.42, 0]}><mesh position={[0, -0.3, 0]} castShadow><capsuleGeometry args={[0.1, 0.42, 4, 10]} /><meshStandardMaterial color={avatar.shirt} /></mesh>
        <mesh position={[0, -0.62, 0]}><sphereGeometry args={[0.1, 12, 12]} /><meshStandardMaterial color={avatar.skin} /></mesh></group>
      <group ref={armR} position={[0.4, 1.42, 0]}><mesh position={[0, -0.3, 0]} castShadow><capsuleGeometry args={[0.1, 0.42, 4, 10]} /><meshStandardMaterial color={avatar.shirt} /></mesh>
        <mesh position={[0, -0.62, 0]}><sphereGeometry args={[0.1, 12, 12]} /><meshStandardMaterial color={avatar.skin} /></mesh></group>
      {/* kepala, rambut, aksesoris */}
      <mesh position={[0, 1.86, 0]} castShadow><sphereGeometry args={[0.27, 24, 24]} /><meshStandardMaterial color={avatar.skin} roughness={0.55} /></mesh>
      <mesh position={[0, 1.98, -0.03]} castShadow><sphereGeometry args={[0.285, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55]} /><meshStandardMaterial color={avatar.hair} roughness={0.9} /></mesh>
      {avatar.accessory === "glasses" && <mesh position={[0, 1.88, 0.25]}><boxGeometry args={[0.42, 0.1, 0.03]} /><meshStandardMaterial color="#111827" /></mesh>}
      {avatar.accessory === "hat" && <mesh position={[0, 2.12, 0]} castShadow><cylinderGeometry args={[0.3, 0.34, 0.16, 20]} /><meshStandardMaterial color="#dc2626" /></mesh>}
      {avatar.accessory === "headset" && <mesh position={[0, 1.9, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.29, 0.035, 8, 24, Math.PI]} /><meshStandardMaterial color="#111827" /></mesh>}
      <Billboard position={[0, 2.42, 0]}>
        <Text fontSize={0.21} color="white" outlineWidth={0.025} outlineColor="#0f172a" anchorX="center">
          {name}{status ? ` • ${status}` : ""}{emote === "wave" ? " 👋" : emote === "clap" ? " 👏" : emote === "thumbs" ? " 👍" : ""}
        </Text>
      </Billboard>
    </group>
  );
}
