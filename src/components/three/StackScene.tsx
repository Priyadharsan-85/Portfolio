"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Html, MeshDistortMaterial, OrbitControls } from "@react-three/drei";
import { useMemo, useRef } from "react";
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

function Cloud() {
  const group = useRef<THREE.Group>(null);
  const labels = useRef<(HTMLDivElement | null)[]>([]);
  const points = useMemo(() => fibonacciSphere(allSkills.length, 2.35), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera }, dt) => {
    if (!group.current) return;
    group.current.rotation.y += dt * 0.12;
    const camDir = tmp.copy(camera.position).normalize();
    points.forEach((p, i) => {
      const el = labels.current[i];
      if (!el) return;
      const world = p.clone().applyMatrix4(group.current!.matrixWorld);
      const facing = world.normalize().dot(camDir); // -1 back .. 1 front
      const o = THREE.MathUtils.mapLinear(facing, -1, 1, 0.12, 1);
      el.style.opacity = o.toFixed(2);
      el.style.transform = `scale(${(0.7 + o * 0.45).toFixed(2)})`;
      el.style.filter = facing < -0.2 ? "blur(1.5px)" : "none";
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
          <Html center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
            <div
              ref={(el) => {
                labels.current[i] = el;
              }}
              style={{
                whiteSpace: "nowrap",
                padding: "4px 10px",
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                fontFamily: "var(--font-manrope), sans-serif",
                color: "#f4ede2",
                background: "rgba(13,15,26,0.7)",
                border: `1px solid ${COLORS[i % COLORS.length]}55`,
                transition: "filter .2s",
                marginTop: 22,
              }}
            >
              {allSkills[i]}
            </div>
          </Html>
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
