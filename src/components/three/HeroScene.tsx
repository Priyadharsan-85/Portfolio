"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import type { MotionValue } from "framer-motion";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import MeAvatar from "./MeAvatar";
import { pointer } from "./pointer";

function useGlowTexture(color: string) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, color);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [color]);
}

function Platform() {
  const ring = useRef<THREE.Mesh>(null);
  const ring2 = useRef<THREE.Mesh>(null);
  const glow = useGlowTexture("rgba(255,160,80,0.9)");
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.25;
    if (ring2.current) ring2.current.rotation.z -= dt * 0.15;
  });
  return (
    <group>
      <mesh position={[0, -0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.85, 0.92, 0.06, 64]} />
        <meshStandardMaterial color="#121524" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.86, 0.006, 8, 96]} />
        <meshBasicMaterial color="#ffb547" toneMapped={false} />
      </mesh>
      <mesh ref={ring} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.02, 1.035, 64, 1, 0, Math.PI * 1.4]} />
        <meshBasicMaterial color="#ff6b4a" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring2} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.18, 1.185, 64, 1, 0, Math.PI * 0.8]} />
        <meshBasicMaterial color="#7aa2ff" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial map={glow} transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

const HOLO_LINES = ["shadow-upgrade", "SyncForge", "Lantern", "VaultStream", "Red/Blue Room", "KanakkuPillai"];

type Fonts = { mono: string; display: string };

function drawHolo(ctx: CanvasRenderingContext2D, label: string, t: number, f: Fonts) {
  const W = 600;
  const H = 390;
  ctx.clearRect(0, 0, W, H);
  // panel
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "rgba(255,181,71,0.22)");
  bg.addColorStop(1, "rgba(122,162,255,0.12)");
  ctx.fillStyle = bg;
  ctx.strokeStyle = "rgba(255,190,110,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(4, 4, W - 8, H - 8, 26);
  ctx.fill();
  ctx.stroke();
  // scanlines
  ctx.fillStyle = "rgba(255,220,170,0.05)";
  for (let y = 8; y < H; y += 6) ctx.fillRect(6, y, W - 12, 2);
  // window dots + path
  ["#ff5d73", "#ffb547", "#5ef2c6"].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(34 + i * 22, 34, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = "rgba(244,237,226,0.65)";
  ctx.font = `500 20px ${f.mono}`;
  ctx.fillText("~/priyadharsan/portfolio", 110, 41);
  ctx.fillStyle = "rgba(244,237,226,0.55)";
  ctx.fillText("$ gh repo list --featured", 28, 98);
  // project name
  ctx.fillStyle = "#ffc46b";
  const text = "\u2192 " + label;
  let size = 44;
  ctx.font = `800 ${size}px ${f.display}`;
  while (ctx.measureText(text).width > W - 56 && size > 20) {
    size -= 2;
    ctx.font = `800 ${size}px ${f.display}`;
  }
  ctx.fillText(text, 28, 160);
  // bars
  [0.92, 0.68, 0.8, 0.5].forEach((w, i) => {
    const pulse = 0.85 + Math.sin(t * 2 + i) * 0.15;
    ctx.fillStyle = i % 2 ? "rgba(122,162,255,0.6)" : "rgba(255,181,71,0.7)";
    ctx.beginPath();
    ctx.roundRect(28, 200 + i * 26, (W - 56) * w * pulse, 10, 5);
    ctx.fill();
  });
  ctx.font = `500 20px ${f.mono}`;
  ctx.fillStyle = "rgba(244,237,226,0.7)";
  ctx.fillText("status: shipping", 28, 350);
  ctx.fillStyle = "#5ef2c6";
  ctx.fillText("\u25CF live", W - 130, 350);
}

function HoloPanel() {
  const ref = useRef<THREE.Group>(null);
  const fonts = useMemo<Fonts>(() => {
    // next/font exposes hashed family names through CSS variables on <body>
    const cs = getComputedStyle(document.body);
    return {
      mono: cs.getPropertyValue("--font-jetbrains").trim() || "monospace",
      display: cs.getPropertyValue("--font-syne").trim() || "sans-serif",
    };
  }, []);
  const holo = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 390;
    const ctx = canvas.getContext("2d")!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return { ctx, texture };
  }, []);
  const holoRef = useRef(holo);
  const last = useRef(-1);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    // redraw ~12 fps: plenty for the pulsing bars, cheap on the GPU
    const frame = Math.floor(t * 12);
    if (frame !== last.current) {
      last.current = frame;
      const h = holoRef.current;
      drawHolo(h.ctx, HOLO_LINES[Math.floor(t / 1.8) % HOLO_LINES.length], t, fonts);
      h.texture.needsUpdate = true;
    }
    if (!ref.current) return;
    ref.current.position.y = 1.5 + Math.sin(t * 1.3) * 0.03;
    ref.current.rotation.y = -0.5 + Math.sin(t * 0.6) * 0.04;
  });

  return (
    <group ref={ref} position={[0.92, 1.5, 0.55]} rotation={[0, -0.5, 0]}>
      <mesh>
        <planeGeometry args={[0.66, 0.43]} />
        <meshBasicMaterial map={holo.texture} transparent toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <pointLight color="#ffb547" intensity={0.8} distance={1.5} />
    </group>
  );
}

function FloatingShapes() {
  return (
    <>
      <Float speed={2} rotationIntensity={1.5} floatIntensity={1.2}>
        <mesh position={[-1.0, 1.95, -0.5]}>
          <torusKnotGeometry args={[0.13, 0.04, 96, 12]} />
          <meshStandardMaterial color="#ffb547" emissive="#ff7a2a" emissiveIntensity={0.6} metalness={0.5} roughness={0.2} />
        </mesh>
      </Float>
      <Float speed={1.5} rotationIntensity={2} floatIntensity={1.5}>
        <mesh position={[-0.95, 0.6, 0.3]}>
          <icosahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color="#7aa2ff" wireframe emissive="#7aa2ff" emissiveIntensity={1} />
        </mesh>
      </Float>
      <Float speed={2.4} rotationIntensity={2} floatIntensity={1}>
        <mesh position={[1.0, 0.45, -0.2]}>
          <octahedronGeometry args={[0.12, 0]} />
          <meshStandardMaterial color="#ff6b4a" emissive="#ff6b4a" emissiveIntensity={0.5} flatShading />
        </mesh>
      </Float>
      <Float speed={1.8} rotationIntensity={1} floatIntensity={2}>
        <mesh position={[0.5, 2.35, -0.6]}>
          <sphereGeometry args={[0.06, 24, 16]} />
          <meshStandardMaterial color="#5ef2c6" emissive="#5ef2c6" emissiveIntensity={1.2} />
        </mesh>
      </Float>
    </>
  );
}

function Rig({ progress }: { progress?: MotionValue<number> }) {
  const group = useRef<THREE.Group>(null);
  useFrame(({ camera, size }, dt) => {
    const narrow = size.width < 700;
    const p = progress?.get() ?? 0;
    const baseZ = narrow ? 5.6 : 4.7;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.25, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.35 + pointer.y * 0.12 + p * 0.6, 3, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, baseZ + p * 1.6, 3, dt);
    camera.lookAt(0.15, 1.12 + p * 0.25, 0);
    if (group.current) group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, p * 0.5, 4, dt);
  });
  return (
    <group ref={group}>
      <MeAvatar />
      <HoloPanel />
      <FloatingShapes />
    </group>
  );
}

export default function HeroScene({ progress, active = true }: { progress?: MotionValue<number>; active?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 1.35, 4.4], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <ambientLight intensity={0.45} color="#9aa3c8" />
      {/* golden-hour key light, like the photo */}
      <directionalLight position={[3, 4, 3]} intensity={2.6} color="#ffb070" />
      {/* cool rim */}
      <directionalLight position={[-3, 3, -3]} intensity={2.2} color="#7aa2ff" />
      <pointLight position={[0, 0.3, 1.2]} intensity={1.2} color="#ff8a5c" distance={4} />
      <hemisphereLight args={["#ffd2a0", "#1a1f3a", 0.5]} />
      <Suspense fallback={null}>
        <Rig progress={progress} />
        <Platform />
        <Sparkles count={60} scale={[4, 3, 2]} position={[0, 1.4, -0.5]} size={2.2} speed={0.35} color="#ffcf8a" />
        {/* embers rising from where the avatar dissolves into the platform */}
        <Sparkles count={45} scale={[1.5, 0.7, 0.6]} position={[0, 0.45, 0.15]} size={3} speed={0.8} color="#ffb547" noise={0.6} />
      </Suspense>
    </Canvas>
  );
}
