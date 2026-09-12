"use client";

/**
 * WebGL for /problem-solution. Loaded via next/dynamic (ssr:false) so three stays out of the shared bundle.
 *
 * The problem → solution story in one scene:
 *   fragments → four restless point clusters (notes, syllabus, calendar, budget) joined by broken, flickering links
 *   converge  → scroll (`progress`, written by GSAP) flies every point into a single Agent core
 *   ring      → a tilted orbit fades in once the core has formed
 */

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { TOKENS } from "./tokens";

const CENTERS: [number, number, number][] = [
  [-2.2, 1.25, 0.2],
  [2.05, 1.4, -0.6],
  [-1.85, -1.4, 0.5],
  [2.25, -1.15, -0.2],
];
const PAIRS: [number, number][] = [
  [0, 1],
  [2, 3],
  [0, 2],
  [1, 3],
  [0, 3],
  [1, 2],
];
const TILT = 0.5;

// Keep in sync with the drift applied to uC0..uC3 below.
function center(g: number, t: number, out: THREE.Vector3) {
  const c = CENTERS[g];
  return out.set(c[0] + Math.sin(t * 0.35 + g * 1.7) * 0.2, c[1] + Math.cos(t * 0.3 + g * 2.3) * 0.16, c[2]);
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uConverge;
  uniform float uPixelRatio;
  uniform float uOpacity;
  uniform vec3 uC0;
  uniform vec3 uC1;
  uniform vec3 uC2;
  uniform vec3 uC3;
  attribute vec4 aData;    // group, rand, param, size
  attribute vec3 aTarget;  // home on the Agent core
  attribute vec3 aColor;
  attribute vec3 aColor2;
  varying vec3 vColor;
  varying float vAlpha;

  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  vec3 centerOf(float g) {
    if (g < 0.5) return uC0;
    if (g < 1.5) return uC1;
    if (g < 2.5) return uC2;
    return uC3;
  }

  void main() {
    float g = aData.x;
    float r = aData.y;
    vec3 pos;
    vec3 col = aColor;
    float alpha;

    if (g < 3.5) {
      // Fragment: spin in place, jitter like a notification badge that won't go away
      vec3 local = position;
      local.xz = rot(uTime * 0.25 + g) * local.xz;
      local += 0.035 * vec3(sin(uTime * 2.1 + r * 40.0), cos(uTime * 1.7 + r * 30.0), 0.0) * (1.0 - uConverge);
      vec3 from = centerOf(g) + local;

      vec3 tgt = aTarget;
      tgt.xz = rot(uTime * 0.08) * tgt.xz;
      tgt *= 1.0 + 0.035 * sin(uTime * 0.8 + r * 6.283);

      // Staggered per point, so the clusters stream in rather than teleport
      float k = clamp(uConverge * 1.4 - r * 0.4, 0.0, 1.0);
      k = k * k * (3.0 - 2.0 * k);
      pos = mix(from, tgt, k);
      pos += vec3(-from.y, from.x, 0.0) * 0.28 * sin(k * 3.14159);
      col = mix(aColor, aColor2, k);
      alpha = mix(0.8, 0.55, k);
    } else if (g < 4.5) {
      pos = position;
      pos.x += cos(uTime * 0.15 + r * 10.0) * 0.18;
      pos.y += sin(uTime * 0.2 + r * 20.0) * 0.18;
      alpha = 0.5;
    } else {
      float a = aData.z + uTime * 0.1;
      vec3 p = vec3(cos(a), 0.0, sin(a)) * 1.85 + position * 0.025;
      pos = vec3(p.x, -p.z * sin(${TILT.toFixed(3)}), p.z * cos(${TILT.toFixed(3)}));
      alpha = 0.75 * smoothstep(0.65, 1.0, uConverge);
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aData.w * 1.5 * uPixelRatio * (10.0 / -mv.z);
    vColor = col;
    vAlpha = alpha * uOpacity;
  }
`;

const fragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.32, d) * vAlpha);
  }
`;

function buildPointData() {
  const PER = 700;
  const FRAGS = PER * 4;
  const DUST = 1200;
  const RING = 700;
  const total = FRAGS + DUST + RING;
  const position = new Float32Array(total * 3);
  const target = new Float32Array(total * 3);
  const color = new Float32Array(total * 3);
  const color2 = new Float32Array(total * 3);
  const data = new Float32Array(total * 4);

  const fragPal = [rgb(TOKENS.primaryContainer), rgb(TOKENS.secondary), rgb(TOKENS.tertiaryContainer), rgb(TOKENS.outline)];
  const corePal = [rgb(TOKENS.primaryContainer), rgb(TOKENS.primary), rgb(TOKENS.onSurface)];
  const dustPal = [rgb(TOKENS.outline), rgb(TOKENS.outlineVariant)];

  // Shuffle core slots so each fragment spreads across the whole sphere instead of one cap.
  const slots = Array.from({ length: FRAGS }, (_, i) => i);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const golden = Math.PI * (3 - Math.sqrt(5));

  let i = 0;
  for (let g = 0; g < 4; g++) {
    for (let k = 0; k < PER; k++, i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.5 * Math.pow(Math.random(), 0.6));
      position.set([v.x, v.y, v.z], i * 3);

      const s = slots[i];
      const y = 1 - (s / (FRAGS - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const th = golden * s;
      const rr = 1.05 * (Math.random() < 0.8 ? 0.94 + Math.random() * 0.06 : 0.35 + Math.random() * 0.55);
      target.set([Math.cos(th) * rad * rr, y * rr, Math.sin(th) * rad * rr], i * 3);

      color.set(fragPal[g], i * 3);
      const roll = Math.random();
      color2.set(roll < 0.7 ? corePal[0] : roll < 0.92 ? corePal[1] : corePal[2], i * 3);
      data.set([g, Math.random(), 0, 1.7 + Math.random() * 1.3], i * 4);
    }
  }
  for (let k = 0; k < DUST; k++, i++) {
    position.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 9, -4 + Math.random() * 5], i * 3);
    const c = Math.random() < 0.35 ? dustPal[0] : dustPal[1];
    color.set(c, i * 3);
    color2.set(c, i * 3);
    data.set([4, Math.random(), 0, 1.1 + Math.random() * 1.1], i * 4);
  }
  const ring = rgb(TOKENS.border);
  for (let k = 0; k < RING; k++, i++) {
    const j = new THREE.Vector3().randomDirection();
    position.set([j.x, j.y, j.z], i * 3);
    color.set(ring, i * 3);
    color2.set(ring, i * 3);
    data.set([5, Math.random(), (k / RING) * Math.PI * 2, 1.3], i * 4);
  }
  return { position, target, color, color2, data };
}

const POINTS = buildPointData();
// Each pair is drawn as two segments with a gap in the middle: the link exists, but it's broken.
const LINE_POSITIONS = new Float32Array(PAIRS.length * 2 * 6);

type PointsObj = THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
type LinesObj = THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;

function Scene({ progress }: { progress: RefObject<number> }) {
  const group = useRef<THREE.Group>(null);
  const points = useRef<PointsObj>(null);
  const lines = useRef<LinesObj>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const cs = useRef([0, 1, 2, 3].map(() => new THREE.Vector3()));
  const { viewport, gl } = useThree();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uConverge: { value: 0 },
      uPixelRatio: { value: 1 },
      uOpacity: { value: 0 },
      uC0: { value: new THREE.Vector3() },
      uC1: { value: new THREE.Vector3() },
      uC2: { value: new THREE.Vector3() },
      uC3: { value: new THREE.Vector3() },
    }),
    []
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    const g = group.current;
    const pts = points.current;
    const ln = lines.current;
    if (!g || !pts || !ln) return;

    const u = pts.material.uniforms;
    const dt = Math.min(delta, 1 / 30);
    const t = (u.uTime.value += dt);
    u.uPixelRatio.value = gl.getPixelRatio();
    u.uOpacity.value = Math.min(1, u.uOpacity.value + dt * 0.8);
    // Converge completes at 75% of the pinned scroll, leaving a beat to admire the core.
    const want = Math.min(1, (progress.current ?? 0) / 0.75);
    u.uConverge.value += (want - u.uConverge.value) * Math.min(1, dt * 5);
    const converge: number = u.uConverge.value;

    const c = cs.current;
    for (let k = 0; k < 4; k++) center(k, t, c[k]);
    u.uC0.value.copy(c[0]);
    u.uC1.value.copy(c[1]);
    u.uC2.value.copy(c[2]);
    u.uC3.value.copy(c[3]);

    g.rotation.y += (mouse.current.x * 0.3 - g.rotation.y) * Math.min(1, dt * 2.5);
    g.rotation.x += (mouse.current.y * 0.16 - g.rotation.x) * Math.min(1, dt * 2.5);
    const targetX = viewport.width * 0.24 * (1 - converge * 0.15);
    g.position.x += (targetX - g.position.x) * Math.min(1, dt * 3);

    // Broken links, collapsing along with the fragments
    const arr = ln.geometry.attributes.position.array as Float32Array;
    const s = 1 - converge;
    PAIRS.forEach(([a, b], p) => {
      const A = c[a].clone().multiplyScalar(s);
      const B = c[b].clone().multiplyScalar(s);
      const m1 = A.clone().lerp(B, 0.43);
      const m2 = A.clone().lerp(B, 0.57);
      arr.set([A.x, A.y, A.z, m1.x, m1.y, m1.z, m2.x, m2.y, m2.z, B.x, B.y, B.z], p * 12);
    });
    ln.geometry.attributes.position.needsUpdate = true;
    const flicker = 0.7 + 0.3 * Math.sin(t * 9) * Math.sin(t * 3.1);
    ln.material.opacity = 0.85 * u.uOpacity.value * Math.pow(s, 2) * flicker;
  });

  return (
    <group ref={group} scale={0.8}>
      <lineSegments ref={lines} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[LINE_POSITIONS, 3]} usage={THREE.DynamicDrawUsage} />
        </bufferGeometry>
        <lineBasicMaterial color={TOKENS.outline} transparent opacity={0} depthTest={false} />
      </lineSegments>
      <points ref={points} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[POINTS.position, 3]} />
          <bufferAttribute attach="attributes-aTarget" args={[POINTS.target, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[POINTS.color, 3]} />
          <bufferAttribute attach="attributes-aColor2" args={[POINTS.color2, 3]} />
          <bufferAttribute attach="attributes-aData" args={[POINTS.data, 4]} />
        </bufferGeometry>
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} depthTest={false} />
      </points>
    </group>
  );
}

export default function PSCanvas({ progress, active }: { progress: RefObject<number>; active: boolean }) {
  const [maxDpr, setMaxDpr] = useState(1.5);
  return (
    <Canvas
      dpr={[1, maxDpr]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, 10], fov: 35 }}
      gl={{ antialias: false, alpha: true, depth: false, stencil: false, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <PerformanceMonitor onDecline={() => setMaxDpr(1)} onIncline={() => setMaxDpr(1.5)} flipflops={3} onFallback={() => setMaxDpr(1)} />
      <Scene progress={progress} />
    </Canvas>
  );
}
