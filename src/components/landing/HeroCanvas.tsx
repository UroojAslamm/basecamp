"use client";

/**
 * The only WebGL on the page. Loaded via next/dynamic from Hero, so three / R3F / drei
 * never enter the shared bundle.
 *
 * One draw call of ~7k points (custom shader) + one 6-vertex LineSegments:
 *   core      → the Agent
 *   clusters  → Study / Finance / Calendar, orbiting on a tilted ring
 *   packets   → requests travelling core → specialist
 *   ring/dust → quiet structure
 * Mouse tilts the group; scroll (`progress`, written by GSAP) pulls the specialists into the core.
 */

import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { TOKENS } from "./tokens";

const ORBIT_R = 2.35;
const TILT = 0.45;
const ORBIT_SPEED = 0.12;
const TAU3 = (Math.PI * 2) / 3;

// Keep in sync with orbitPos() in the vertex shader.
function orbitPos(a: number, r: number, out: THREE.Vector3) {
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  return out.set(x, -z * Math.sin(TILT), z * Math.cos(TILT));
}

// Raw sRGB triplets: the shader writes straight to the (sRGB) canvas, so we skip three's linear conversion.
function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

const vertex = /* glsl */ `
  uniform float uTime;
  uniform float uConverge;
  uniform float uPixelRatio;
  uniform float uOpacity;
  attribute vec4 aData;   // group, rand, param, size
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  vec3 orbitPos(float a, float r) {
    vec3 p = vec3(cos(a) * r, 0.0, sin(a) * r);
    return vec3(p.x, -p.z * sin(${TILT.toFixed(3)}), p.z * cos(${TILT.toFixed(3)}));
  }
  mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

  void main() {
    float g = aData.x;
    float r = aData.y;
    float param = aData.z;
    float R = ${ORBIT_R.toFixed(3)} * (1.0 - uConverge);
    vec3 pos = position;
    float alpha = 1.0;

    if (g < 0.5) {
      // Agent core: slow spin + breathing; swells as specialists merge into it
      pos.xz = rot(uTime * 0.05) * pos.xz;
      pos *= (1.0 + 0.035 * sin(uTime * 0.8 + r * 6.283)) * (1.0 + 0.22 * uConverge);
      alpha = 0.5;
    } else if (g < 3.5) {
      float a = uTime * ${ORBIT_SPEED.toFixed(3)} + (g - 1.0) * ${TAU3.toFixed(4)};
      pos.xz = rot(uTime * 0.2 + g) * pos.xz;
      pos = orbitPos(a, R) + pos * (1.0 - 0.65 * uConverge);
      alpha = 0.7;
    } else if (g < 4.5) {
      pos.x += cos(uTime * 0.15 + r * 10.0) * 0.18;
      pos.y += sin(uTime * 0.2 + r * 20.0) * 0.18;
      alpha = 0.55 * (1.0 - 0.5 * uConverge);
    } else if (g < 5.5) {
      pos = orbitPos(param, R) + position * 0.03;
      alpha = 0.7 * (1.0 - uConverge);
    } else {
      float a = uTime * ${ORBIT_SPEED.toFixed(3)} + param * ${TAU3.toFixed(4)};
      float f = fract(uTime * 0.16 + r);
      pos = mix(vec3(0.0), orbitPos(a, R), f);
      alpha = sin(f * 3.14159) * (1.0 - uConverge);
    }

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aData.w * 1.5 * uPixelRatio * (10.0 / -mv.z);
    vColor = aColor;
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

function buildPointData(density = 1) {
  // density < 1 thins the cloud for small in-app placements (ambient dust thins fastest).
  const n = (v: number, f = density) => Math.max(3, Math.round(v * f));
  const COUNTS = { core: n(1800), cluster: n(650), dust: n(1300, density * density), ring: n(900), packets: n(90) };
  const total = COUNTS.core + COUNTS.cluster * 3 + COUNTS.dust + COUNTS.ring + COUNTS.packets;
  const position = new Float32Array(total * 3);
  const color = new Float32Array(total * 3);
  const data = new Float32Array(total * 4);

  const pal = {
    core: [rgb(TOKENS.primaryContainer), rgb(TOKENS.primary), rgb(TOKENS.onSurface)],
    clusters: [rgb(TOKENS.primaryContainer), rgb(TOKENS.secondary), rgb(TOKENS.tertiaryContainer)],
    dust: [rgb(TOKENS.outline), rgb(TOKENS.outlineVariant)],
    ring: rgb(TOKENS.border),
    packet: rgb(TOKENS.primaryContainer),
  };

  let i = 0;
  const put = (p: [number, number, number], c: [number, number, number], g: number, param: number, size: number) => {
    position.set(p, i * 3);
    color.set(c, i * 3);
    data.set([g, Math.random(), param, size], i * 4);
    i++;
  };

  // Core: fibonacci shell with a soft inner fill
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let k = 0; k < COUNTS.core; k++) {
    const y = 1 - (k / (COUNTS.core - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * k;
    const r = 1.05 * (Math.random() < 0.8 ? 0.94 + Math.random() * 0.06 : 0.35 + Math.random() * 0.55);
    const roll = Math.random();
    const c = roll < 0.7 ? pal.core[0] : roll < 0.92 ? pal.core[1] : pal.core[2];
    put([Math.cos(th) * rad * r, y * r, Math.sin(th) * rad * r], c, 0, 0, 1.6 + Math.random() * 1.1);
  }

  // Specialist clusters: dense gaussian-ish balls
  for (let g = 0; g < 3; g++) {
    for (let k = 0; k < COUNTS.cluster; k++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.42 * Math.pow(Math.random(), 0.6));
      put([v.x, v.y, v.z], pal.clusters[g], g + 1, 0, 1.8 + Math.random() * 1.4);
    }
  }

  // Ambient dust
  for (let k = 0; k < COUNTS.dust; k++) {
    const c = Math.random() < 0.35 ? pal.dust[0] : pal.dust[1];
    put([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 9, -4 + Math.random() * 5], c, 4, 0, 1.1 + Math.random() * 1.1);
  }

  // Orbit ring (param = angle)
  for (let k = 0; k < COUNTS.ring; k++) {
    const j = new THREE.Vector3().randomDirection();
    put([j.x, j.y, j.z], pal.ring, 5, (k / COUNTS.ring) * Math.PI * 2, 1.3);
  }

  // Packets (param = target cluster)
  for (let k = 0; k < COUNTS.packets; k++) {
    put([0, 0, 0], pal.packet, 6, k % 3, 3.2);
  }

  return { position, color, data };
}

// Built once per density (the landing only ever uses 1) — this chunk is client-only (next/dynamic, ssr:false).
const POINT_CACHE = new Map<number, ReturnType<typeof buildPointData>>();
function pointsFor(density: number) {
  let p = POINT_CACHE.get(density);
  if (!p) POINT_CACHE.set(density, (p = buildPointData(density)));
  return p;
}

type PointsObj = THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
type LinesObj = THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;

function Scene({ progress, offset, density }: { progress: RefObject<number>; offset: number; density: number }) {
  const POINTS = useMemo(() => pointsFor(density), [density]);
  const LINE_POSITIONS = useMemo(() => new Float32Array(18), []);
  const group = useRef<THREE.Group>(null);
  const points = useRef<PointsObj>(null);
  const lines = useRef<LinesObj>(null);
  const mouse = useRef({ x: 0, y: 0 });
  const tmp = useRef(new THREE.Vector3());
  const { viewport, gl } = useThree();

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uConverge: { value: 0 }, uPixelRatio: { value: 1 }, uOpacity: { value: 0 } }),
    []
  );

  useEffect(() => {
    // Canvas is pointer-events:none behind the copy, so listen on window.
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
    // Accumulate our own clock so pausing (frameloop "never") doesn't jump the orbit on resume.
    const dt = Math.min(delta, 1 / 30);
    const t = (u.uTime.value += dt);
    u.uPixelRatio.value = gl.getPixelRatio();
    u.uOpacity.value = Math.min(1, u.uOpacity.value + dt * 0.8);
    u.uConverge.value += ((progress.current ?? 0) - u.uConverge.value) * Math.min(1, dt * 6);
    const converge: number = u.uConverge.value;

    g.rotation.y += (mouse.current.x * 0.35 - g.rotation.y) * Math.min(1, dt * 2.5);
    g.rotation.x += (mouse.current.y * 0.18 - g.rotation.x) * Math.min(1, dt * 2.5);
    // Sit right of the headline on wide screens; drift toward centre as it converges.
    const targetX = viewport.width * offset * (1 - converge * 0.4);
    g.position.x += (targetX - g.position.x) * Math.min(1, dt * 3);

    // Routing lines core → specialist, mirroring the shader's orbit
    const R = ORBIT_R * (1 - converge);
    const attr = ln.geometry.attributes.position;
    const arr = attr.array as Float32Array;
    for (let k = 0; k < 3; k++) {
      const p = orbitPos(t * ORBIT_SPEED + k * TAU3, R, tmp.current);
      arr.set([0, 0, 0, p.x, p.y, p.z], k * 6);
    }
    attr.needsUpdate = true;
    ln.material.opacity = 0.9 * u.uOpacity.value * (1 - converge);
  });

  return (
    <group ref={group} scale={0.85}>
      <lineSegments ref={lines} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[LINE_POSITIONS, 3]} usage={THREE.DynamicDrawUsage} />
        </bufferGeometry>
        <lineBasicMaterial color={TOKENS.border} transparent opacity={0} depthTest={false} />
      </lineSegments>
      <points ref={points} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[POINTS.position, 3]} />
          <bufferAttribute attach="attributes-aColor" args={[POINTS.color, 3]} />
          <bufferAttribute attach="attributes-aData" args={[POINTS.data, 4]} />
        </bufferGeometry>
        <shaderMaterial vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms} transparent depthWrite={false} depthTest={false} />
      </points>
    </group>
  );
}
/** `offset`: horizontal position as a fraction of viewport width (landing hero sits right of the headline). */
export default function HeroCanvas({ progress, active, offset = 0.25, density = 1 }: { progress: RefObject<number>; active: boolean; offset?: number; density?: number }) {
  // Upper DPR bound; [1, max] also clamps to the device, so 1× screens never oversample.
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
      <Scene progress={progress} offset={offset} density={density} />
    </Canvas>
  );
}
