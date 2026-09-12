"use client";
// Extruded 3D donut for spending by category. Segment height scales with share; hover lifts a slice.

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useWebGL } from "@/components/landing/useMedia";
import { useCanvasActive } from "./useCanvasActive";

export type Slice = { label: string; value: number; color: string };

function Segment({ a0, a1, color, depth, hovered, dim, onHover, index }: { a0: number; a1: number; color: string; depth: number; hovered: boolean; dim: boolean; onHover: (i: number | null) => void; index: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const R = 1.45;
    const r = 0.86;
    const gap = 0.018;
    const s = new THREE.Shape();
    s.absarc(0, 0, R, a0 + gap, a1 - gap, false);
    s.absarc(0, 0, r, a1 - gap, a0 + gap, true);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3, curveSegments: Math.max(8, Math.round((a1 - a0) * 40)) });
    return g;
  }, [a0, a1, depth]);
  useEffect(() => () => geo.dispose(), [geo]);
  const mid = (a0 + a1) / 2;
  const grow = useRef(0);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    grow.current = Math.min(1, grow.current + dt * 1.6);
    const e = 1 - Math.pow(1 - grow.current, 3);
    mesh.current.scale.z += ((hovered ? 1.35 : 1) * e - mesh.current.scale.z) * Math.min(1, dt * 10);
    const push = hovered ? 0.12 : 0;
    mesh.current.position.x += (Math.cos(mid) * push - mesh.current.position.x) * Math.min(1, dt * 10);
    mesh.current.position.y += (Math.sin(mid) * push - mesh.current.position.y) * Math.min(1, dt * 10);
  });
  return (
    <mesh
      ref={mesh}
      geometry={geo}
      scale={[1, 1, 0.001]}
      onPointerOver={(e) => (e.stopPropagation(), onHover(index))}
      onPointerOut={() => onHover(null)}
    >
      <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} transparent opacity={dim ? 0.45 : 1} />
    </mesh>
  );
}

function Scene({ slices, hover, setHover }: { slices: Slice[]; hover: number | null; setHover: (i: number | null) => void }) {
  const group = useRef<THREE.Group>(null);
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const max = Math.max(...slices.map((s) => s.value), 1);
  const segs = slices.map((s, i) => {
    const before = slices.slice(0, i).reduce((sum, x) => sum + x.value, 0);
    const a1 = Math.PI / 2 - (before / total) * Math.PI * 2;
    const a0 = a1 - (s.value / total) * Math.PI * 2;
    return { ...s, a0, a1, depth: 0.16 + (s.value / max) * 0.38, i };
  });
  useFrame((state, dt) => {
    if (!group.current) return;
    group.current.rotation.z += dt * (hover === null ? 0.08 : 0);
    group.current.rotation.x += (-0.95 + state.pointer.y * 0.12 - group.current.rotation.x) * 0.05;
    group.current.rotation.y += (state.pointer.x * 0.18 - group.current.rotation.y) * 0.05;
  });
  return (
    <>
      <ambientLight intensity={1.4} />
      <directionalLight position={[2.5, 4, 5]} intensity={1.8} />
      <directionalLight position={[-3, -2, 2]} intensity={0.5} color="#ffdbc9" />
      <group ref={group} rotation={[-0.95, 0, 0]}>
        {segs.map((s) => (
          <Segment key={s.label} index={s.i} a0={s.a0} a1={s.a1} color={s.color} depth={s.depth} hovered={hover === s.i} dim={hover !== null && hover !== s.i} onHover={setHover} />
        ))}
      </group>
    </>
  );
}

/** Flat SVG donut for devices without WebGL or with reduced motion. */
function FlatDonut({ slices, hover, setHover }: { slices: Slice[]; hover: number | null; setHover: (i: number | null) => void }) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = 70;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90" onMouseLeave={() => setHover(null)}>
      {slices.map((s, i) => {
        const before = slices.slice(0, i).reduce((sum, x) => sum + x.value, 0);
        return (
          <circle key={s.label} cx="100" cy="100" r={r} fill="none" stroke={s.color} strokeWidth={hover === i ? 34 : 28} strokeDasharray={`${(s.value / total) * c - 2} ${c}`} strokeDashoffset={-(before / total) * c} opacity={hover === null || hover === i ? 1 : 0.45} onMouseEnter={() => setHover(i)} style={{ transition: "stroke-width .2s, opacity .2s" }} />
        );
      })}
    </svg>
  );
}

export default function Donut3D({ slices, hover, setHover, className = "" }: { slices: Slice[]; hover: number | null; setHover: (i: number | null) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { active, reduced } = useCanvasActive(ref);
  const webgl = useWebGL();
  const [ready, setReady] = useState(false);
  if (!webgl || reduced)
    return (
      <div ref={ref} className={className}>
        <FlatDonut slices={slices} hover={hover} setHover={setHover} />
      </div>
    );
  return (
    <div ref={ref} className={`${className} transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`} onPointerLeave={() => setHover(null)}>
      <Canvas frameloop={active ? "always" : "demand"} dpr={[1, 1.75]} camera={{ position: [0, 0, 5], fov: 38 }} gl={{ alpha: true, antialias: true, powerPreference: "low-power" }} onCreated={() => setReady(true)}>
        <Scene slices={slices} hover={hover} setHover={setHover} />
      </Canvas>
    </div>
  );
}
