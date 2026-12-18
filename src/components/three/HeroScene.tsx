"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { pointer } from "./pointer";

/*
 * The hero's ship: a small procedural spacecraft, the vessel for the scroll
 * journey from deep space down to Earth. Move the cursor to steer, click to
 * fire the boosters. Scrolling tips its nose down toward Earth.
 */

const EXHAUST = 900;
const STREAKS = 140;
const ROCKS = 16;
const BASE_YAW = -1.95;
const BASE_PITCH = 0.12;

type Sim = { thrust: number; boostReq: boolean; boostUntil: number; lurch: number; yaw: number; pitch: number; roll: number };

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glowTexture(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.25, outer);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- ship geometry (nose along +Z) ---------- */

function useShipGeometry() {
  return useMemo(() => {
    const profile = [
      [0, -1.3],
      [0.3, -1.26],
      [0.4, -1.0],
      [0.44, -0.35],
      [0.42, 0.3],
      [0.34, 0.8],
      [0.2, 1.18],
      [0.07, 1.42],
      [0, 1.47],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const hull = new THREE.LatheGeometry(profile, 48);
    hull.rotateX(Math.PI / 2);
    hull.scale(1, 0.78, 1);
    hull.computeVertexNormals();

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.25, 0.45);
    wingShape.lineTo(1.55, -0.55);
    wingShape.lineTo(1.72, -0.95);
    wingShape.lineTo(0.25, -1.05);
    wingShape.closePath();
    const wing = new THREE.ExtrudeGeometry(wingShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    wing.rotateX(Math.PI / 2);
    wing.translate(0, -0.02, 0);

    const finShape = new THREE.Shape();
    finShape.moveTo(-1.1, 0);
    finShape.lineTo(-0.35, 0);
    finShape.lineTo(-0.88, 0.72);
    finShape.lineTo(-1.18, 0.74);
    finShape.closePath();
    const fin = new THREE.ExtrudeGeometry(finShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    fin.rotateY(-Math.PI / 2);
    fin.translate(-0.02, 0.22, 0);

    const canopy = new THREE.SphereGeometry(0.25, 32, 16);
    canopy.scale(0.95, 0.62, 2.1);

    const nacelle = new THREE.CylinderGeometry(0.15, 0.17, 1.0, 24);
    nacelle.rotateX(Math.PI / 2);
    const nozzle = new THREE.CylinderGeometry(0.13, 0.19, 0.2, 24, 1, true);
    nozzle.rotateX(Math.PI / 2);
    const band = new THREE.CylinderGeometry(0.447, 0.447, 0.07, 48, 1, true);
    band.rotateX(Math.PI / 2);
    band.scale(1, 0.78, 1);
    const pod = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 12);
    pod.rotateX(Math.PI / 2);
    return { hull, wing, fin, canopy, nacelle, nozzle, band, pod };
  }, []);
}

// engine exits in ship space: two nacelles and the main hull engine
const NOZZLES = [new THREE.Vector3(0.43, -0.06, -1.45), new THREE.Vector3(-0.43, -0.06, -1.45), new THREE.Vector3(0, 0, -1.36)];

/* ---------- exhaust particles (world space) ---------- */

const exhaustVert = /* glsl */ `
  attribute float aAge;
  attribute float aSeed;
  uniform float uSize;
  uniform float uPix;
  varying float vAge;
  void main() {
    vAge = aAge;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float s = mix(1.0, 0.35, aAge) * (0.6 + aSeed * 0.8);
    gl_PointSize = aAge >= 1.0 ? 0.0 : uSize * s * uPix / -mv.z;
  }
`;
const exhaustFrag = /* glsl */ `
  varying float vAge;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 col = mix(vec3(1.0, 0.96, 0.85), vec3(1.0, 0.6, 0.22), smoothstep(0.0, 0.25, vAge));
    col = mix(col, vec3(0.55, 0.32, 0.95), smoothstep(0.45, 1.0, vAge));
    gl_FragColor = vec4(col, a * (1.0 - vAge) * 0.9);
  }
`;

function Ship({ simRef, progress }: { simRef: RefObject<Sim>; progress?: MotionValue<number> }) {
  const geo = useShipGeometry();
  const ship = useRef<THREE.Group>(null);
  const glowL = useRef<THREE.Sprite>(null);
  const glowR = useRef<THREE.Sprite>(null);
  const glowC = useRef<THREE.Sprite>(null);
  const navL = useRef<THREE.Sprite>(null);
  const navR = useRef<THREE.Sprite>(null);
  const strobe = useRef<THREE.Sprite>(null);
  const engineLight = useRef<THREE.PointLight>(null);
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const tex = useMemo(
    () => ({
      engine: glowTexture("rgba(255,245,220,1)", "rgba(255,140,60,0.55)"),
      red: glowTexture("rgba(255,120,120,1)", "rgba(255,40,60,0.5)"),
      green: glowTexture("rgba(150,255,190,1)", "rgba(40,255,140,0.5)"),
      white: glowTexture("rgba(255,255,255,1)", "rgba(200,220,255,0.5)"),
    }),
    [],
  );

  const exhaust = useMemo(() => {
    const pos = new Float32Array(EXHAUST * 3);
    const age = new Float32Array(EXHAUST).fill(1);
    const seed = new Float32Array(EXHAUST);
    const rnd = seeded(7);
    for (let i = 0; i < EXHAUST; i++) seed[i] = rnd();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aAge", new THREE.BufferAttribute(age, 1));
    g.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: exhaustVert,
      fragmentShader: exhaustFrag,
      uniforms: { uSize: { value: 0.22 }, uPix: { value: 800 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { g, m, vel: new Float32Array(EXHAUST * 3), life: new Float32Array(EXHAUST).fill(1), next: 0, carry: 0, rnd };
  }, []);
  const ex = useRef(exhaust);
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), fwd: new THREE.Vector3(), q: new THREE.Quaternion() }), []);
  const size = useThree((s) => s.size);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const s = simRef.current;
    const g = ship.current;
    if (!g) return;
    const p = progress?.get() ?? 0;

    if (s.boostReq) {
      s.boostReq = false;
      s.boostUntil = t + 1.4;
    }
    // thrust: idle hum, boosted for a moment after a click
    const boosting = t < s.boostUntil;
    s.thrust = THREE.MathUtils.damp(s.thrust, boosting ? 1 : 0.28, boosting ? 6 : 1.6, dt);
    s.lurch = THREE.MathUtils.damp(s.lurch, boosting ? 0.35 : 0, boosting ? 5 : 2, dt);

    // steering follows the page-wide cursor, banking into turns
    const yawT = BASE_YAW + pointer.x * 0.38;
    const pitchT = BASE_PITCH - pointer.y * 0.28 + p * 0.7;
    const prevYaw = s.yaw;
    s.yaw = THREE.MathUtils.damp(s.yaw, yawT, 2.4, dt);
    s.pitch = THREE.MathUtils.damp(s.pitch, pitchT, 2.4, dt);
    const turn = (s.yaw - prevYaw) / Math.max(dt, 1e-4);
    s.roll = THREE.MathUtils.damp(s.roll, THREE.MathUtils.clamp(turn * 0.9, -0.7, 0.7), 3, dt);
    g.rotation.set(s.pitch, s.yaw, s.roll + Math.sin(t * 0.8) * 0.05, "YXZ");

    tmp.fwd.set(0, 0, 1).applyQuaternion(g.quaternion);
    const narrow = size.width < 520;
    // sit left of centre so the exhaust trail stays inside the frame
    g.position.set(-0.45 + pointer.x * 0.3, pointer.y * 0.2 + Math.sin(t * 1.2) * 0.08 - p * 1.2, 0).addScaledVector(tmp.fwd, s.lurch);
    if (boosting && !reduced) g.position.addScaledVector(tmp.v.set(Math.sin(t * 61), Math.cos(t * 53), 0), 0.012);
    g.scale.setScalar(narrow ? 0.72 : 0.88);

    // engine glows and lights
    const k = s.thrust;
    const flick = 0.9 + Math.sin(t * 40) * 0.05 + Math.sin(t * 23) * 0.05;
    glowL.current?.scale.setScalar((0.55 + k * 1.1) * flick);
    glowR.current?.scale.setScalar((0.55 + k * 1.1) * flick);
    glowC.current?.scale.setScalar((0.45 + k * 0.8) * flick);
    if (engineLight.current) engineLight.current.intensity = 1.5 + k * 6;
    const blink = t % 1.4 < 0.12 ? 1 : 0.15;
    navL.current?.scale.setScalar(0.22 * (0.4 + blink));
    navR.current?.scale.setScalar(0.22 * (0.4 + blink));
    strobe.current?.scale.setScalar((t + 0.7) % 2.1 < 0.08 ? 0.45 : 0.01);

    // exhaust: spawn at the nozzles in world space so the trail curves as you steer
    const e = ex.current;
    const pos = e.g.attributes.position.array as Float32Array;
    const age = e.g.attributes.aAge.array as Float32Array;
    e.carry += dt * (160 + k * 620);
    g.updateMatrixWorld();
    g.getWorldQuaternion(tmp.q);
    while (e.carry >= 1) {
      e.carry -= 1;
      const i = e.next;
      e.next = (e.next + 1) % EXHAUST;
      tmp.v.copy(NOZZLES[i % 3]).applyMatrix4(g.matrixWorld);
      pos[i * 3] = tmp.v.x;
      pos[i * 3 + 1] = tmp.v.y;
      pos[i * 3 + 2] = tmp.v.z;
      const sp = (1.6 + k * 5.5) * (0.7 + e.rnd() * 0.6);
      const j = 0.18 + k * 0.1;
      tmp.v.set((e.rnd() - 0.5) * j, (e.rnd() - 0.5) * j, -1).normalize().applyQuaternion(tmp.q).multiplyScalar(sp);
      e.vel[i * 3] = tmp.v.x;
      e.vel[i * 3 + 1] = tmp.v.y;
      e.vel[i * 3 + 2] = tmp.v.z;
      e.life[i] = (i % 3 === 2 ? 0.35 : 0.55) * (0.7 + e.rnd() * 0.6) * (0.8 + k * 0.6);
      age[i] = 0;
    }
    for (let i = 0; i < EXHAUST; i++) {
      if (age[i] >= 1) continue;
      age[i] = Math.min(1, age[i] + dt / e.life[i]);
      pos[i * 3] += e.vel[i * 3] * dt;
      pos[i * 3 + 1] += e.vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += e.vel[i * 3 + 2] * dt;
    }
    e.g.attributes.position.needsUpdate = true;
    e.g.attributes.aAge.needsUpdate = true;
    e.m.uniforms.uPix.value = size.height * state.viewport.dpr * 0.5;
  });

  const hull = { color: "#ece6dc", metalness: 0.25, roughness: 0.38 };
  const dark = { color: "#2b2f3d", metalness: 0.7, roughness: 0.35 };
  const glow = { blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false } as const;

  return (
    <>
      <group ref={ship}>
        <mesh geometry={geo.hull}>
          <meshStandardMaterial {...hull} />
        </mesh>
        <mesh geometry={geo.band} position={[0, 0, -0.15]}>
          <meshStandardMaterial color="#ffb547" emissive="#ff7a3d" emissiveIntensity={0.7} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo.band} position={[0, 0, -0.3]} scale={[1, 1, 0.5]}>
          <meshStandardMaterial color="#ff6b4a" emissive="#ff5d73" emissiveIntensity={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo.canopy} position={[0, 0.2, 0.55]}>
          <meshStandardMaterial color="#101826" metalness={0.9} roughness={0.08} emissive="#2a5c8a" emissiveIntensity={0.35} />
        </mesh>
        <mesh geometry={geo.wing}>
          <meshStandardMaterial {...hull} />
        </mesh>
        <mesh geometry={geo.wing} scale={[-1, 1, 1]}>
          <meshStandardMaterial {...hull} />
        </mesh>
        <mesh geometry={geo.fin}>
          <meshStandardMaterial {...hull} />
        </mesh>
        {[0.43, -0.43].map((x) => (
          <group key={x} position={[x, -0.06, -0.8]}>
            <mesh geometry={geo.nacelle}>
              <meshStandardMaterial {...dark} />
            </mesh>
            <mesh geometry={geo.nozzle} position={[0, 0, -0.58]}>
              <meshStandardMaterial {...dark} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0, -0.6]} rotation={[0, Math.PI, 0]}>
              <circleGeometry args={[0.13, 24]} />
              <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
            </mesh>
          </group>
        ))}
        {[1.62, -1.62].map((x) => (
          <mesh key={x} geometry={geo.pod} position={[x, -0.03, -0.78]}>
            <meshStandardMaterial {...dark} />
          </mesh>
        ))}
        <sprite ref={glowR} position={[0.43, -0.06, -1.5]}>
          <spriteMaterial map={tex.engine} {...glow} />
        </sprite>
        <sprite ref={glowL} position={[-0.43, -0.06, -1.5]}>
          <spriteMaterial map={tex.engine} {...glow} />
        </sprite>
        <sprite ref={glowC} position={[0, 0, -1.38]}>
          <spriteMaterial map={tex.engine} {...glow} />
        </sprite>
        <sprite ref={navR} position={[1.62, -0.03, -0.5]}>
          <spriteMaterial map={tex.green} {...glow} />
        </sprite>
        <sprite ref={navL} position={[-1.62, -0.03, -0.5]}>
          <spriteMaterial map={tex.red} {...glow} />
        </sprite>
        <sprite ref={strobe} position={[0, 0.98, -1.12]}>
          <spriteMaterial map={tex.white} {...glow} />
        </sprite>
        <pointLight ref={engineLight} position={[0, 0, -1.9]} color="#ff9a4a" distance={4} decay={2} />
      </group>
      <points geometry={exhaust.g} material={exhaust.m} frustumCulled={false} />
    </>
  );
}

/* ---------- speed streaks + drifting rocks ---------- */

function Flow({ simRef }: { simRef: RefObject<Sim> }) {
  const data = useMemo(() => {
    const rnd = seeded(42);
    const pos = new Float32Array(STREAKS * 6);
    const col = new Float32Array(STREAKS * 6);
    const heads = new Float32Array(STREAKS * 3);
    for (let i = 0; i < STREAKS; i++) {
      heads[i * 3] = (rnd() - 0.5) * 16;
      heads[i * 3 + 1] = (rnd() - 0.5) * 9;
      heads[i * 3 + 2] = -8 + rnd() * 10;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const rocks = Array.from({ length: ROCKS }, () => ({
      p: new THREE.Vector3((rnd() - 0.5) * 16, (rnd() - 0.5) * 9, -10 + rnd() * 9),
      s: 0.05 + rnd() * 0.16,
      spin: new THREE.Vector3(rnd(), rnd(), rnd()).multiplyScalar(1.2),
    }));
    return { g, m, heads, rocks };
  }, []);
  const d = useRef(data);
  const rockMesh = useRef<THREE.InstancedMesh>(null);
  const rockGeo = useMemo(() => {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const p = geo.attributes.position;
    const rnd = seeded(3);
    // lumpy, not perfect: displace shared corners together so faces stay closed
    const map = new Map<string, number>();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      if (!map.has(key)) map.set(key, 0.75 + rnd() * 0.5);
      const k = map.get(key)!;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);
  const tmp = useMemo(() => ({ dir: new THREE.Vector3(), o: new THREE.Object3D() }), []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const k = simRef.current.thrust;
    const v = d.current;
    // the world streams past opposite to the ship's heading
    tmp.dir.set(-Math.sin(simRef.current.yaw), 0, -Math.cos(simRef.current.yaw));
    const speed = 2.5 + k * k * 28;
    const len = 0.05 + k * k * 1.6;
    const pos = v.g.attributes.position.array as Float32Array;
    const col = v.g.attributes.color.array as Float32Array;
    const bright = 0.18 + k * 0.8;
    for (let i = 0; i < STREAKS; i++) {
      const h = i * 3;
      v.heads[h] += tmp.dir.x * speed * dt;
      v.heads[h + 2] += tmp.dir.z * speed * dt;
      if (v.heads[h] > 8) v.heads[h] -= 16;
      if (v.heads[h] < -8) v.heads[h] += 16;
      if (v.heads[h + 2] > 2) v.heads[h + 2] -= 10;
      if (v.heads[h + 2] < -8) v.heads[h + 2] += 10;
      pos[i * 6] = v.heads[h];
      pos[i * 6 + 1] = v.heads[h + 1];
      pos[i * 6 + 2] = v.heads[h + 2];
      pos[i * 6 + 3] = v.heads[h] - tmp.dir.x * len;
      pos[i * 6 + 4] = v.heads[h + 1];
      pos[i * 6 + 5] = v.heads[h + 2] - tmp.dir.z * len;
      const c = bright * (0.5 + ((i * 37) % 10) / 20);
      col[i * 6] = c;
      col[i * 6 + 1] = c * 0.9;
      col[i * 6 + 2] = c * 0.8;
    }
    v.g.attributes.position.needsUpdate = true;
    v.g.attributes.color.needsUpdate = true;

    const rm = rockMesh.current;
    if (!rm) return;
    v.rocks.forEach((r, i) => {
      r.p.addScaledVector(tmp.dir, speed * 0.35 * dt);
      if (r.p.x > 8) r.p.x -= 16;
      if (r.p.x < -8) r.p.x += 16;
      if (r.p.z > 1) r.p.z -= 11;
      if (r.p.z < -10) r.p.z += 11;
      tmp.o.position.copy(r.p);
      tmp.o.rotation.set(t * r.spin.x, t * r.spin.y, t * r.spin.z);
      tmp.o.scale.setScalar(r.s);
      tmp.o.updateMatrix();
      rm.setMatrixAt(i, tmp.o.matrix);
    });
    rm.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <lineSegments geometry={data.g} material={data.m} frustumCulled={false} />
      <instancedMesh ref={rockMesh} args={[rockGeo, undefined, ROCKS]} frustumCulled={false}>
        <meshStandardMaterial color="#6b6470" roughness={0.95} flatShading />
      </instancedMesh>
    </>
  );
}

function CameraRig({ simRef }: { simRef: RefObject<Sim> }) {
  useFrame(({ camera, size }, delta) => {
    const dt = Math.min(delta, 0.05);
    const cam = camera as THREE.PerspectiveCamera;
    const narrow = size.width < 520;
    cam.position.x = THREE.MathUtils.damp(cam.position.x, pointer.x * 0.25, 3, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, 0.9 + pointer.y * 0.2, 3, dt);
    cam.position.z = narrow ? 8.6 : 7.2;
    // a touch of warp: the lens widens as the boosters fire
    const fov = 35 + simRef.current.thrust * 6;
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
    cam.lookAt(0, 0, 0);
  });
  return null;
}

export default function HeroScene({
  progress,
  active = true,
  thrustRef,
  onBoost,
}: {
  progress?: MotionValue<number>;
  active?: boolean;
  thrustRef?: RefObject<HTMLSpanElement | null>;
  onBoost?: () => void;
}) {
  const sim = useRef<Sim>({ thrust: 0.28, boostReq: false, boostUntil: 0, lurch: 0, yaw: BASE_YAW, pitch: BASE_PITCH, roll: 0 });

  // mirror thrust into the DOM readout without React renders
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const el = thrustRef?.current;
      if (el) el.style.transform = `scaleX(${sim.current.thrust})`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [thrustRef]);

  return (
    <Canvas
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0.9, 7.2], fov: 35 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onPointerDown={() => {
        sim.current.boostReq = true;
        onBoost?.();
      }}
      style={{ cursor: "pointer" }}
    >
      <ambientLight intensity={0.35} color="#9fb2ff" />
      <directionalLight position={[-4, 5, 4]} intensity={2.4} color="#fff3e0" />
      <directionalLight position={[5, -1, -4]} intensity={1.6} color="#8fa8ff" />
      <CameraRig simRef={sim} />
      <Ship simRef={sim} progress={progress} />
      <Flow simRef={sim} />
    </Canvas>
  );
}
