"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { pointer } from "../three/pointer";
import { journey } from "./store";
import {
  KM_PER_UNIT,
  MOON_RADIUS,
  R,
  STAGES,
  camCurve,
  earthQuat,
  localUp,
  easeStage,
  lookCurve,
  moonPos,
  sunDir,
} from "./path";

/* ------------------------------------------------------------------ */
/* scroll → stage                                                      */
/* ------------------------------------------------------------------ */

/**
 * s = i + f while section i is on screen. Anchors are measured from the DOM
 * (sections have very different heights, e.g. the pinned Work gallery).
 */
function useStageAnchors() {
  const anchors = useRef<number[]>([0, 1, 2, 3, 4]);
  useEffect(() => {
    const measure = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const lead = window.innerHeight * 0.45;
      anchors.current = STAGES.map(({ section }, i) => {
        if (i === 0) return 0;
        const el = document.getElementById(section);
        const top = el ? el.getBoundingClientRect().top + window.scrollY - lead : max;
        return Math.min(top, max);
      });
      // the last stage lands exactly at the bottom of the page
      anchors.current[anchors.current.length - 1] = max;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    const id = window.setInterval(measure, 2000);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.clearInterval(id);
    };
  }, []);
  return anchors;
}

function scrollToStage(y: number, a: number[]) {
  for (let i = 0; i < a.length - 1; i++) {
    if (y < a[i + 1]) return i + Math.max(0, (y - a[i]) / Math.max(1, a[i + 1] - a[i]));
  }
  return a.length - 1;
}

/* ------------------------------------------------------------------ */
/* camera rig                                                          */
/* ------------------------------------------------------------------ */

function Rig({ heatRef }: { heatRef: React.RefObject<number> }) {
  const anchors = useStageAnchors();
  const st = useRef({ s: 0, first: true, prev: new THREE.Vector3(), vel: new THREE.Vector3(), look: new THREE.Vector3() });
  const reduced = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useFrame(({ camera, size, clock }, dt) => {
    const k = st.current;
    const target = scrollToStage(window.scrollY, anchors.current);
    k.s = k.first ? target : THREE.MathUtils.damp(k.s, target, 3.2, Math.min(dt, 0.1));
    const t = easeStage(k.s);

    camCurve.getPoint(t, camera.position);
    lookCurve.getPoint(t, k.look);

    // plasma heat peaks on the way down through the atmosphere (stage 2 → 3 → 4)
    const h = Math.max(0, 1 - Math.abs(t * 4 - 3.15) / 0.75);
    heatRef.current = h * h;
    if (!reduced && h > 0) {
      const shake = 0.012 * h;
      camera.position.x += Math.sin(clock.elapsedTime * 47) * shake;
      camera.position.y += Math.cos(clock.elapsedTime * 53) * shake;
    }

    // roll from "world up" in space to the local vertical as we come down over Chennai
    const roll = THREE.MathUtils.smoothstep(t, 0.55, 0.85);
    camera.up.set(0, 1, 0).lerp(localUp, roll).normalize();
    camera.lookAt(k.look);
    // gentle look-around with the cursor
    camera.rotateY(-pointer.x * 0.05);
    camera.rotateX(pointer.y * 0.035);

    const fov = size.width < size.height ? 62 : 48;
    const pc = camera as THREE.PerspectiveCamera;
    if (pc.fov !== fov) {
      pc.fov = fov;
      pc.updateProjectionMatrix();
    }

    if (!k.first && dt > 0) k.vel.subVectors(camera.position, k.prev).divideScalar(Math.max(dt, 1 / 120));
    k.prev.copy(camera.position);
    k.first = false;

    journey.s = k.s;
    journey.altitudeKm = Math.max(0, (camera.position.length() - R) * KM_PER_UNIT);
    journey.speedKms = k.vel.length() * KM_PER_UNIT;
    journey.ready = true;
    camera.userData.vel = k.vel;
  });
  return null;
}

/** Small seeded PRNG: the sky is the same on every visit. */
function seeded(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function randomDir(rnd: () => number, out: THREE.Vector3) {
  const u = rnd() * 2 - 1;
  const th = rnd() * Math.PI * 2;
  const r = Math.sqrt(1 - u * u);
  return out.set(r * Math.cos(th), u, r * Math.sin(th));
}

/* ------------------------------------------------------------------ */
/* backdrop: nebula sky, stars, sun                                    */
/* ------------------------------------------------------------------ */

const nebulaFrag = /* glsl */ `
  varying vec3 vDir;
  float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
  void main() {
    vec3 d = normalize(vDir);
    float n = fbm(d * 2.6);
    float m = fbm(d * 5.0 + n * 1.6);
    // a soft galactic band
    float band = exp(-pow(dot(d, normalize(vec3(0.35, 1.0, -0.2))) * 3.2, 2.0));
    vec3 violet = vec3(0.16, 0.07, 0.28);
    vec3 teal = vec3(0.03, 0.12, 0.2);
    vec3 amber = vec3(0.35, 0.16, 0.05);
    vec3 col = mix(teal, violet, smoothstep(0.35, 0.7, n)) * smoothstep(0.3, 0.85, m) * 0.55;
    col += amber * band * smoothstep(0.45, 0.8, m) * 0.5;
    col += vec3(0.6, 0.55, 0.75) * band * 0.035;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

function Nebula() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: nebulaFrag,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );
  const ref = useRef<THREE.Mesh>(null);
  // keep the sky centred on the camera so it behaves like it is infinitely far away
  useFrame(({ camera }) => ref.current?.position.copy(camera.position));
  return (
    <mesh ref={ref} material={mat} renderOrder={-10}>
      <sphereGeometry args={[3000, 48, 32]} />
    </mesh>
  );
}

function Stars({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const { geometry, material } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const v = new THREE.Vector3();
    const rnd = seeded(42);
    const palette = [new THREE.Color("#ffffff"), new THREE.Color("#ffd9a8"), new THREE.Color("#a9c4ff"), new THREE.Color("#ffb38a")];
    for (let i = 0; i < count; i++) {
      randomDir(rnd, v).multiplyScalar(1500 + rnd() * 900);
      pos.set([v.x, v.y, v.z], i * 3);
      const c = palette[rnd() < 0.7 ? 0 : 1 + Math.floor(rnd() * 3)];
      col.set([c.r, c.g, c.b], i * 3);
      size[i] = Math.pow(rnd(), 6) * 5 + 0.9;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute float aSize; attribute vec3 color; uniform float uTime; uniform float uPx; varying vec3 vC; varying float vT;
        void main() {
          vC = color;
          vT = 0.75 + 0.25 * sin(uTime * (1.0 + fract(aSize * 7.0) * 3.0) + position.x);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPx;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vC; varying float vT;
        void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vC * vT, smoothstep(0.5, 0.0, d)); }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geometry: g, material: m };
  }, [count]);
  const mat = useRef(material);
  useFrame(({ camera, clock, gl }) => {
    ref.current?.position.copy(camera.position);
    mat.current.uniforms.uTime.value = clock.elapsedTime;
    mat.current.uniforms.uPx.value = gl.getPixelRatio();
  });
  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} renderOrder={-9} />;
}

/** Dust along the route: it is what makes the flight *feel* fast, streaking while you scroll. */
function SpaceDust({ count }: { count: number }) {
  const { geometry, points, lines } = useMemo(() => {
    const pos = new Float32Array(count * 2 * 3);
    const end = new Float32Array(count * 2);
    const p = new THREE.Vector3();
    const off = new THREE.Vector3();
    const rnd = seeded(7);
    let n = 0;
    while (n < count) {
      camCurve.getPoint(rnd() * 0.97, p);
      randomDir(rnd, off).multiplyScalar(1.5 + rnd() * 28);
      p.add(off);
      if (p.length() < R + 1.2 || p.distanceTo(moonPos) < MOON_RADIUS + 0.8) continue;
      pos.set([p.x, p.y, p.z, p.x, p.y, p.z], n * 6);
      end[n * 2] = 0;
      end[n * 2 + 1] = 1;
      n++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(end, 1));
    const vert = /* glsl */ `
      attribute float aEnd; uniform vec3 uVel; uniform float uPx; varying float vA;
      void main() {
        vec3 p = position - uVel * aEnd * 0.045;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vA = clamp(1.0 - (-mv.z) / 60.0, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(18.0 / -mv.z, 0.0, 3.0) * uPx;
      }`;
    const frag = /* glsl */ `
      uniform float uAlpha; varying float vA;
      void main() { gl_FragColor = vec4(vec3(1.0, 0.86, 0.68), vA * uAlpha); }`;
    const mk = (alpha: number) =>
      new THREE.ShaderMaterial({
        uniforms: { uVel: { value: new THREE.Vector3() }, uPx: { value: 1 }, uAlpha: { value: alpha } },
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
    return { geometry: g, points: mk(0.55), lines: mk(0.8) };
  }, [count]);
  const mats = useRef({ points, lines });
  const vel = useRef(new THREE.Vector3());
  useFrame(({ camera, gl }, dt) => {
    const v = camera.userData.vel as THREE.Vector3 | undefined;
    if (v) vel.current.lerp(v, 1 - Math.exp(-dt * 8));
    // cap the streak length so a flick of the wheel does not draw lines across the screen
    const capped = vel.current.clone().clampLength(0, 260);
    for (const m of [mats.current.points, mats.current.lines]) {
      m.uniforms.uVel.value.copy(capped);
      m.uniforms.uPx.value = gl.getPixelRatio();
    }
  });
  return (
    <>
      <points geometry={geometry} material={points} frustumCulled={false} />
      <lineSegments geometry={geometry} material={lines} frustumCulled={false} />
    </>
  );
}

function glowTexture(inner: string, outer: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, inner);
  grd.addColorStop(0.18, outer);
  grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function Sun() {
  const { core, halo } = useMemo(
    () => ({ core: glowTexture("rgba(255,255,255,1)", "rgba(255,220,170,0.85)"), halo: glowTexture("rgba(255,190,120,0.55)", "rgba(255,120,60,0.12)") }),
    [],
  );
  const pos = useMemo(() => sunDir.clone().multiplyScalar(1400), []);
  return (
    <group position={pos}>
      <sprite scale={[110, 110, 1]} renderOrder={-8}>
        <spriteMaterial map={core} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </sprite>
      <sprite scale={[520, 520, 1]} renderOrder={-8}>
        <spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} opacity={0.8} />
      </sprite>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Earth                                                               */
/* ------------------------------------------------------------------ */

const earthVert = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const earthFrag = /* glsl */ `
  // R is baked in below
  uniform sampler2D uDay; uniform sampler2D uNight; uniform sampler2D uWater; uniform sampler2D uClouds;
  uniform vec3 uSun; uniform float uTime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vW);
    float ndl = dot(N, uSun);
    vec3 day = texture2D(uDay, vUv).rgb;
    vec3 night = texture2D(uNight, vUv).rgb;
    float water = texture2D(uWater, vUv).r;
    // cloud shadows, offset toward the sun
    float shadow = texture2D(uClouds, vUv + vec2(uTime * 0.0004 - 0.0015, 0.0)).r;

    float lit = max(ndl, 0.0);
    vec3 col = day * (0.02 + 1.15 * lit) * (1.0 - shadow * 0.35 * lit);
    float dark = 1.0 - smoothstep(-0.22, 0.06, ndl);
    // city lights: warm sodium glow, dim blue night-side base
    float lum = dot(night, vec3(0.333));
    col += (vec3(1.0, 0.7, 0.38) * pow(lum, 1.35) * 3.6 + night * 0.12) * dark;

    vec3 H = normalize(uSun + V);
    float spec = pow(max(dot(N, H), 0.0), 60.0) * water * smoothstep(0.0, 0.2, ndl);
    col += vec3(1.0, 0.86, 0.65) * spec * 0.9;

    // atmosphere: blue haze toward the limb, warm along the terminator.
    // Fade it out close to the ground, where every view is grazing.
    float camAlt = length(cameraPosition) - ${R.toFixed(1)};
    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5) * smoothstep(0.8, 6.0, camAlt);
    vec3 atm = mix(vec3(1.0, 0.42, 0.18), vec3(0.32, 0.58, 1.0), smoothstep(-0.05, 0.35, ndl));
    col += atm * fres * smoothstep(-0.3, 0.25, ndl) * 0.85;
    col += vec3(1.0, 0.38, 0.12) * exp(-abs(ndl) * 14.0) * 0.12;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const cloudFrag = /* glsl */ `
  uniform sampler2D uClouds; uniform vec3 uSun; uniform float uTime;
  varying vec2 vUv; varying vec3 vN; varying vec3 vW;
  void main() {
    vec3 N = normalize(vN);
    float ndl = dot(N, uSun);
    float c = texture2D(uClouds, vUv + vec2(uTime * 0.0004, 0.0)).r;
    float lit = smoothstep(-0.15, 0.4, ndl);
    vec3 col = mix(vec3(0.05, 0.06, 0.1), mix(vec3(1.0, 0.62, 0.42), vec3(1.0), smoothstep(0.0, 0.35, ndl)), lit);
    gl_FragColor = vec4(col, c * (0.15 + 0.8 * lit));
    #include <colorspace_fragment>
  }
`;

const haloFrag = /* glsl */ `
  uniform vec3 uSun; varying vec3 vN; varying vec3 vW;
  void main() {
    vec3 N = normalize(vN);
    vec3 V = normalize(cameraPosition - vW);
    float d = dot(-N, V);
    float rim = pow(smoothstep(0.0, 0.34, d), 1.6) * (1.0 - smoothstep(0.34, 0.9, d) * 0.6);
    float sun = smoothstep(-0.35, 0.3, dot(N, uSun));
    vec3 col = mix(vec3(1.0, 0.45, 0.18), vec3(0.35, 0.62, 1.0), smoothstep(-0.05, 0.4, dot(N, uSun)));
    gl_FragColor = vec4(col * rim * sun * 1.4, 1.0);
  }
`;

function Earth() {
  const [day, night, water, clouds] = useTexture(
    ["/space/earth-day.webp", "/space/earth-night.webp", "/space/earth-water.webp", "/space/earth-clouds.webp"],
    (loaded) => {
      const [d, n, w, c] = loaded as THREE.Texture[];
      d.colorSpace = n.colorSpace = THREE.SRGBColorSpace;
      w.colorSpace = c.colorSpace = THREE.NoColorSpace;
      for (const t of [d, n, c]) t.anisotropy = 8;
      c.wrapS = THREE.RepeatWrapping;
    },
  );
  const mats = useMemo(() => {
    const sun = { value: sunDir.clone() };
    const time = { value: 0 };
    return {
      surface: new THREE.ShaderMaterial({
        uniforms: { uDay: { value: day }, uNight: { value: night }, uWater: { value: water }, uClouds: { value: clouds }, uSun: sun, uTime: time },
        vertexShader: earthVert,
        fragmentShader: earthFrag,
      }),
      clouds: new THREE.ShaderMaterial({
        uniforms: { uClouds: { value: clouds }, uSun: sun, uTime: time },
        vertexShader: earthVert,
        fragmentShader: cloudFrag,
        transparent: true,
        depthWrite: false,
      }),
      halo: new THREE.ShaderMaterial({
        uniforms: { uSun: sun },
        vertexShader: earthVert,
        fragmentShader: haloFrag,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      time,
    };
  }, [day, night, water, clouds]);
  const m = useRef(mats);
  useFrame(({ clock }) => {
    m.current.time.value = clock.elapsedTime;
  });

  return (
    <group quaternion={earthQuat}>
      <mesh material={mats.surface}>
        <sphereGeometry args={[R, 160, 96]} />
      </mesh>
      <mesh material={mats.clouds} scale={1.006}>
        <sphereGeometry args={[R, 128, 72]} />
      </mesh>
      <mesh material={mats.halo} scale={1.05}>
        <sphereGeometry args={[R, 96, 64]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Moon and a passing satellite                                        */
/* ------------------------------------------------------------------ */

function moonTexture() {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#8d8a86";
  g.fillRect(0, 0, W, H);
  let s = 11;
  const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  // maria: big dark smudges
  for (let i = 0; i < 22; i++) {
    const x = r() * W, y = H * (0.2 + r() * 0.6), rad = 30 + r() * 110;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, "rgba(50,50,55,0.55)");
    grd.addColorStop(1, "rgba(50,50,55,0)");
    g.fillStyle = grd;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // craters: soft dark floor, lit rim on the sun side, faint ejecta halo
  for (let i = 0; i < 700; i++) {
    const x = r() * W, y = r() * H, rad = Math.pow(r(), 3.2) * 24 + 1.5;
    const halo = g.createRadialGradient(x, y, rad * 0.8, x, y, rad * 2.2);
    halo.addColorStop(0, "rgba(220,216,208,0.10)");
    halo.addColorStop(1, "rgba(220,216,208,0)");
    g.fillStyle = halo;
    g.fillRect(x - rad * 2.2, y - rad * 2.2, rad * 4.4, rad * 4.4);
    const floor = g.createRadialGradient(x - rad * 0.25, y - rad * 0.25, 0, x, y, rad);
    floor.addColorStop(0, "rgba(45,44,48,0.45)");
    floor.addColorStop(0.75, "rgba(70,68,70,0.3)");
    floor.addColorStop(1, "rgba(70,68,70,0)");
    g.fillStyle = floor;
    g.beginPath();
    g.arc(x, y, rad, 0, Math.PI * 2);
    g.fill();
    const rim = g.createRadialGradient(x + rad * 0.35, y + rad * 0.35, rad * 0.55, x, y, rad * 1.1);
    rim.addColorStop(0, "rgba(235,232,224,0)");
    rim.addColorStop(0.85, "rgba(235,232,224,0.22)");
    rim.addColorStop(1, "rgba(235,232,224,0)");
    g.fillStyle = rim;
    g.beginPath();
    g.arc(x, y, rad * 1.1, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function Moon() {
  const tex = useMemo(() => moonTexture(), []);
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.01;
  });
  return (
    <mesh ref={ref} position={moonPos}>
      <sphereGeometry args={[MOON_RADIUS, 96, 64]} />
      <meshStandardMaterial map={tex} bumpMap={tex} bumpScale={0.04} roughness={1} metalness={0} />
    </mesh>
  );
}

function Satellite() {
  const ref = useRef<THREE.Group>(null);
  const axis = useMemo(() => new THREE.Vector3(0.25, 1, 0.1).normalize(), []);
  const base = useMemo(() => camCurve.getPoint(0.5).clone().normalize().multiplyScalar(19), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    q.setFromAxisAngle(axis, -0.35 + Math.sin(clock.elapsedTime * 0.05) * 0.5);
    ref.current.position.copy(base).applyQuaternion(q);
    ref.current.rotation.set(clock.elapsedTime * 0.1, clock.elapsedTime * 0.07, 0.3);
  });
  const gold = <meshStandardMaterial color="#c9a25a" metalness={0.85} roughness={0.35} />;
  const panel = <meshStandardMaterial color="#1b2f6b" metalness={0.6} roughness={0.25} emissive="#0b1640" emissiveIntensity={0.4} />;
  return (
    <group ref={ref} scale={0.55}>
      <mesh>
        <boxGeometry args={[0.32, 0.32, 0.6]} />
        {gold}
      </mesh>
      <mesh position={[0.95, 0, 0]}>
        <boxGeometry args={[1.4, 0.02, 0.42]} />
        {panel}
      </mesh>
      <mesh position={[-0.95, 0, 0]}>
        <boxGeometry args={[1.4, 0.02, 0.42]} />
        {panel}
      </mesh>
      <mesh position={[0, 0.3, 0.1]} rotation={[0.4, 0, 0]}>
        <coneGeometry args={[0.14, 0.12, 24, 1, true]} />
        <meshStandardMaterial color="#e8e4dc" metalness={0.3} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <pointLight color="#ff5d73" intensity={0.6} distance={2} position={[0, -0.2, 0.35]} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* re-entry plasma (screen-space, glued to the camera)                 */
/* ------------------------------------------------------------------ */

function Plasma({ heatRef }: { heatRef: React.RefObject<number> }) {
  const ref = useRef<THREE.Mesh>(null);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uHeat: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1 } },
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uHeat; uniform float uTime; uniform float uAspect; varying vec2 vUv;
          float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
          void main() {
            vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
            float r = length(p);
            float a = atan(p.y, p.x);
            // radial streaks rushing outwards from the centre
            float streak = hash(vec2(floor(a * 60.0), 0.0));
            float flow = fract(r * 2.5 - uTime * (1.8 + streak * 2.5) + streak);
            float lines = smoothstep(0.75, 1.0, streak) * smoothstep(0.0, 0.25, flow) * (1.0 - flow);
            float edge = smoothstep(0.25, 0.95, r);
            vec3 col = mix(vec3(1.0, 0.35, 0.1), vec3(1.0, 0.85, 0.55), lines);
            float alpha = (edge * 0.75 + lines * edge * 0.9) * uHeat;
            gl_FragColor = vec4(col * alpha, alpha);
          }`,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const m = useRef(mat);
  const fwd = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, clock, size }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const h = heatRef.current ?? 0;
    mesh.visible = h > 0.01;
    if (!mesh.visible) return;
    const pc = camera as THREE.PerspectiveCamera;
    const dist = 0.2;
    const hgt = 2 * dist * Math.tan(THREE.MathUtils.degToRad(pc.fov / 2));
    mesh.scale.set(hgt * pc.aspect, hgt, 1);
    camera.getWorldDirection(fwd);
    mesh.position.copy(camera.position).addScaledVector(fwd, dist);
    mesh.quaternion.copy(camera.quaternion);
    m.current.uniforms.uHeat.value = h;
    m.current.uniforms.uTime.value = clock.elapsedTime;
    m.current.uniforms.uAspect.value = size.width / size.height;
  });
  return (
    <mesh ref={ref} material={mat} renderOrder={100} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */

function Lights() {
  const pos = useMemo(() => sunDir.clone().multiplyScalar(500), []);
  return (
    <>
      <ambientLight intensity={0.035} />
      <directionalLight position={pos} intensity={3} color="#fff1dc" />
    </>
  );
}

export default function SpaceScene({ low = false }: { low?: boolean }) {
  const heat = useRef(0);
  return (
    <Canvas
      dpr={low ? [1, 1.25] : [1, 1.6]}
      camera={{ fov: 48, near: 0.05, far: 6000, position: [0, 0, 600] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
    >
      <color attach="background" args={["#03040a"]} />
      <Rig heatRef={heat} />
      <Nebula />
      <Stars count={low ? 2500 : 5000} />
      <Sun />
      <Lights />
      <SpaceDust count={low ? 1200 : 2600} />
      <Suspense fallback={null}>
        <Earth />
      </Suspense>
      <Moon />
      <Satellite />
      <Plasma heatRef={heat} />
    </Canvas>
  );
}
