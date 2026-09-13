"use client";

/**
 * WebGL stage for the island tour. Loaded via next/dynamic (ssr:false) so three / R3F / drei
 * stay out of the shared bundle.
 *
 * GSAP writes camera targets into `tourState.cam`; the rig here eases toward them every frame
 * (so scrubbing feels like flying, not snapping), then projects each zone anchor to screen
 * space for the DOM leader lines.
 */

import { useEffect, useRef, useState, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { IslandModel } from "./IslandModel";
import { tourState, STILL_KEY, SPIN_KEY, type CamKey, type Projected } from "./tour";

const FOV = 32;

function Rig({ still, spin }: { still: boolean; spin: boolean }) {
  const fixed = still ? STILL_KEY : spin ? SPIN_KEY : null;
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const cur = useRef<CamKey>({ ...(fixed ?? tourState.cam) });
  const pointer = useRef({ x: 0, y: 0, sx: 0, sy: 0 });
  const tmp = useRef({ target: new THREE.Vector3(), v: new THREE.Vector3(), pts: [0, 1, 2, 3].map((): Projected => ({ x: 0, y: 0, visible: false })) });

  useEffect(() => {
    if (still || !window.matchMedia("(pointer: fine)").matches) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [still]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 20);
    const c = cur.current;
    const k = still ? 1 : 1 - Math.exp(-dt * 4.2);
    const goal = fixed ?? tourState.cam;
    for (const key of Object.keys(goal) as (keyof CamKey)[]) c[key] += (goal[key] - c[key]) * k;

    const p = pointer.current;
    p.sx += (p.x - p.sx) * (1 - Math.exp(-dt * 2.5));
    p.sy += (p.y - p.sy) * (1 - Math.exp(-dt * 2.5));

    // Portrait screens: back off so the island still fits across the narrow axis.
    const aspect = size.width / Math.max(1, size.height);
    const fit = aspect < 1.5 ? Math.pow(1.5 / aspect, 0.78) : 1;
    const d = c.d * fit;
    const az = c.az + p.sx * 0.05;
    const el = c.el - p.sy * 0.03;

    const target = tmp.current.target.set(c.tx, c.ty, c.tz);
    camera.position.set(target.x + Math.sin(az) * Math.cos(el) * d, target.y + Math.sin(el) * d, target.z + Math.cos(az) * Math.cos(el) * d);
    camera.lookAt(target);
    // Shift the frame (not the camera) so subjects can sit beside the copy with no perspective skew.
    camera.setViewOffset(size.width, size.height, -c.ox * size.width, -c.oy * size.height, size.width, size.height);
    camera.updateMatrixWorld();

    const cb = tourState.onProject;
    if (!cb || fixed) return;
    const pts = tmp.current.pts;
    tourState.anchors.forEach((a, i) => {
      if (!a) return void (pts[i].visible = false);
      const v = a.getWorldPosition(tmp.current.v).project(camera);
      pts[i].x = ((v.x + 1) / 2) * size.width;
      pts[i].y = ((1 - v.y) / 2) * size.height;
      pts[i].visible = v.z < 1;
    });
    cb(pts);
  });

  return null;
}

function Lights({ shadows, lite }: { shadows: boolean; lite: boolean }) {
  return (
    <>
      <hemisphereLight args={["#fff8f3", "#a7cbe3", 1.15]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        color="#fff1e2"
        position={[6, 11, 7]}
        intensity={2.3}
        castShadow={shadows}
        shadow-mapSize={[lite ? 1024 : 2048, lite ? 1024 : 2048]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-radius={3}
      />
      <directionalLight color="#c0e5fd" position={[-8, 4, -6]} intensity={0.5} />
      {/* Offline studio environment for the metal + crystal reflections — no HDR download. */}
      <Environment resolution={lite ? 64 : 128} frames={1} environmentIntensity={0.9}>
        <Lightformer form="rect" intensity={2.4} color="#fff3e6" position={[0, 6, 2]} rotation-x={Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffdbc9" position={[-6, 2, 3]} rotation-y={Math.PI / 2.5} scale={[6, 3, 1]} />
        <Lightformer form="rect" intensity={1.1} color="#c0e5fd" position={[6, 1.5, -2]} rotation-y={-Math.PI / 2.5} scale={[6, 3, 1]} />
        <Lightformer form="ring" intensity={0.8} color="#fff8f3" position={[0, -4, 4]} scale={4} />
      </Environment>
    </>
  );
}

export type IslandCanvasProps = {
  /** Render loop runs only while the tour is on screen. */
  active: boolean;
  /** Phones / coarse pointers: lower DPR, no shadows, cheaper crystal. */
  lite: boolean;
  /** Reduced motion: one static overview frame, no idle animation. */
  still?: boolean;
  /** In-app badge: fixed camera, the island turns slowly. */
  spin?: boolean;
  /** 0..1 — lights the agent routing threads (e.g. while the user types). Defaults to the tour's value. */
  routing?: RefObject<number>;
  onReady?: () => void;
};

export default function IslandCanvas({ active, lite, still = false, spin = false, routing, onReady }: IslandCanvasProps) {
  const [maxDpr, setMaxDpr] = useState(lite ? 1.5 : 1.75);
  const shadows = !lite;

  return (
    <Canvas
      dpr={[1, maxDpr]}
      frameloop={still ? "demand" : active ? "always" : "never"}
      shadows={shadows ? "percentage" : false}
      camera={{ fov: FOV, near: 0.5, far: 140, position: [0, 8, 20] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      onCreated={({ gl, scene }) => {
        // Neutral keeps DESIGN.md hues honest (ACES would desaturate the parchment + leather).
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1.02;
        scene.fog = new THREE.Fog("#fbf1e6", 48, 120);
        requestAnimationFrame(() => onReady?.());
      }}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <PerformanceMonitor
        onDecline={() => setMaxDpr(1)}
        onIncline={() => setMaxDpr(lite ? 1.5 : 1.75)}
        flipflops={3}
        onFallback={() => setMaxDpr(1)}
      />
      <Lights shadows={shadows} lite={lite} />
      <IslandModel lite={lite} shadows={shadows} still={still} spin={spin} routing={routing} />
      <Rig still={still} spin={spin} />
    </Canvas>
  );
}
