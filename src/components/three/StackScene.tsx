"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { MeshDistortMaterial, OrbitControls } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { allSkills } from "@/data/skills";

const COLORS = ["#ffb547", "#ff6b4a", "#7aa2ff", "#5ef2c6", "#ff5d73"];

function fibonacciSphere(n: number, r: number) {
  const pts: THREE.Vector3[] = [];
  const phi = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = phi * i;
    pts.push(new THREE.Vector3(Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r));
  }
  return pts;
}

type Label = { sprite: THREE.Sprite; base: THREE.Vector2 };

/** Draw each skill as a pill on a canvas texture: cheap, and no extra React roots. */
function makeLabels(): Label[] {
  const font = getComputedStyle(document.body).getPropertyValue("--font-manrope").trim() || "sans-serif";
  const px = 2; // supersample for crisp text
  return allSkills.map((skill, i) => {
    const c = document.createElement("canvas");
    const g = c.getContext("2d")!;
    g.font = `600 ${24 * px}px ${font}`;
    const w = Math.ceil(g.measureText(skill).width) + 40 * px;
    const h = 46 * px;
    c.width = w;
    c.height = h;
    g.font = `600 ${24 * px}px ${font}`;
    g.fillStyle = "rgba(13,15,26,0.78)";
    g.strokeStyle = `${COLORS[i % COLORS.length]}88`;
    g.lineWidth = 2 * px;
    g.beginPath();
    g.roundRect(px, px, w - 2 * px, h - 2 * px, h / 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#f4ede2";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(skill, w / 2, h / 2 + px);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    const sprite = new THREE.Sprite(mat);
    const height = 0.26;
    const base = new THREE.Vector2((w / h) * height, height);
    sprite.scale.set(base.x, base.y, 1);
    sprite.position.y = -0.2;
    sprite.renderOrder = 2;
    return { sprite, base };
  });
}

function Cloud() {
  const group = useRef<THREE.Group>(null);
  const points = useMemo(() => fibonacciSphere(allSkills.length, 2.35), []);
  const labels = useMemo(() => makeLabels(), []);
  const labelsRef = useRef(labels);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const world = useMemo(() => new THREE.Vector3(), []);

  useEffect(
    () => () =>
      labels.forEach(({ sprite }) => {
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }),
    [labels],
  );

  useFrame(({ camera }, dt) => {
    if (!group.current) return;
    group.current.rotation.y += dt * 0.12;
    const camDir = tmp.copy(camera.position).normalize();
    points.forEach((p, i) => {
      const l = labelsRef.current[i];
      const facing = world.copy(p).applyMatrix4(group.current!.matrixWorld).normalize().dot(camDir); // -1 back .. 1 front
      const o = THREE.MathUtils.mapLinear(facing, -1, 1, 0.1, 1);
      l.sprite.material.opacity = o;
      const k = 0.7 + o * 0.45;
      l.sprite.scale.set(l.base.x * k, l.base.y * k, 1);
    });
  });

  return (
    <group ref={group}>
      {points.map((p, i) => (
        <group key={allSkills[i]} position={p}>
          <mesh>
            <sphereGeometry args={[0.035, 12, 12]} />
            <meshBasicMaterial color={COLORS[i % COLORS.length]} toneMapped={false} />
          </mesh>
          <primitive object={labels[i].sprite} />
        </group>
      ))}
    </group>
  );
}

function Core() {
  const shell = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (shell.current) {
      shell.current.rotation.x += dt * 0.1;
      shell.current.rotation.y -= dt * 0.15;
    }
  });
  return (
    <>
      <mesh>
        <sphereGeometry args={[0.85, 64, 64]} />
        <MeshDistortMaterial color="#ff8a4a" emissive="#ff5a2a" emissiveIntensity={0.55} roughness={0.25} metalness={0.3} distort={0.38} speed={2} />
      </mesh>
      <mesh ref={shell}>
        <icosahedronGeometry args={[1.35, 1]} />
        <meshBasicMaterial color="#7aa2ff" wireframe transparent opacity={0.18} />
      </mesh>
    </>
  );
}

/** Pull the camera back on portrait screens so the whole sphere fits. */
function ResponsiveCamera() {
  useFrame(({ camera, size }, dt) => {
    const aspect = size.width / size.height;
    const z = aspect < 1 ? 6.8 / Math.max(aspect, 0.55) : 7;
    camera.position.setLength(THREE.MathUtils.damp(camera.position.length(), z, 4, dt));
  });
  return null;
}

export default function StackScene({ active = true }: { active?: boolean }) {
  // Drag-to-spin only with a mouse, so touch users can still scroll past the canvas.
  const finePointer = typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
  return (
    <Canvas dpr={[1, 1.75]} frameloop={active ? "always" : "never"} camera={{ position: [0, 0, 7], fov: 45 }} gl={{ alpha: true, antialias: true }}>
      <ambientLight intensity={0.5} />
      <pointLight position={[4, 3, 4]} intensity={40} color="#ffb070" />
      <pointLight position={[-4, -2, -3]} intensity={30} color="#7aa2ff" />
      <ResponsiveCamera />
      <Core />
      <Cloud />
      <OrbitControls enabled={finePointer} enableZoom={false} enablePan={false} rotateSpeed={0.6} />
    </Canvas>
  );
}
