// client/src/components/Scene.tsx
import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Physics, RigidBody } from "@react-three/rapier";
import { Sky, Stars } from "@react-three/drei";
import * as THREE from "three";
import Office, { roomAt } from "./Office";
import Avatar3D from "./Avatar3D";
import type { Player, User } from "../lib/api";

export interface ControlState { joy: { x: number; y: number }; emote: string; sitting: boolean; teleport?: { x: number; z: number; n: number } }
const wibHour = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()));

function LocalPlayer({ user, controls, cameraMode, onMove }: any) {
  const body = useRef<any>(null), group = useRef<THREE.Group>(null!);
  const keys = useRef<Record<string, boolean>>({});
  const pos = useRef(new THREE.Vector3(0, 0, 8));
  const velY = useRef(0), yaw = useRef(Math.PI), camYaw = useRef(0), camPitch = useRef(0.42), zoom = useRef(9);
  const [moving, setMoving] = useState(false);
  const { camera, gl } = useThree();
  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
    const up = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    const wheel = (e: WheelEvent) => { zoom.current = THREE.MathUtils.clamp(zoom.current + e.deltaY * 0.01, 3, 18); };
    let drag = false, lx = 0, ly = 0;
    const pd = (e: PointerEvent) => { if (e.button === 2 || e.pointerType === "touch") { drag = true; lx = e.clientX; ly = e.clientY; } };
    const pm = (e: PointerEvent) => { if (!drag) return; camYaw.current -= (e.clientX - lx) * 0.006; camPitch.current = THREE.MathUtils.clamp(camPitch.current + (e.clientY - ly) * 0.004, 0.08, 1.2); lx = e.clientX; ly = e.clientY; };
    const pu = () => { drag = false; };
    addEventListener("keydown", down); addEventListener("keyup", up);
    gl.domElement.addEventListener("wheel", wheel); gl.domElement.addEventListener("pointerdown", pd);
    addEventListener("pointermove", pm); addEventListener("pointerup", pu);
    gl.domElement.addEventListener("contextmenu", (e) => e.preventDefault());
    return () => { removeEventListener("keydown", down); removeEventListener("keyup", up); removeEventListener("pointermove", pm); removeEventListener("pointerup", pu); };
  }, [gl]);
  useEffect(() => {
    if (controls.teleport) { pos.current.set(controls.teleport.x, 0, controls.teleport.z); }
  }, [controls.teleport?.n]);
  let acc = 0;
  useFrame((_, dt) => {
    const k = keys.current;
    let ix = controls.joy.x + (k["d"] || k["arrowright"] ? 1 : 0) - (k["a"] || k["arrowleft"] ? 1 : 0);
    let iz = controls.joy.y + (k["s"] || k["arrowdown"] ? 1 : 0) - (k["w"] || k["arrowup"] ? 1 : 0);
    const mag = Math.hypot(ix, iz);
    const isMoving = mag > 0.12 && !controls.sitting;
    if (isMoving !== moving) setMoving(isMoving);
    if (isMoving) {
      ix /= Math.max(1, mag); iz /= Math.max(1, mag);
      const sin = Math.sin(camYaw.current), cos = Math.cos(camYaw.current);
      const wx = ix * cos - iz * sin, wz = -ix * sin - iz * cos;
      const speed = k["shift"] ? 8.5 : 4.6;
      pos.current.x = THREE.MathUtils.clamp(pos.current.x + wx * speed * dt, -30, 30);
      pos.current.z = THREE.MathUtils.clamp(pos.current.z + wz * speed * dt, -18, 34);
      yaw.current = Math.atan2(wx, wz);
    }
    if ((k[" "] || k["spacebar"]) && pos.current.y <= 0.01) velY.current = 5.2;
    velY.current -= 14 * dt; pos.current.y = Math.max(0, pos.current.y + velY.current * dt);
    if (pos.current.y === 0) velY.current = 0;
    group.current.position.copy(pos.current);
    group.current.rotation.y = yaw.current;
    body.current?.setNextKinematicTranslation({ x: pos.current.x, y: pos.current.y + 0.9, z: pos.current.z });
    // kamera third / first person
    if (cameraMode === "first") {
      camera.position.set(pos.current.x, pos.current.y + 1.85, pos.current.z);
      camera.lookAt(pos.current.x - Math.sin(camYaw.current) * 5, pos.current.y + 1.6, pos.current.z - Math.cos(camYaw.current) * 5);
    } else {
      const d = zoom.current;
      camera.position.lerp(new THREE.Vector3(
        pos.current.x + Math.sin(camYaw.current) * Math.cos(camPitch.current) * d,
        pos.current.y + 1.6 + Math.sin(camPitch.current) * d,
        pos.current.z + Math.cos(camYaw.current) * Math.cos(camPitch.current) * d), 0.12);
      camera.lookAt(pos.current.x, pos.current.y + 1.4, pos.current.z);
    }
    acc += dt;
    if (acc > 0.12) { acc = 0; onMove([pos.current.x, pos.current.y, pos.current.z], yaw.current, roomAt(pos.current.x, pos.current.z)); }
  });
  return <>
    <RigidBody ref={body} type="kinematicPosition" colliders="cuboid" position={[0, 0.9, 8]}>
      <mesh visible={false}><boxGeometry args={[0.7, 1.8, 0.7]} /></mesh>
    </RigidBody>
    <group ref={group}>
      {cameraMode !== "first" && <Avatar3D avatar={user.avatar} name={user.name} status={user.status}
        moving={moving} sitting={controls.sitting} emote={controls.emote} typing={controls.sitting} />}
    </group>
  </>;
}

export default function Scene({ user, players, controls, cameraMode, quality, onMove, onNearClaude }: any) {
  const hour = wibHour(), night = hour < 6 || hour >= 18;
  const dpr: any = quality === "Low" ? 0.75 : quality === "Medium" ? 1 : quality === "High" ? [1, 2] : [1, 3];
  return (
    <Canvas shadows={quality !== "Low"} dpr={dpr} gl={{ antialias: quality !== "Low" }}
      camera={{ fov: 55, near: 0.1, far: 220, position: [0, 8, 20] }}>
      <color attach="background" args={[night ? "#0b1226" : "#bfe3ff"]} />
      <fog attach="fog" args={[night ? "#0b1226" : "#dff3ff", 55, 150]} />
      <ambientLight intensity={night ? 0.35 : 0.75} />
      <directionalLight position={[28, 38, 18]} intensity={night ? 0.25 : 2.4} color={night ? "#93c5fd" : "#fff2d9"}
        castShadow={quality !== "Low"} shadow-mapSize={[quality === "Ultra 4K" ? 4096 : 2048, quality === "Ultra 4K" ? 4096 : 2048]} />
      {night ? <Stars radius={90} depth={40} count={2500} factor={4} /> : <Sky sunPosition={[28, 38, 18]} />}
      <Physics gravity={[0, -9.81, 0]}>
        <Office night={night} />
        <LocalPlayer user={user} controls={controls} cameraMode={cameraMode} onMove={onMove} />
      </Physics>
      {/* NPC Asisten Muse AI di lobi */}
      <group position={[3.2, 0, 5]} onClick={onNearClaude}>
        <Avatar3D avatar={{ skin: "#f2c29b", hair: "#7c3aed", shirt: "#7c3aed", accessory: "headset" }}
          name="🤖 Muse AI" status="Asisten" emote="wave" />
        <pointLight position={[0, 2.6, 0]} intensity={8} distance={6} color="#c4b5fd" />
      </group>
      {players.map((p: Player) => (
        <group key={p.id} position={p.position} rotation={[0, p.rotation, 0]}>
          <Avatar3D avatar={p.avatar} name={p.name} status={p.status} sitting={p.sitting} emote={p.emote} />
        </group>
      ))}
    </Canvas>
  );
}
