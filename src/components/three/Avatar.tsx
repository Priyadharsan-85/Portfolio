"use client";

import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { pointer } from "./pointer";

// Palette sampled from the reference photo (golden-hour portrait).
const C = {
  skin: "#8a5838",
  skinDark: "#6e4229",
  lip: "#5a3022",
  hair: "#16100d",
  shirt: "#ece2d0",
  shirtShade: "#d9ccb6",
  pants: "#1b1f2e",
  shoe: "#e8e2d8",
  frame: "#0d0d10",
  watch: "#111114",
};

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Vertical seersucker stripes, like the textured polo in the photo. */
function useShirtTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = C.shirt;
    g.fillRect(0, 0, 128, 128);
    for (let x = 0; x < 128; x += 8) {
      g.fillStyle = "rgba(160,140,110,0.22)";
      g.fillRect(x, 0, 2, 128);
      for (let y = 0; y < 128; y += 6) {
        g.fillStyle = "rgba(0,0,0,0.03)";
        g.fillRect(x + 4, y, 3, 2);
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 3);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
}

/** Rectangular eyeglass rim (rounded rect with a hole), extruded. */
function useRimGeometry() {
  return useMemo(() => {
    const rr = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => {
      s.moveTo(-w / 2 + r, -h / 2);
      s.lineTo(w / 2 - r, -h / 2);
      s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      s.lineTo(w / 2, h / 2 - r);
      s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      s.lineTo(-w / 2 + r, h / 2);
      s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      s.lineTo(-w / 2, -h / 2 + r);
      s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
    };
    const outer = new THREE.Shape();
    rr(outer, 0.088, 0.062, 0.016);
    const hole = new THREE.Path();
    rr(hole, 0.074, 0.048, 0.011);
    outer.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(outer, { depth: 0.008, bevelEnabled: false, curveSegments: 6 });
    geo.translate(0, 0, -0.004);
    return geo;
  }, []);
}

/** Wavy, voluminous hair built from many soft blobs over the scalp. */
function Hair({ R }: { R: number }) {
  const blobs = useMemo(() => {
    const rnd = mulberry32(85);
    const out: { p: [number, number, number]; s: number }[] = [];
    let tries = 0;
    while (out.length < 70 && tries < 2000) {
      tries++;
      const u = rnd() * 2 - 1;
      const th = rnd() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const d = new THREE.Vector3(r * Math.cos(th), u, r * Math.sin(th));
      if (d.y < -0.05) continue; // only above the ears
      if (d.z > 0.55 && d.y < 0.55) continue; // keep the face clear
      if (Math.abs(d.x) > 0.8 && d.y < 0.15 && d.z > -0.2) continue; // keep ears visible
      const lift = d.y > 0.5 ? 1.12 + rnd() * 0.12 : 1.02 + rnd() * 0.06;
      out.push({ p: [d.x * R * lift, d.y * R * lift, d.z * R * lift], s: 0.035 + rnd() * 0.035 });
    }
    // Swept-up front quiff, like the photo
    for (let i = 0; i < 9; i++) {
      const x = -0.09 + i * 0.022 + (rnd() - 0.5) * 0.01;
      out.push({ p: [x, R * 0.78 + rnd() * 0.03, R * 0.6 + rnd() * 0.04], s: 0.04 + rnd() * 0.02 });
    }
    return out;
  }, [R]);

  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.8) * 0.012;
  });

  return (
    <group ref={ref}>
      <mesh position={[0, 0.01, -0.005]} scale={[1.04, 1.04, 1.04]}>
        <sphereGeometry args={[R, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} />
      </mesh>
      {/* back of the head */}
      <mesh position={[0, -0.01, -0.02]} scale={[1.03, 1.0, 1.02]}>
        <sphereGeometry args={[R, 32, 16, Math.PI * 0.6, Math.PI * 0.8, 0, Math.PI * 0.62]} />
        <meshStandardMaterial color={C.hair} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {blobs.map((b, i) => (
        <mesh key={i} position={b.p} scale={[1, 0.8, 1]}>
          <icosahedronGeometry args={[b.s, 1]} />
          <meshStandardMaterial color={C.hair} roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

function Head() {
  const R = 0.165;
  const head = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const pupils = useRef<THREE.Group>(null);
  const rim = useRimGeometry();
  const nextBlink = useRef(2);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (head.current) {
      const ty = THREE.MathUtils.clamp(pointer.x * 0.55, -0.6, 0.6);
      const tx = THREE.MathUtils.clamp(-pointer.y * 0.25, -0.25, 0.3);
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, ty, 4, dt);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, tx, 4, dt);
      head.current.rotation.z = Math.sin(t * 0.7) * 0.03;
    }
    if (pupils.current) {
      pupils.current.position.x = THREE.MathUtils.damp(pupils.current.position.x, pointer.x * 0.006, 8, dt);
      pupils.current.position.y = THREE.MathUtils.damp(pupils.current.position.y, pointer.y * 0.004, 8, dt);
    }
    if (eyes.current) {
      // blink
      if (t > nextBlink.current) nextBlink.current = t + 2.5 + Math.random() * 3;
      const d = nextBlink.current - t;
      eyes.current.scale.y = d < 0.12 ? Math.max(0.1, Math.abs(d - 0.06) / 0.06) : 1;
    }
  });

  return (
    <group ref={head} position={[0, 0.05, 0]} scale={1.16}>
      <group position={[0, R, 0]}>
        {/* skull + face */}
        <mesh scale={[0.92, 1.06, 0.98]} castShadow>
          <sphereGeometry args={[R, 48, 32]} />
          <meshStandardMaterial color={C.skin} roughness={0.55} />
        </mesh>
        {/* jaw */}
        <mesh position={[0, -0.075, 0.035]} scale={[0.78, 0.6, 0.8]}>
          <sphereGeometry args={[R, 32, 16]} />
          <meshStandardMaterial color={C.skin} roughness={0.55} />
        </mesh>
        {/* stubble / beard along the jaw */}
        <mesh position={[0, -0.075, 0.037]} scale={[0.795, 0.615, 0.815]}>
          <sphereGeometry args={[R, 32, 16, Math.PI * 0.05, Math.PI * 0.9, Math.PI * 0.52, Math.PI * 0.4]} />
          <meshStandardMaterial color={C.hair} roughness={1} transparent opacity={0.28} />
        </mesh>
        {/* chin goatee */}
        <mesh position={[0, -0.155, 0.1]} scale={[1.3, 0.75, 0.8]}>
          <sphereGeometry args={[0.03, 16, 12]} />
          <meshStandardMaterial color={C.hair} roughness={1} />
        </mesh>
        {/* ears */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * R * 0.9, -0.005, -0.005]} scale={[0.45, 1, 0.75]}>
            <sphereGeometry args={[0.035, 16, 12]} />
            <meshStandardMaterial color={C.skinDark} roughness={0.6} />
          </mesh>
        ))}
        {/* nose */}
        <mesh position={[0, -0.03, R * 0.98]} scale={[1, 1.1, 0.9]}>
          <sphereGeometry args={[0.021, 16, 12]} />
          <meshStandardMaterial color={C.skinDark} roughness={0.5} />
        </mesh>
        {/* mustache */}
        <mesh position={[0, -0.058, 0.172]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.007, 0.05, 4, 8]} />
          <meshStandardMaterial color={C.hair} roughness={1} />
        </mesh>
        {/* smile */}
        <mesh position={[0, -0.084, 0.169]} rotation={[0.25, 0, Math.PI + Math.PI * 0.2]}>
          <torusGeometry args={[0.028, 0.0055, 8, 24, Math.PI * 0.6]} />
          <meshStandardMaterial color={C.lip} roughness={0.6} />
        </mesh>
        {/* eyes */}
        <group ref={eyes} position={[0, 0.012, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.05, 0, R * 0.93]}>
              <mesh scale={[1.25, 0.85, 0.6]}>
                <sphereGeometry args={[0.019, 16, 12]} />
                <meshStandardMaterial color="#f5efe6" roughness={0.3} />
              </mesh>
            </group>
          ))}
          <group ref={pupils}>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.05, 0, R * 0.93 + 0.011]}>
                <sphereGeometry args={[0.0105, 16, 12]} />
                <meshStandardMaterial color="#120c08" roughness={0.2} />
              </mesh>
            ))}
          </group>
        </group>
        {/* eyebrows */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.05, 0.058, R * 0.97]} rotation={[0, 0, s * -0.12]}>
            <boxGeometry args={[0.048, 0.009, 0.012]} />
            <meshStandardMaterial color={C.hair} roughness={1} />
          </mesh>
        ))}
        {/* glasses */}
        <group position={[0, 0.012, R * 1.09]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.051, 0, 0]}>
              <mesh geometry={rim}>
                <meshStandardMaterial color={C.frame} roughness={0.35} metalness={0.3} />
              </mesh>
              <mesh>
                <planeGeometry args={[0.076, 0.05]} />
                <meshPhysicalMaterial color="#c9d6ff" transparent opacity={0.12} roughness={0} metalness={0.5} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.012, 0]}>
            <boxGeometry args={[0.018, 0.006, 0.006]} />
            <meshStandardMaterial color={C.frame} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.096, 0.012, -0.09]}>
              <boxGeometry args={[0.005, 0.006, 0.17]} />
              <meshStandardMaterial color={C.frame} />
            </mesh>
          ))}
        </group>
        <Hair R={R} />
      </group>
    </group>
  );
}

type ArmProps = { side: 1 | -1; pose: "pocket" | "present"; waveUntil: React.RefObject<number> };

function Arm({ side, pose, waveUntil }: ArmProps) {
  const shoulder = useRef<THREE.Group>(null);
  const elbow = useRef<THREE.Group>(null);
  const hand = useRef<THREE.Group>(null);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (!shoulder.current || !elbow.current || !hand.current) return;
    let sx: number, sz: number, ex: number, ez: number, hz: number;
    const waving = pose === "present" && t < (waveUntil.current ?? 0);
    if (waving) {
      sx = -0.2;
      sz = 2.55;
      ex = 0;
      ez = 0.35 + Math.sin(t * 14) * 0.35;
      hz = 0;
    } else if (pose === "present") {
      // open palm gesturing toward the holo screen
      sx = -0.55 + Math.sin(t * 1.2) * 0.05;
      sz = 0.75 + Math.sin(t * 1.2 + 0.4) * 0.06;
      ex = -0.9 + Math.sin(t * 1.2 + 0.8) * 0.08;
      ez = -0.15;
      hz = 0.5;
    } else {
      // relaxed, hand resting near the pocket
      sx = 0.08 + Math.sin(t * 1.1) * 0.015;
      sz = side * 0.14;
      ex = -0.35;
      ez = side * -0.12;
      hz = 0;
    }
    const k = waving ? 10 : 5;
    shoulder.current.rotation.x = THREE.MathUtils.damp(shoulder.current.rotation.x, sx, k, dt);
    shoulder.current.rotation.z = THREE.MathUtils.damp(shoulder.current.rotation.z, sz * side, k, dt);
    elbow.current.rotation.x = THREE.MathUtils.damp(elbow.current.rotation.x, ex, k, dt);
    elbow.current.rotation.z = THREE.MathUtils.damp(elbow.current.rotation.z, ez * side, k * 1.5, dt);
    hand.current.rotation.y = THREE.MathUtils.damp(hand.current.rotation.y, hz * side, k, dt);
  });

  return (
    <group ref={shoulder} position={[side * 0.235, 1.5, 0]}>
      {/* short sleeve */}
      <mesh position={[0, -0.09, 0]} castShadow>
        <capsuleGeometry args={[0.068, 0.12, 6, 16]} />
        <meshStandardMaterial color={C.shirt} roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <capsuleGeometry args={[0.046, 0.1, 6, 12]} />
        <meshStandardMaterial color={C.skin} roughness={0.55} />
      </mesh>
      <group ref={elbow} position={[0, -0.29, 0]}>
        <mesh position={[0, -0.12, 0]} castShadow>
          <capsuleGeometry args={[0.042, 0.2, 6, 12]} />
          <meshStandardMaterial color={C.skin} roughness={0.55} />
        </mesh>
        {side === 1 && (
          <group position={[0, -0.215, 0]}>
            <mesh rotation={[0, 0, 0]}>
              <cylinderGeometry args={[0.047, 0.047, 0.03, 20, 1, true]} />
              <meshStandardMaterial color={C.watch} roughness={0.4} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.012, 24]} />
              <meshStandardMaterial color="#1b1b20" metalness={0.6} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0, 0.052]}>
              <circleGeometry args={[0.019, 24]} />
              <meshStandardMaterial color="#ff6b4a" emissive="#ff6b4a" emissiveIntensity={0.6} />
            </mesh>
          </group>
        )}
        <group ref={hand} position={[0, -0.27, 0]}>
          <RoundedBox args={[0.075, 0.09, 0.035]} radius={0.016} position={[0, -0.035, 0]}>
            <meshStandardMaterial color={C.skin} roughness={0.55} />
          </RoundedBox>
          <mesh position={[side * -0.038, -0.02, 0.01]} rotation={[0, 0, side * 0.5]}>
            <capsuleGeometry args={[0.012, 0.035, 4, 8]} />
            <meshStandardMaterial color={C.skin} roughness={0.55} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Torso({ shirt }: { shirt: THREE.Texture }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.6) * 0.012;
  });
  return (
    <group ref={ref} position={[0, 1.22, 0]}>
      <mesh scale={[1.12, 1, 0.7]} castShadow>
        <capsuleGeometry args={[0.18, 0.36, 8, 24]} />
        <meshStandardMaterial map={shirt} roughness={0.95} />
      </mesh>
      {/* polo collar */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.055, 0.37, 0.075]} rotation={[-0.5, s * 0.5, s * -0.55]}>
          <boxGeometry args={[0.1, 0.05, 0.012]} />
          <meshStandardMaterial color={C.shirt} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.39, -0.03]} rotation={[-0.2, 0, 0]}>
        <torusGeometry args={[0.08, 0.018, 8, 24, Math.PI]} />
        <meshStandardMaterial color={C.shirt} roughness={0.9} />
      </mesh>
      {/* placket + buttons */}
      <mesh position={[0, 0.27, 0.145]} rotation={[-0.15, 0, 0]}>
        <boxGeometry args={[0.035, 0.14, 0.006]} />
        <meshStandardMaterial color={C.shirtShade} roughness={0.9} />
      </mesh>
      {[0.3, 0.23].map((y) => (
        <mesh key={y} position={[0, y, 0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.004, 12]} />
          <meshStandardMaterial color="#fffaf0" roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Legs() {
  return (
    <group>
      <mesh position={[0, 0.9, 0]} scale={[1.18, 1, 0.75]}>
        <capsuleGeometry args={[0.17, 0.1, 6, 16]} />
        <meshStandardMaterial color={C.pants} roughness={0.85} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.1, 0.86, 0]}>
          <mesh position={[0, -0.22, 0]} castShadow>
            <capsuleGeometry args={[0.078, 0.36, 6, 16]} />
            <meshStandardMaterial color={C.pants} roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.6, 0]} castShadow>
            <capsuleGeometry args={[0.066, 0.36, 6, 16]} />
            <meshStandardMaterial color={C.pants} roughness={0.85} />
          </mesh>
          <RoundedBox args={[0.11, 0.075, 0.24]} radius={0.03} position={[s * 0.01, -0.82, 0.04]}>
            <meshStandardMaterial color={C.shoe} roughness={0.6} />
          </RoundedBox>
        </group>
      ))}
    </group>
  );
}

export default function Avatar() {
  const root = useRef<THREE.Group>(null);
  const shirt = useShirtTexture();
  const waveUntil = useRef(0);
  const [hovered, setHovered] = useState(false);
  const clockRef = useRef(0);

  useFrame(({ clock }, dt) => {
    clockRef.current = clock.elapsedTime;
    if (!root.current) return;
    const t = clock.elapsedTime;
    root.current.position.y = Math.sin(t * 1.6) * 0.004;
    const ty = pointer.x * 0.18 + Math.sin(t * 0.4) * 0.04;
    root.current.rotation.y = THREE.MathUtils.damp(root.current.rotation.y, ty, 2, dt);
  });

  return (
    <group
      ref={root}
      onClick={(e) => {
        e.stopPropagation();
        waveUntil.current = clockRef.current + 1.8;
      }}
      onPointerOver={() => {
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
      scale={hovered ? 1.01 : 1}
    >
      <Legs />
      <Torso shirt={shirt} />
      <mesh position={[0, 1.63, 0]}>
        <cylinderGeometry args={[0.052, 0.06, 0.14, 16]} />
        <meshStandardMaterial color={C.skin} roughness={0.55} />
      </mesh>
      <group position={[0, 1.62, 0]}>
        <Head />
      </group>
      <Arm side={-1} pose="pocket" waveUntil={waveUntil} />
      <Arm side={1} pose="present" waveUntil={waveUntil} />
    </group>
  );
}
