"use client";

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { pointer } from "./pointer";

// Generated from public/profile.jpeg by scripts/make_avatar.py
const COLOR_URL = "/avatar/me-color.webp";
const DEPTH_URL = "/avatar/me-depth.png";
const ASPECT = 899 / 1200;

const vertex = /* glsl */ `
  uniform sampler2D uDepth;
  uniform float uScale;
  uniform float uTime;
  uniform float uRippleT;
  uniform vec2 uRippleUv;
  uniform vec2 uTexel;
  uniform vec2 uSize;
  varying vec2 vUv;
  varying float vD;
  varying vec3 vN;
  varying vec3 vView;

  float h(vec2 uv) { return texture2D(uDepth, uv).r; }

  void main() {
    vUv = uv;
    float d = h(uv);
    float t = uTime - uRippleT;
    vec2 q = vec2(${ASPECT.toFixed(4)}, 1.0);
    float dist = distance(uv * q, uRippleUv * q);
    float ripple = 0.0;
    if (uRippleT > 0.0 && t < 4.0) {
      ripple = sin(dist * 42.0 - t * 10.0) * exp(-t * 1.4) * (1.0 - smoothstep(t * 0.55, t * 0.55 + 0.08, dist)) * 0.05;
    }
    float breathe = 1.0 + sin(uTime * 1.6) * 0.012;
    float z = d * uScale * breathe + ripple * smoothstep(0.0, 0.1, d);
    vec3 p = position + vec3(0.0, 0.0, z);

    float dx = h(uv + vec2(uTexel.x, 0.0)) - h(uv - vec2(uTexel.x, 0.0));
    float dy = h(uv + vec2(0.0, uTexel.y)) - h(uv - vec2(0.0, uTexel.y));
    vec3 n = normalize(vec3(-dx * uScale / (2.0 * uTexel.x * uSize.x), -dy * uScale / (2.0 * uTexel.y * uSize.y), 1.0));
    vN = normalize(normalMatrix * n);
    vD = d;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragment = /* glsl */ `
  uniform sampler2D uColor;
  uniform float uTime;
  uniform float uReveal;
  varying vec2 vUv;
  varying float vD;
  varying vec3 vN;
  varying vec3 vView;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec4 c = texture2D(uColor, vUv);
    float n = noise(vUv * 38.0 + vec2(0.0, uTime * 0.6));
    vec3 amber = vec3(1.0, 0.66, 0.28);

    // dissolve into particles at the bottom edge of the photo
    float y = vUv.y + (n - 0.5) * 0.07;
    float fade = smoothstep(0.05, 0.17, y);
    float dissolveEdge = (1.0 - smoothstep(0.0, 0.035, abs(y - 0.075))) * step(0.05, y);

    // materialize from the bottom up on load
    float rev = uReveal * 1.25 - 0.1;
    float ry = vUv.y + (n - 0.5) * 0.04;
    float revealed = step(ry, rev);
    float revealEdge = (1.0 - smoothstep(0.0, 0.025, abs(ry - rev))) * (1.0 - step(1.0, uReveal));

    float a = c.a * fade * revealed;
    if (a < 0.03) discard;

    vec3 N = normalize(vN);
    vec3 V = normalize(vView);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 4.0) * smoothstep(0.02, 0.2, vD);

    vec3 col = c.rgb;
    vec3 key = normalize(vec3(0.55, 0.45, 0.7));
    col *= 0.95 + 0.1 * max(dot(N, key), 0.0);
    vec3 rimCol = mix(vec3(0.48, 0.64, 1.0), amber, smoothstep(-0.35, 0.35, N.x));
    col += rim * rimCol * 0.22;

    // periodic scan line sweeping upward
    float s = fract(uTime * 0.16) * 1.3 - 0.15;
    float band = 1.0 - smoothstep(0.0, 0.012, abs(vUv.y - s));
    col += amber * band * 0.35 * c.a;
    // faint horizontal scanlines
    col *= 0.985 + 0.015 * sin(vUv.y * 700.0);

    col += amber * dissolveEdge * 1.4 + vec3(1.0, 0.8, 0.5) * revealEdge * 2.0;

    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

export default function MeAvatar({ height = 2.05 }: { height?: number }) {
  const [color, depth] = useTexture([COLOR_URL, DEPTH_URL], (loaded) => {
    const [c, d] = loaded as THREE.Texture[];
    c.colorSpace = THREE.SRGBColorSpace;
    c.anisotropy = 8;
    d.colorSpace = THREE.NoColorSpace;
    d.minFilter = d.magFilter = THREE.LinearFilter;
  });
  const group = useRef<THREE.Group>(null);
  const start = useRef<number | null>(null);
  const width = height * ASPECT;

  const material = useMemo(() => {
    const img = depth.image as { width: number; height: number };
    return new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      toneMapped: false,
      uniforms: {
        uColor: { value: color },
        uDepth: { value: depth },
        uScale: { value: height * 0.24 },
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uRippleT: { value: -10 },
        uRippleUv: { value: new THREE.Vector2(0.5, 0.7) },
        uTexel: { value: new THREE.Vector2(1.5 / img.width, 1.5 / img.height) },
        uSize: { value: new THREE.Vector2(width, height) },
      },
    });
  }, [color, depth, height, width]);
  const mat = useRef(material);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (start.current === null) start.current = t;
    const u = mat.current.uniforms;
    u.uTime.value = t;
    u.uReveal.value = Math.min(1, (t - start.current) / 2.2);
    if (!group.current) return;
    const ty = pointer.x * 0.42 + Math.sin(t * 0.35) * 0.05;
    const tx = -pointer.y * 0.12;
    group.current.rotation.y = THREE.MathUtils.damp(group.current.rotation.y, ty, 3, dt);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, tx, 3, dt);
    group.current.position.y = Math.sin(t * 1.1) * 0.015;
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!e.uv) return;
    const u = mat.current.uniforms;
    u.uRippleUv.value.copy(e.uv);
    u.uRippleT.value = u.uTime.value;
  };

  return (
    <group ref={group}>
      <mesh
        position={[0, height / 2 + 0.02, 0]}
        material={material}
        onClick={onClick}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <planeGeometry args={[width, height, 220, 300]} />
      </mesh>
    </group>
  );
}
