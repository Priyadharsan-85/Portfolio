"use client";

import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import type { MotionValue } from "framer-motion";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { pointer } from "./pointer";

const COUNT = 7000;
const FOV = 35;
const MORPH_SECONDS = 1.8;
const HOLD_SECONDS = 5;

// order: "</>", globe, DNA helix, knot, "GP" (labels live in Hero.tsx)
const SHAPE_COUNT = 5;

/* ---------- point clouds ---------- */

function rand(seed: number) {
  // small deterministic PRNG so every load looks the same
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function textCloud(text: string, font: string, width: number, r: () => number) {
  const W = 640;
  const H = 300;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  // read back on the CPU: avoids a GPU stall from getImageData
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  let size = 260;
  g.font = `800 ${size}px ${font}`;
  while (g.measureText(text).width > W * 0.92) g.font = `800 ${(size -= 8)}px ${font}`;
  g.fillText(text, W / 2, H / 2 + size * 0.04);
  const data = g.getImageData(0, 0, W, H).data;
  const filled: number[] = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) filled.push(x, y);
  const out = new Float32Array(COUNT * 3);
  const k = width / W;
  const n = filled.length / 2;
  for (let i = 0; i < COUNT; i++) {
    const j = Math.floor(r() * n) * 2;
    out[i * 3] = (filled[j] - W / 2 + (r() - 0.5) * 2) * k;
    out[i * 3 + 1] = -(filled[j + 1] - H / 2 + (r() - 0.5) * 2) * k;
    out[i * 3 + 2] = (r() - 0.5) * 0.28;
  }
  return out;
}

function globeCloud(r: () => number) {
  const out = new Float32Array(COUNT * 3);
  const shell = Math.floor(COUNT * 0.78);
  const R = 1.25;
  for (let i = 0; i < COUNT; i++) {
    let x, y, z;
    if (i < shell) {
      // fibonacci sphere, with points pulled onto latitude/longitude lines
      const t = (i + 0.5) / shell;
      const phi = Math.acos(1 - 2 * t);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const lat = Math.round((phi / Math.PI) * 8) / 8;
      const snap = r() < 0.35 ? lat * Math.PI : phi;
      x = R * Math.sin(snap) * Math.cos(theta);
      y = R * Math.cos(snap);
      z = R * Math.sin(snap) * Math.sin(theta);
    } else {
      // a tilted orbit ring
      const a = r() * Math.PI * 2;
      const rr = 1.85 + (r() - 0.5) * 0.06;
      x = Math.cos(a) * rr;
      y = Math.sin(a) * rr * 0.22;
      z = Math.sin(a) * rr;
      const tilt = 0.35;
      const ny = y * Math.cos(tilt) - z * Math.sin(tilt);
      z = y * Math.sin(tilt) + z * Math.cos(tilt);
      y = ny;
    }
    out.set([x, y, z], i * 3);
  }
  return out;
}

function helixCloud(r: () => number) {
  const out = new Float32Array(COUNT * 3);
  const L = 2.4;
  const R = 0.62;
  for (let i = 0; i < COUNT; i++) {
    const rung = r() < 0.22;
    const s = r();
    const y = (s - 0.5) * L;
    const a = s * Math.PI * 5.5;
    let x, z;
    if (rung) {
      const step = Math.round(s * 30) / 30;
      const ay = step * Math.PI * 5.5;
      const u = r() * 2 - 1;
      x = Math.cos(ay) * R * u;
      z = Math.sin(ay) * R * u;
      out.set([x, (step - 0.5) * L, z], i * 3);
      continue;
    }
    const strand = r() < 0.5 ? 0 : Math.PI;
    const j = 0.06;
    x = Math.cos(a + strand) * R + (r() - 0.5) * j;
    z = Math.sin(a + strand) * R + (r() - 0.5) * j;
    out.set([x, y + (r() - 0.5) * j, z], i * 3);
  }
  // lean it a little so it reads as 3D
  const lean = 0.35;
  for (let i = 0; i < COUNT; i++) {
    const x = out[i * 3];
    const y = out[i * 3 + 1];
    out[i * 3] = x * Math.cos(lean) - y * Math.sin(lean);
    out[i * 3 + 1] = x * Math.sin(lean) + y * Math.cos(lean);
  }
  return out;
}

function knotCloud(r: () => number) {
  const out = new Float32Array(COUNT * 3);
  const p = 2;
  const q = 3;
  const v = new THREE.Vector3();
  const next = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const bi = new THREE.Vector3();
  const at = (t: number, o: THREE.Vector3) => {
    const rr = 0.42 * (2 + Math.cos(q * t));
    return o.set(rr * Math.cos(p * t), rr * Math.sin(p * t), -0.42 * Math.sin(q * t));
  };
  for (let i = 0; i < COUNT; i++) {
    const t = r() * Math.PI * 2;
    at(t, v);
    at(t + 0.01, next);
    tangent.subVectors(next, v).normalize();
    normal.set(0, 0, 1).cross(tangent).normalize();
    bi.crossVectors(tangent, normal);
    const a = r() * Math.PI * 2;
    const rad = 0.17 * Math.sqrt(r());
    v.addScaledVector(normal, Math.cos(a) * rad).addScaledVector(bi, Math.sin(a) * rad);
    out.set([v.x, v.y, v.z], i * 3);
  }
  return out;
}

/* ---------- shaders ---------- */

const vertex = /* glsl */ `
  attribute vec3 aFrom;
  attribute vec3 aTo;
  attribute vec3 aDir;
  attribute float aRand;
  uniform float uMorph;
  uniform float uTime;
  uniform float uScatter;
  uniform float uSize;
  uniform float uScale;
  uniform vec3 uPointer;
  uniform float uPointerOn;
  varying vec3 vColor;
  varying float vGlow;

  void main() {
    float t = clamp(uMorph * 1.5 - aRand * 0.5, 0.0, 1.0);
    t = t * t * (3.0 - 2.0 * t);
    vec3 p = mix(aFrom, aTo, t);
    // burst outwards mid-morph, then settle
    p += aDir * sin(t * 3.14159) * (0.55 + aRand * 0.6);
    // idle shimmer
    p += aDir * 0.02 * sin(uTime * 1.7 + aRand * 40.0);
    // scroll scatters the sculpture
    p += aDir * uScatter * (1.5 + aRand * 2.5);

    // push particles away from the cursor
    vec3 d = p - uPointer;
    float dist = length(d);
    float f = smoothstep(0.75, 0.0, dist) * uPointerOn;
    p += normalize(d + vec3(0.0001)) * f * 0.5;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * uScale * (0.55 + aRand * 0.9) / -mv.z;

    vec3 amber = vec3(1.0, 0.71, 0.28);
    vec3 coral = vec3(1.0, 0.42, 0.29);
    vec3 cream = vec3(1.0, 0.93, 0.85);
    vec3 sky = vec3(0.48, 0.64, 1.0);
    float h = clamp(p.y * 0.35 + 0.5, 0.0, 1.0);
    vec3 c = mix(coral, amber, h);
    c = mix(c, cream, step(0.86, aRand));
    c = mix(c, sky, step(aRand, 0.08));
    vColor = c;
    vGlow = f;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vGlow;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.0, r);
    gl_FragColor = vec4(vColor * (1.0 + vGlow * 1.6), a * 0.85);
  }
`;

/* ---------- scene ---------- */

function Sculpture({ progress, onShape }: { progress?: MotionValue<number>; onShape?: (i: number) => void }) {
  const group = useRef<THREE.Group>(null);

  const { geometry, material, shapes } = useMemo(() => {
    const font = getComputedStyle(document.body).getPropertyValue("--font-syne").trim() || "sans-serif";
    const r = rand(7);
    const shapes = [
      textCloud("</>", font, 3.4, r),
      globeCloud(r),
      helixCloud(r),
      knotCloud(r),
      textCloud("GP", font, 3.0, r),
    ];
    const g = new THREE.BufferGeometry();
    // start from a loose cloud so the first shape "assembles" on load
    const start = new Float32Array(COUNT * 3);
    const dirs = new Float32Array(COUNT * 3);
    const rnd = new Float32Array(COUNT);
    const v = new THREE.Vector3();
    for (let i = 0; i < COUNT; i++) {
      v.randomDirection();
      dirs.set([v.x, v.y, v.z], i * 3);
      start.set([v.x * 4 * r(), v.y * 4 * r(), v.z * 4 * r()], i * 3);
      rnd[i] = r();
    }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    g.setAttribute("aFrom", new THREE.BufferAttribute(start, 3));
    g.setAttribute("aTo", new THREE.BufferAttribute(shapes[0].slice(), 3));
    g.setAttribute("aDir", new THREE.BufferAttribute(dirs, 3));
    g.setAttribute("aRand", new THREE.BufferAttribute(rnd, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);

    const m = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uMorph: { value: 0 },
        uTime: { value: 0 },
        uScatter: { value: 0 },
        uSize: { value: 0.03 },
        uScale: { value: 800 },
        uPointer: { value: new THREE.Vector3(99, 99, 99) },
        uPointerOn: { value: 0 },
      },
    });
    return { geometry: g, material: m, shapes };
  }, []);

  const state = useRef({ geometry, material, shapes, idx: 0, morph: 0, held: 0, hover: false, pointerOn: 0 });

  const morphTo = (next: number) => {
    const s = state.current;
    if (s.morph < 1) return;
    const from = s.geometry.getAttribute("aFrom") as THREE.BufferAttribute;
    const to = s.geometry.getAttribute("aTo") as THREE.BufferAttribute;
    (from.array as Float32Array).set(to.array as Float32Array);
    (to.array as Float32Array).set(s.shapes[next]);
    from.needsUpdate = true;
    to.needsUpdate = true;
    s.idx = next;
    s.morph = 0;
    s.held = 0;
    onShape?.(next);
  };

  useFrame(({ clock, size, gl, camera }, dt) => {
    const s = state.current;
    const u = s.material.uniforms;
    const t = clock.elapsedTime;
    u.uTime.value = t;
    s.morph = Math.min(1, s.morph + dt / MORPH_SECONDS);
    u.uMorph.value = s.morph;
    if (s.morph >= 1 && (s.held += dt) > HOLD_SECONDS && !s.hover) morphTo((s.idx + 1) % SHAPE_COUNT);
    u.uScatter.value = Math.max(0, (progress?.get() ?? 0) - 0.15) * 1.2;
    u.uScale.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    s.pointerOn = THREE.MathUtils.damp(s.pointerOn, s.hover ? 1 : 0, 6, dt);
    u.uPointerOn.value = s.pointerOn;

    const narrow = size.width < 700;
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.35, 3, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.y * 0.25, 3, dt);
    camera.position.z = narrow ? 6.4 : 5.4;
    camera.lookAt(0, 0, 0);

    if (group.current) {
      // gentle rocking keeps text shapes readable while still showing depth
      group.current.rotation.y = Math.sin(t * 0.45) * 0.45;
      group.current.rotation.x = Math.sin(t * 0.3) * 0.12;
    }
  });

  const local = useRef(new THREE.Vector3());
  const onMove = (e: ThreeEvent<PointerEvent>) => {
    const s = state.current;
    s.hover = true;
    if (group.current) {
      local.current.copy(e.point);
      group.current.worldToLocal(local.current);
      s.material.uniforms.uPointer.value.copy(local.current);
    }
  };

  return (
    <>
      <group ref={group}>
        <points geometry={geometry} material={material} frustumCulled={false} />
      </group>
      {/* invisible hit plane for cursor + clicks */}
      <mesh
        onPointerMove={onMove}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => {
          state.current.hover = false;
          document.body.style.cursor = "";
        }}
        onClick={() => morphTo((state.current.idx + 1) % SHAPE_COUNT)}
      >
        <planeGeometry args={[9, 7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </>
  );
}

function Halo() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d")!;
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, "rgba(255,150,80,0.4)");
    grd.addColorStop(0.4, "rgba(255,107,74,0.08)");
    grd.addColorStop(0.7, "rgba(0,0,0,0)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  return (
    <mesh position={[0, 0, -1.2]}>
      <planeGeometry args={[5, 5]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

export default function HeroScene({
  progress,
  active = true,
  onShape,
}: {
  progress?: MotionValue<number>;
  active?: boolean;
  onShape?: (i: number) => void;
}) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 5.4], fov: FOV }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <Halo />
      <Sculpture progress={progress} onShape={onShape} />
      <Sparkles count={70} scale={[6, 4, 3]} position={[0, 0, -1]} size={2} speed={0.3} color="#ffcf8a" />
    </Canvas>
  );
}
