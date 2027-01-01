// client/src/components/Office.tsx — kantor dari bentuk dasar Three.js, siap diganti model GLB
import { Text } from "@react-three/drei";
import { RigidBody } from "@react-three/rapier";

export const ROOMS = [
  { name: "Lobi", x: 0, z: 8, w: 18, d: 12, color: "#e0f2fe" },
  { name: "Ruang Kerja", x: -19, z: -6, w: 20, d: 18, color: "#fef3c7" },
  { name: "Ruang Meeting", x: 16, z: -12, w: 18, d: 12, color: "#dcfce7" },
  { name: "Ruang Direktur", x: 24, z: 6, w: 12, d: 12, color: "#fae8ff" },
  { name: "Ruang Santai", x: -21, z: 12, w: 14, d: 10, color: "#ffe4e6" },
  { name: "Pantry", x: -7, z: 15, w: 10, d: 8, color: "#ffedd5" },
  { name: "Musholla", x: 7, z: 15, w: 10, d: 8, color: "#ccfbf1" },
  { name: "Toilet", x: 19, z: 16, w: 8, d: 6, color: "#e2e8f0" },
  { name: "Parkiran", x: 6, z: 29, w: 34, d: 12, color: "#cbd5e1" },
  { name: "Taman", x: -22, z: 28, w: 18, d: 14, color: "#bbf7d0" },
];
export function roomAt(x: number, z: number) {
  return ROOMS.find((r) => Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2)?.name || "Lobi";
}
const Box = ({ p, s, c, r = 0.7 }: any) => (
  <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={r} /></mesh>
);
function Desk({ x, z, ry = 0 }: any) {
  return <group position={[x, 0, z]} rotation={[0, ry, 0]}>
    <Box p={[0, 0.75, 0]} s={[1.9, 0.09, 0.9]} c="#b45309" />
    {[[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]].map(([a, b], i) => <Box key={i} p={[a, 0.37, b]} s={[0.08, 0.74, 0.08]} c="#475569" />)}
    <Box p={[0, 1.12, -0.22]} s={[0.85, 0.52, 0.05]} c="#0f172a" r={0.25} />
    <Box p={[0, 1.12, -0.19]} s={[0.78, 0.45, 0.02]} c="#38bdf8" r={0.15} />
    <Box p={[0, 0.82, 0.18]} s={[0.7, 0.04, 0.26]} c="#1e293b" />
    <Box p={[0, 0.48, 0.85]} s={[0.55, 0.09, 0.55]} c="#2563eb" />
    <Box p={[0, 0.92, 1.1]} s={[0.55, 0.8, 0.09]} c="#1d4ed8" />
  </group>;
}
function Plant({ x, z }: any) {
  return <group position={[x, 0, z]}><Box p={[0, 0.3, 0]} s={[0.55, 0.6, 0.55]} c="#92400e" />
    <mesh position={[0, 1.15, 0]} castShadow><sphereGeometry args={[0.55, 14, 14]} /><meshStandardMaterial color="#16a34a" roughness={1} /></mesh></group>;
}
function Car({ x, z, c }: any) {
  return <group position={[x, 0, z]}>
    <Box p={[0, 0.55, 0]} s={[2, 0.65, 4.4]} c={c} r={0.3} />
    <Box p={[0, 1.12, -0.2]} s={[1.8, 0.55, 2.2]} c="#bae6fd" r={0.1} />
    {[[-0.95, -1.5], [0.95, -1.5], [-0.95, 1.5], [0.95, 1.5]].map(([a, b], i) =>
      <mesh key={i} position={[a, 0.36, b]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.36, 0.36, 0.25, 18]} /><meshStandardMaterial color="#111827" /></mesh>)}
  </group>;
}
export default function Office({ night }: { night: boolean }) {
  return <group>
    {/* lantai ruangan */}
    {ROOMS.map((r) => <group key={r.name}>
      <mesh position={[r.x, 0.01, r.z]} receiveShadow><boxGeometry args={[r.w, 0.05, r.d]} /><meshStandardMaterial color={r.color} roughness={0.35} metalness={0.05} /></mesh>
      <Text position={[r.x, 3.25, r.z - r.d / 2 + 0.4]} fontSize={0.55} color="#0f172a" anchorX="center">{r.name}</Text>
    </group>)}
    {/* dinding luar + partisi kaca */}
    <RigidBody type="fixed" colliders="cuboid">
      <Box p={[0, 1.6, -19]} s={[62, 3.2, 0.35]} c="#f8fafc" />
      <Box p={[-31, 1.6, 0]} s={[0.35, 3.2, 40]} c="#f8fafc" />
      <Box p={[31, 1.6, 0]} s={[0.35, 3.2, 40]} c="#f8fafc" />
      <Box p={[0, 1.6, 20]} s={[62, 3.2, 0.35]} c="#f8fafc" />
    </RigidBody>
    {[[-9, -6, 0.18, 18], [6, -12, 0.18, 12], [17, 6, 0.18, 12], [-13, 12, 0.18, 10]].map(([x, z, w, d], i) =>
      <mesh key={i} position={[x, 1.5, z]}><boxGeometry args={[w, 3, d]} /><meshPhysicalMaterial color="#bae6fd" transparent opacity={0.32} roughness={0.08} metalness={0.1} /></mesh>)}
    {/* meja kerja */}
    {[-25, -21, -17, -13].map((x) => [-11, -6, -1].map((z) => <Desk key={x + "-" + z} x={x} z={z} />))}
    <Desk x={24} z={3} ry={Math.PI} />
    {/* meja meeting + layar presentasi + whiteboard */}
    <Box p={[16, 0.78, -12]} s={[7, 0.14, 3]} c="#78350f" />
    {[-2.6, -0.9, 0.9, 2.6].map((a) => <group key={a}><Box p={[16 + a, 0.48, -14.1]} s={[0.6, 0.1, 0.6]} c="#059669" /><Box p={[16 + a, 0.48, -9.9]} s={[0.6, 0.1, 0.6]} c="#059669" /></group>)}
    <Box p={[16, 1.9, -17.7]} s={[6.5, 2.2, 0.12]} c="#0f172a" r={0.2} />
    <Box p={[16, 1.9, -17.62]} s={[6.2, 1.95, 0.04]} c="#e0f2fe" r={0.15} />
    {/* sofa santai, pantry, musholla, toilet */}
    <Box p={[-21, 0.55, 12]} s={[4.4, 0.8, 1.5]} c="#e11d48" /><Box p={[-21, 1.05, 12.75]} s={[4.4, 0.9, 0.35]} c="#be123c" />
    <Box p={[-7, 0.9, 17.8]} s={[7, 1.8, 1]} c="#f59e0b" /><Box p={[-7, 0.75, 14]} s={[3.4, 0.12, 1.5]} c="#92400e" />
    <mesh position={[7, 0.06, 15]} receiveShadow><boxGeometry args={[7, 0.06, 5]} /><meshStandardMaterial color="#047857" roughness={1} /></mesh>
    {[15.8, 18.2, 20.6].map((x) => <Box key={x} p={[x, 0.55, 17.6]} s={[1.1, 1.1, 1.1]} c="#ffffff" r={0.25} />)}
    {/* papan pengumuman lobi */}
    <Box p={[-5, 1.8, 2.2]} s={[4.6, 2, 0.14]} c="#7c2d12" /><Box p={[-5, 1.8, 2.3]} s={[4.3, 1.7, 0.04]} c="#fef9c3" />
    {/* tanaman, taman, parkiran */}
    {[[-28, 3], [28, -16], [-3, 18], [12, 3]].map(([x, z], i) => <Plant key={i} x={x} z={z} />)}
    {[-28, -23, -18].map((x) => <group key={x} position={[x, 0, 29]}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.22, 0.3, 2.2, 10]} /><meshStandardMaterial color="#78350f" /></mesh>
      <mesh position={[0, 3, 0]} castShadow><sphereGeometry args={[1.5, 16, 16]} /><meshStandardMaterial color="#15803d" roughness={1} /></mesh></group>)}
    <Car x={-2} z={29} c="#dc2626" /><Car x={4} z={29} c="#2563eb" /><Car x={10} z={29} c="#f59e0b" /><Car x={16} z={29} c="#e5e7eb" />
    {/* lampu ruangan */}
    {ROOMS.slice(0, 8).map((r) => <pointLight key={r.name} position={[r.x, 3.1, r.z]} intensity={night ? 28 : 7} distance={17} color="#fff7ed" />)}
  </group>;
}
