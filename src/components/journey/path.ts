import * as THREE from "three";

/**
 * Geometry of the space-to-Earth journey. Earth sits at the origin with
 * radius R; it is rotated so Chennai faces the final approach, with north
 * kept "up" on screen. Every keyframe is built from that local frame so the
 * whole route stays consistent if a constant changes.
 */
export const R = 10;
export const KM_PER_UNIT = 6371 / R;
export const MOON_RADIUS = 2.7;

const CHENNAI = { lat: 13.08, lon: 80.27 };

/** Direction of a lat/lon on three's SphereGeometry with an equirectangular map. */
function sphereDir(lat: number, lon: number) {
  const la = THREE.MathUtils.degToRad(lat);
  const ph = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-Math.cos(ph) * Math.cos(la), Math.sin(la), Math.sin(ph) * Math.cos(la));
}

function frame(up: THREE.Vector3) {
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(up, -up.y).normalize();
  const east = new THREE.Vector3().crossVectors(north, up).normalize();
  return { up, north, east };
}

// Chennai in the texture's own frame, and where we want it to end up.
const src = frame(sphereDir(CHENNAI.lat, CHENNAI.lon));
const D = new THREE.Vector3(0, 0.3, 1).normalize();
const dst = frame(D.clone());

const mSrc = new THREE.Matrix4().makeBasis(src.east, src.north, src.up);
const mDst = new THREE.Matrix4().makeBasis(dst.east, dst.north, dst.up);
/** Rotation applied to the Earth so Chennai points along D with north up. */
export const earthQuat = new THREE.Quaternion().setFromRotationMatrix(mDst.multiply(mSrc.transpose()));

const { north: N, east: E } = dst;
/** Local "up" over Chennai: the camera rolls onto it as it nears the surface. */
export const localUp = D.clone();
export const chennai = D.clone().multiplyScalar(R);

/** Sun direction: just over the eastern horizon as seen from Chennai — a sunrise over the Bay of Bengal. */
export const sunDir = E.clone().multiplyScalar(1).addScaledVector(D, -0.32).addScaledVector(N, 0.12).normalize();

const moonDir = D.clone().addScaledVector(E, 0.9).addScaledVector(N, 0.45).normalize();
export const moonPos = moonDir.clone().multiplyScalar(230);
const side = new THREE.Vector3().crossVectors(moonDir, N).normalize();

/** One keyframe per section: home, about, work, stack, contact. */
export const STAGES = [
  { name: "Deep space", section: "home" },
  { name: "Lunar flyby", section: "about" },
  { name: "Low Earth orbit", section: "work" },
  { name: "Atmospheric entry", section: "stack" },
  { name: "Above Chennai", section: "contact" },
] as const;

// Final view: from just south-west of Chennai, looking north-east up India's
// east coast (city lights below) with the sun rising over the sea to the right.
const heading = N.clone().multiplyScalar(0.8).addScaledVector(E, 0.6).normalize();
const finalPos = D.clone().multiplyScalar(R + 1.6).addScaledVector(heading, -2.2);
const finalLook = new THREE.Vector3()
  .copy(finalPos)
  .addScaledVector(heading, Math.cos(THREE.MathUtils.degToRad(30)) * 6)
  .addScaledVector(D, -Math.sin(THREE.MathUtils.degToRad(30)) * 6)
  .addScaledVector(D, 0.9);

export const camPoints = [
  moonDir.clone().multiplyScalar(560).addScaledVector(side, -70).addScaledVector(N, 30),
  moonPos.clone().addScaledVector(moonDir, 21).addScaledVector(side, -8).addScaledVector(N, 3),
  D.clone().addScaledVector(E, 0.85).addScaledVector(N, 0.35).normalize().multiplyScalar(26),
  D.clone().multiplyScalar(R + 4.2).addScaledVector(E, -2.8).addScaledVector(N, 1.6),
  finalPos,
];

export const lookPoints = [
  new THREE.Vector3(0, 0, 0).addScaledVector(side, -95).addScaledVector(N, -120),
  moonPos.clone().multiplyScalar(0.55).addScaledVector(side, 25).addScaledVector(N, -45),
  E.clone().multiplyScalar(5).addScaledVector(N, 2),
  chennai.clone(),
  finalLook,
];

export const camCurve = new THREE.CatmullRomCurve3(camPoints, false, "centripetal");
export const lookCurve = new THREE.CatmullRomCurve3(lookPoints, false, "centripetal");

/** Hold on each keyframe while its section is read, then glide to the next. */
export function easeStage(s: number) {
  const i = Math.min(Math.floor(s), STAGES.length - 2);
  const f = THREE.MathUtils.clamp(s - i, 0, 1);
  const t = THREE.MathUtils.clamp((f - 0.4) / 0.6, 0, 1);
  return (i + t * t * t * (t * (t * 6 - 15) + 10)) / (STAGES.length - 1);
}
