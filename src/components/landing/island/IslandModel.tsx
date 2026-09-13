"use client";

/**
 * The BaseCamp island, built entirely from code (no GLB, no network).
 *
 *   Library (Learn)      west   — wood deck, bookshelf, notebooks, drifting pages
 *   Clock tower (Plan)   north  — stone tower with a live clock, calendar tiles, kanban board
 *   Vault (Spend)        east   — steel plinth, safe with its door ajar, coins, receipts
 *   Campfire (Ask)       south  — stone ring, logs, flame + embers
 *   Crystal              centre — the router agent; threads run fire → crystal → zones
 *
 * Colours come from DESIGN.md (parchment, leather brown, marine slate, terracotta) plus a
 * muted sage for planting. Everything shares a handful of materials so the draw list stays short.
 */

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { tourState } from "./tour";

const TAU = Math.PI * 2;

// ── Palette ────────────────────────────────────────────────────────────────────────────
const C = {
  sandTop: "#ecdcc5",
  band: "#b7cdb2",
  plaza: "#e2d2bb",
  plank: "#c89a6c",
  deck: "#9a6238",
  wood: "#c79b6e",
  woodDark: "#6b3a1f",
  stone: "#f1e2cf",
  trim: "#c8876a",
  roof: "#c47a52",
  towerPad: "#a7cbe3",
  steel: "#cdd5da",
  safe: "#d9d3c7",
  gold: "#e0b25a",
  paper: "#fffaf2",
  ink: "#2e5266",
  sage: "#9fb89a",
  sageDark: "#7f9c80",
  sageLight: "#c3d3b3",
  dry: "#cdbf94",
  rock: "#a39b92",
  accent: "#e8846f",
  leather: "#8b4513",
  slate: "#3f6377",
  muted: "#71838E",
  sky: "#a7cbe3",
} as const;

const BOOK_COLORS = [C.slate, C.leather, "#90402f", C.muted, C.sky, C.accent, "#f5e6d3", "#54433a", "#c0e5fd"];

// ── Deterministic randomness so the island is identical on every visit ──────────────────
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Island outline ─────────────────────────────────────────────────────────────────────
const R = 4.9;
const SX = 1.14;
function rimR(a: number) {
  return R * (1 + 0.09 * Math.sin(2 * a + 0.6) + 0.06 * Math.sin(3 * a + 2.1) + 0.035 * Math.sin(5 * a + 0.3));
}
/** Is (x,z) on the island top with `margin` to spare? */
function onIsland(x: number, z: number, margin: number) {
  const a = Math.atan2(z, x / SX);
  const r = Math.hypot(x / SX, z);
  return r < rimR(a) - margin;
}

// Zone centres on the island top (x, z)
export const ZONES = {
  learn: { x: -3.0, z: 0.4, r: 1.35 },
  plan: { x: 0.2, z: -2.6, r: 1.2 },
  spend: { x: 3.0, z: 0.5, r: 1.3 },
  ask: { x: 0, z: 2.6, r: 1.0 },
} as const;
const ZONE_LIST = [ZONES.learn, ZONES.plan, ZONES.spend, ZONES.ask];
const CRYSTAL_Y = 1.5;

// ── Shared materials / geometries (module scope: this chunk is client-only) ─────────────
const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra });

const M = {
  sandTop: std(C.sandTop, { roughness: 0.95 }),
  band: std(C.band, { roughness: 0.9 }),
  plaza: std(C.plaza, { roughness: 1 }),
  plank: std(C.plank, { roughness: 0.8 }),
  deck: std(C.deck, { roughness: 0.6 }),
  wood: std(C.wood, { roughness: 0.65 }),
  woodDark: std(C.woodDark, { roughness: 0.8 }),
  stone: std(C.stone, { roughness: 0.9 }),
  trim: std(C.trim, { roughness: 0.8 }),
  roof: std(C.roof, { roughness: 0.45, metalness: 0.35 }),
  towerPad: std(C.towerPad, { roughness: 0.7 }),
  steel: std(C.steel, { roughness: 0.4, metalness: 0.3 }),
  safe: std(C.safe, { roughness: 0.38, metalness: 0.35 }),
  safeDark: std("#3b3732", { roughness: 0.7, metalness: 0.2 }),
  gold: std(C.gold, { roughness: 0.32, metalness: 0.55 }),
  paper: std(C.paper, { roughness: 0.9, side: THREE.DoubleSide }),
  ink: std(C.ink, { roughness: 0.6 }),
  white: std("#ffffff", { roughness: 0.8 }),
  rock: std(C.rock, { roughness: 0.95, flatShading: true }),
  bush: std(C.sage, { roughness: 0.95, flatShading: true }),
  leather: std(C.leather, { roughness: 0.7 }),
  cloud: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, emissive: "#fff8f3", emissiveIntensity: 0.45 }),
  lantern: new THREE.MeshStandardMaterial({ color: "#ffd9a8", emissive: "#ffb56b", emissiveIntensity: 1.6, toneMapped: false }),
};

const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 24),
  cylLo: new THREE.CylinderGeometry(1, 1, 1, 10),
  coin: new THREE.CylinderGeometry(0.12, 0.12, 0.035, 20),
  blade: new THREE.ConeGeometry(0.035, 0.3, 4).translate(0, 0.15, 0),
  sphere: new THREE.SphereGeometry(1, 20, 14),
  ico: new THREE.IcosahedronGeometry(1, 1),
  dodeca: new THREE.DodecahedronGeometry(1, 0),
  plane: new THREE.PlaneGeometry(1, 1),
};

// ── Canvas textures (drawn once) ───────────────────────────────────────────────────────
function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

let TEX: ReturnType<typeof buildTextures> | null = null;
function textures() {
  return (TEX ??= buildTextures());
}
function buildTextures() {
  const calendar = (day: string, head: string) =>
    tex(128, 140, (g) => {
      roundRect(g, 0, 0, 128, 140, 10, "#fffaf2");
      roundRect(g, 0, 0, 128, 34, 10, head);
      g.fillRect(0, 20, 128, 14);
      g.fillStyle = "#fffaf2";
      g.font = "600 15px Inter, sans-serif";
      g.textAlign = "center";
      g.fillText("OCT", 64, 23);
      g.fillStyle = C.ink;
      g.font = "600 30px 'Playfair Display', serif";
      g.fillText(day, 64, 72);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 7; k++) roundRect(g, 14 + k * 15, 88 + r * 15, 10, 10, 2, r === 1 && k === 3 ? head : "#e6d8c5");
    });
  return {
    cal1: calendar("14", C.accent),
    cal2: calendar("21", C.slate),
    cal3: calendar("03", C.leather),
    kanban: tex(256, 192, (g) => {
      roundRect(g, 0, 0, 256, 192, 12, "#fffaf2");
      const cols = [
        [C.accent, "#f3b8a8", "#f3b8a8"],
        [C.sky, "#c0e5fd", C.sky, "#c0e5fd"],
        [C.sage, C.sageLight],
      ];
      cols.forEach((col, i) => {
        const x = 12 + i * 81;
        roundRect(g, x, 12, 70, 10, 3, "#e6d8c5");
        col.forEach((c, j) => roundRect(g, x, 30 + j * 38, 70, 30, 5, c));
      });
    }),
    receipt: tex(96, 200, (g) => {
      g.fillStyle = "#fffdf8";
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(96, 0);
      g.lineTo(96, 188);
      for (let x = 96; x >= 0; x -= 12) g.lineTo(x, x % 24 === 0 ? 200 : 188);
      g.closePath();
      g.fill();
      g.fillStyle = "#c9bfb3";
      for (let i = 0; i < 9; i++) {
        g.fillRect(12, 22 + i * 14, 38 + ((i * 17) % 22), 5);
        g.fillRect(70, 22 + i * 14, 14, 5);
      }
      g.fillStyle = C.ink;
      g.fillRect(12, 160, 40, 7);
      g.fillRect(64, 160, 20, 7);
    }),
    notebook: tex(256, 176, (g) => {
      roundRect(g, 0, 0, 256, 176, 6, "#fffaf2");
      g.fillStyle = "#e6d8c5";
      g.fillRect(126, 0, 4, 176);
      g.strokeStyle = "#cfe3ef";
      g.lineWidth = 2;
      for (let y = 26; y < 170; y += 14) {
        g.beginPath();
        g.moveTo(12, y);
        g.lineTo(118, y);
        g.moveTo(138, y);
        g.lineTo(244, y);
        g.stroke();
      }
      g.fillStyle = C.ink;
      [0, 1, 2, 3, 4, 5, 6].forEach((i) => g.fillRect(16, 20 + i * 14, 40 + ((i * 29) % 56), 3));
      g.fillStyle = C.leather;
      g.fillRect(142, 20, 70, 4);
      [1, 2, 3, 4].forEach((i) => g.fillRect(142, 20 + i * 14, 30 + ((i * 31) % 64), 3));
    }),
    page: tex(96, 128, (g) => {
      g.fillStyle = "#fffaf2";
      g.fillRect(0, 0, 96, 128);
      g.fillStyle = "#cdbfb0";
      for (let i = 0; i < 8; i++) g.fillRect(10, 16 + i * 13, 50 + ((i * 23) % 26), 3);
    }),
    glow: tex(128, 128, (g) => {
      const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      grd.addColorStop(0, "rgba(255,190,120,0.85)");
      grd.addColorStop(0.35, "rgba(232,132,111,0.35)");
      grd.addColorStop(1, "rgba(232,132,111,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 128, 128);
    }),
  };
}

// ── Instancing helper ──────────────────────────────────────────────────────────────────
type Item = { p: [number, number, number]; r?: [number, number, number]; s?: [number, number, number]; c?: string };

function Instances({ geometry, material, items }: { geometry: THREE.BufferGeometry; material: THREE.Material; items: Item[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current!;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.rotation.set(...(it.r ?? [0, 0, 0]));
      o.scale.set(...(it.s ?? [1, 1, 1]));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (it.c) m.setColorAt(i, col.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} />;
}

// ── Terrain ────────────────────────────────────────────────────────────────────────────
function slabGeometry() {
  const shape = new THREE.Shape();
  const N = 160;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU;
    const r = rimR(a);
    // Shape Y becomes world −Z after rotateX(−π/2), so flip it here.
    const x = Math.cos(a) * r * SX;
    const y = -Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const depth = 0.45;
  const bevel = 0.2;
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.22, bevelSegments: 5, steps: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -(depth + bevel), 0);
  return geo;
}

function rockGeometry() {
  const rand = rng(7);
  const SEG = 56;
  const RINGS = 8;
  const tip = new THREE.Vector3(0.45, -5.4, -0.35);
  const top = new THREE.Color("#50707f");
  const bot = new THREE.Color("#1c3140");
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const c = new THREE.Color();
  for (let k = 0; k <= RINGS; k++) {
    const t = k / RINGS;
    const s = k === RINGS ? 0.06 : Math.pow(1 - t, 0.85);
    const baseY = -0.72 - t * 4.3;
    for (let j = 0; j < SEG; j++) {
      const a = (j / SEG) * TAU;
      const jitter = k === 0 ? 0 : (rand() - 0.5) * 0.24;
      const r = rimR(a) * s * (1 + jitter);
      const x = Math.cos(a) * r * SX + tip.x * t * t;
      const z = Math.sin(a) * r + tip.z * t * t;
      const y = baseY + (k > 0 && k < RINGS ? (rand() - 0.5) * 0.4 : 0);
      pos.push(x, y, z);
      c.copy(top).lerp(bot, Math.pow(t, 0.8)).multiplyScalar(0.92 + rand() * 0.16);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let k = 0; k < RINGS; k++)
    for (let j = 0; j < SEG; j++) {
      const a = k * SEG + j;
      const b = k * SEG + ((j + 1) % SEG);
      const cc = (k + 1) * SEG + j;
      const d = (k + 1) * SEG + ((j + 1) % SEG);
      idx.push(a, cc, b, b, cc, d);
    }
  // Cap the bottom ring with a fan to the tip
  const tipIndex = pos.length / 3;
  pos.push(tip.x, tip.y - 0.3, tip.z);
  col.push(bot.r, bot.g, bot.b);
  for (let j = 0; j < SEG; j++) idx.push(RINGS * SEG + j, tipIndex, RINGS * SEG + ((j + 1) % SEG));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function Terrain() {
  const slab = useMemo(() => slabGeometry(), []);
  const rock = useMemo(() => rockGeometry(), []);
  const rockMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, side: THREE.DoubleSide }), []);
  return (
    <group>
      <mesh geometry={slab} material={[M.sandTop, M.band]} receiveShadow />
      <mesh geometry={rock} material={rockMat} userData={{ noShadow: true }} />
      {/* Central plaza under the crystal */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0.1]} material={M.plaza} receiveShadow>
        <circleGeometry args={[1.05, 48]} />
      </mesh>
    </group>
  );
}

// ── Paths: plank boardwalks from the plaza to each zone ─────────────────────────────────
const PATH_CURVES = [
  [new THREE.Vector3(0, 0, 1.2), new THREE.Vector3(0.08, 0, 1.45), new THREE.Vector3(0, 0, 1.68)],
  [new THREE.Vector3(-1.0, 0, 0.25), new THREE.Vector3(-1.3, 0, 0.55), new THREE.Vector3(-1.72, 0, 0.45)],
  [new THREE.Vector3(0.15, 0, -1.0), new THREE.Vector3(0.28, 0, -1.2), new THREE.Vector3(0.2, 0, -1.45)],
  [new THREE.Vector3(1.0, 0, 0.25), new THREE.Vector3(1.3, 0, 0.6), new THREE.Vector3(1.75, 0, 0.5)],
].map(([a, b, c]) => new THREE.QuadraticBezierCurve3(a, b, c));

function Paths() {
  const items = useMemo(() => {
    const out: Item[] = [];
    const rand = rng(11);
    for (const curve of PATH_CURVES) {
      const n = Math.max(3, Math.round(curve.getLength() / 0.17));
      for (let i = 0; i <= n; i++) {
        const p = curve.getPoint(i / n);
        const t = curve.getTangent(i / n);
        out.push({
          p: [p.x, 0.035, p.z],
          r: [0, Math.atan2(t.x, t.z) + (rand() - 0.5) * 0.08, 0],
          s: [0.42, 0.05, 0.12],
          c: rand() < 0.3 ? "#b98a5e" : C.plank,
        });
      }
    }
    return out;
  }, []);
  return <Instances geometry={G.box} material={M.white} items={items} />;
}

// ── Planting ───────────────────────────────────────────────────────────────────────────
function nearZoneOrPath(x: number, z: number) {
  for (const zn of ZONE_LIST) if (Math.hypot(x - zn.x, z - zn.z) < zn.r + 0.15) return true;
  if (Math.hypot(x, z - 0.1) < 1.2) return true;
  for (const c of PATH_CURVES) for (let i = 0; i <= 6; i++) {
    const p = c.getPoint(i / 6);
    if (Math.hypot(x - p.x, z - p.z) < 0.35) return true;
  }
  return false;
}

function Planting({ lite }: { lite: boolean }) {
  const { blades, bushes, rocks, trees } = useMemo(() => {
    const rand = rng(23);
    const blades: Item[] = [];
    const bushes: Item[] = [];
    const rocks: Item[] = [];
    const trees: { p: [number, number, number]; s: number }[] = [];
    const tufts = lite ? 40 : 72;
    let guard = 0;
    while (blades.length < tufts * 5 && guard++ < 5000) {
      const x = (rand() - 0.5) * 12;
      const z = (rand() - 0.5) * 11;
      if (!onIsland(x, z, 0.25) || nearZoneOrPath(x, z)) continue;
      const tone = rand();
      const color = tone < 0.45 ? C.sage : tone < 0.75 ? C.sageDark : tone < 0.9 ? C.sageLight : C.dry;
      for (let b = 0; b < 5; b++) {
        const h = 0.55 + rand() * 0.9;
        blades.push({
          p: [x + (rand() - 0.5) * 0.14, 0, z + (rand() - 0.5) * 0.14],
          r: [(rand() - 0.5) * 0.7, rand() * TAU, (rand() - 0.5) * 0.7],
          s: [1, h, 1],
          c: color,
        });
      }
    }
    guard = 0;
    while (bushes.length < 12 && guard++ < 2000) {
      const x = (rand() - 0.5) * 11;
      const z = (rand() - 0.5) * 10;
      if (!onIsland(x, z, 0.5) || nearZoneOrPath(x, z)) continue;
      const s = 0.18 + rand() * 0.2;
      bushes.push({ p: [x, s * 0.55, z], s: [s * 1.2, s * 0.85, s * 1.1], r: [0, rand() * TAU, 0], c: rand() < 0.5 ? C.sage : C.sageDark });
    }
    guard = 0;
    while (rocks.length < 9 && guard++ < 2000) {
      const x = (rand() - 0.5) * 12;
      const z = (rand() - 0.5) * 11;
      if (!onIsland(x, z, 0.2) || nearZoneOrPath(x, z)) continue;
      const s = 0.07 + rand() * 0.12;
      rocks.push({ p: [x, s * 0.4, z], s: [s * 1.3, s, s * 1.1], r: [rand(), rand() * TAU, rand()] });
    }
    // A few rounded trees on the far rim, framing the tower
    for (const [x, z, s] of [
      [-1.9, -2.9, 1],
      [2.05, -2.55, 0.85],
      [-4.3, -1.3, 0.8],
      [4.6, -1.2, 0.95],
    ] as const)
      trees.push({ p: [x, 0, z], s });
    return { blades, bushes, rocks, trees };
  }, [lite]);

  return (
    <group>
      <Instances geometry={G.blade} material={M.white} items={blades} />
      <Instances geometry={G.ico} material={M.bush} items={bushes} />
      <Instances geometry={G.dodeca} material={M.rock} items={rocks} />
      {trees.map((t, i) => (
        <group key={i} position={t.p} scale={t.s}>
          <mesh geometry={G.cylLo} material={M.woodDark} position={[0, 0.35, 0]} scale={[0.07, 0.7, 0.07]} />
          <mesh geometry={G.ico} material={M.bush} position={[0, 0.95, 0]} scale={[0.42, 0.5, 0.42]} />
          <mesh geometry={G.ico} material={M.bush} position={[0.18, 0.75, 0.1]} scale={[0.28, 0.3, 0.28]} />
        </group>
      ))}
    </group>
  );
}

function Lanterns() {
  const spots: [number, number][] = [
    [0.45, 1.55],
    [-1.45, 0.95],
    [1.5, 1.0],
    [-0.35, -1.35],
  ];
  return (
    <group>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh geometry={G.cylLo} material={M.woodDark} position={[0, 0.3, 0]} scale={[0.025, 0.6, 0.025]} />
          <mesh geometry={G.box} material={M.woodDark} position={[0, 0.62, 0]} scale={[0.13, 0.02, 0.13]} />
          <mesh geometry={G.box} material={M.lantern} position={[0, 0.7, 0]} scale={[0.09, 0.13, 0.09]} userData={{ noShadow: true }} />
          <mesh geometry={G.box} material={M.woodDark} position={[0, 0.78, 0]} scale={[0.13, 0.02, 0.13]} />
        </group>
      ))}
    </group>
  );
}

// ── Focus ring under the active zone ───────────────────────────────────────────────────
function FocusRing({ index, r }: { index: number; r: number }) {
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
    []
  );
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const f = tourState.focus[`f${index}`] ?? 0;
    const mesh = ref.current!;
    (mesh.material as THREE.MeshBasicMaterial).opacity = f * (0.55 + 0.25 * Math.sin(clock.elapsedTime * 2.4));
    mesh.visible = f > 0.01;
    mesh.scale.setScalar(1 + 0.03 * Math.sin(clock.elapsedTime * 2.4));
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position-y={0.16} material={mat} userData={{ noShadow: true }}>
      <ringGeometry args={[r + 0.04, r + 0.12, 72]} />
    </mesh>
  );
}

function Platform({ r, material, h = 0.14 }: { r: number; material: THREE.Material; h?: number }) {
  return <mesh geometry={G.cyl} material={material} position-y={h / 2} scale={[r, h, r]} />;
}

function Bob({ children, speed = 1, amp = 0.06, phase = 0, spin = 0, ...props }: { children: React.ReactNode; speed?: number; amp?: number; phase?: number; spin?: number } & React.ComponentProps<"group">) {
  const ref = useRef<THREE.Group>(null);
  const baseY = (props.position as [number, number, number] | undefined)?.[1] ?? 0;
  useFrame(({ clock }, dt) => {
    const g = ref.current!;
    g.position.y = baseY + Math.sin(clock.elapsedTime * speed + phase) * amp;
    if (spin) g.rotation.y += dt * spin;
  });
  return (
    <group ref={ref} {...props}>
      {children}
    </group>
  );
}

// ── Library ────────────────────────────────────────────────────────────────────────────
function Bookshelf() {
  const books = useMemo(() => {
    const rand = rng(31);
    const out: Item[] = [];
    const shelfY = [0.24, 0.72, 1.2];
    for (const y of shelfY) {
      let x = -0.46;
      while (x < 0.44) {
        const w = 0.05 + rand() * 0.045;
        const h = 0.28 + rand() * 0.13;
        const lean = rand() < 0.12 ? 0.25 : 0;
        out.push({
          p: [x + w / 2, y + h / 2, 0.02],
          s: [w, h, 0.3],
          r: [0, 0, lean],
          c: BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)],
        });
        x += w + 0.008 + (lean ? 0.05 : 0);
      }
    }
    return out;
  }, []);
  return (
    <group>
      {/* frame */}
      <mesh geometry={G.box} material={M.wood} position={[-0.53, 0.82, 0]} scale={[0.07, 1.64, 0.42]} />
      <mesh geometry={G.box} material={M.wood} position={[0.53, 0.82, 0]} scale={[0.07, 1.64, 0.42]} />
      <mesh geometry={G.box} material={M.wood} position={[0, 1.66, 0]} scale={[1.16, 0.07, 0.46]} />
      <mesh geometry={G.box} material={M.wood} position={[0, 0.03, 0]} scale={[1.16, 0.06, 0.44]} />
      <mesh geometry={G.box} material={M.deck} position={[0, 0.82, -0.19]} scale={[1.0, 1.6, 0.03]} />
      {[0.68, 1.16].map((y) => (
        <mesh key={y} geometry={G.box} material={M.wood} position={[0, y + 0.02, 0]} scale={[1.0, 0.04, 0.4]} />
      ))}
      <mesh geometry={G.box} material={M.wood} position={[0, 0.22, 0]} scale={[1.0, 0.04, 0.4]} />
      <Instances geometry={G.box} material={M.white} items={books} />
    </group>
  );
}

function Library() {
  const z = ZONES.learn;
  const t = textures();
  const pageMat = useMemo(() => new THREE.MeshStandardMaterial({ map: t.page, roughness: 0.9, side: THREE.DoubleSide }), [t]);
  const nbMat = useMemo(() => new THREE.MeshStandardMaterial({ map: t.notebook, roughness: 0.9 }), [t]);
  const papers = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = papers.current;
    if (!g) return;
    const tt = clock.elapsedTime;
    g.children.forEach((p, i) => {
      const a = tt * 0.35 + i * 1.3;
      p.position.set(Math.cos(a) * (0.45 + i * 0.07), 1.95 + i * 0.16 + Math.sin(tt * 0.9 + i) * 0.08, Math.sin(a) * 0.3);
      p.rotation.set(Math.sin(tt * 0.7 + i) * 0.5, a, Math.cos(tt * 0.6 + i) * 0.4);
    });
  });
  return (
    <group position={[z.x, 0, z.z]}>
      <Platform r={z.r} material={M.deck} />
      <FocusRing index={0} r={z.r} />
      <group position={[-0.15, 0.14, -0.5]} rotation-y={-0.35}>
        <Bookshelf />
        <object3D position={[0.1, 1.3, 0.25]} ref={(o) => void (tourState.anchors[0] = o)} />
      </group>
      {/* open notebooks + pencil on the deck */}
      <mesh geometry={G.box} material={[M.leather, M.leather, nbMat, M.leather, M.leather, M.leather]} position={[0.35, 0.165, 0.45]} rotation-y={-0.5} scale={[0.62, 0.03, 0.43]} />
      <mesh geometry={G.box} material={M.paper} position={[-0.25, 0.165, 0.7]} rotation-y={0.35} scale={[0.36, 0.03, 0.48]} />
      <mesh geometry={G.cylLo} material={M.leather} position={[-0.05, 0.19, 0.62]} rotation={[0, 0.9, Math.PI / 2]} scale={[0.015, 0.34, 0.015]} />
      {/* stack of closed books + inkwell */}
      {[C.slate, C.accent, C.leather].map((c, i) => (
        <mesh key={c} geometry={G.box} position={[0.75, 0.18 + i * 0.07, -0.15]} rotation-y={i * 0.25} scale={[0.36, 0.065, 0.26]}>
          <meshStandardMaterial color={c} roughness={0.7} />
        </mesh>
      ))}
      <mesh geometry={G.cyl} material={M.ink} position={[0.55, 0.2, 0.05]} scale={[0.06, 0.1, 0.06]} />
      <group ref={papers} position={[-0.15, 0, -0.45]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={G.plane} material={pageMat} scale={[0.26, 0.34, 1]} userData={{ noShadow: true }} />
        ))}
      </group>
    </group>
  );
}

// ── Clock tower ────────────────────────────────────────────────────────────────────────
function ClockFace(props: React.ComponentProps<"group">) {
  const h = useRef<THREE.Group>(null);
  const m = useRef<THREE.Group>(null);
  const s = useRef<THREE.Group>(null);
  useFrame(() => {
    const d = new Date();
    const sec = d.getSeconds() + d.getMilliseconds() / 1000;
    const min = d.getMinutes() + sec / 60;
    const hr = (d.getHours() % 12) + min / 60;
    s.current!.rotation.z = -(sec / 60) * TAU;
    m.current!.rotation.z = -(min / 60) * TAU;
    h.current!.rotation.z = -(hr / 12) * TAU;
  });
  return (
    <group {...props}>
      <mesh material={M.paper}>
        <circleGeometry args={[0.3, 40]} />
      </mesh>
      <mesh material={M.woodDark}>
        <torusGeometry args={[0.3, 0.035, 8, 40]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * TAU;
        return <mesh key={i} geometry={G.box} material={M.ink} position={[Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.005]} rotation-z={-a} scale={[0.018, i % 3 === 0 ? 0.06 : 0.035, 0.01]} />;
      })}
      <group ref={h} position-z={0.01}>
        <mesh geometry={G.box} material={M.ink} position-y={0.07} scale={[0.03, 0.15, 0.012]} />
      </group>
      <group ref={m} position-z={0.02}>
        <mesh geometry={G.box} material={M.ink} position-y={0.1} scale={[0.022, 0.21, 0.012]} />
      </group>
      <group ref={s} position-z={0.03}>
        <mesh geometry={G.box} material={M.leather} position-y={0.09} scale={[0.008, 0.22, 0.01]} />
      </group>
      <mesh geometry={G.cyl} material={M.leather} rotation-x={Math.PI / 2} position-z={0.04} scale={[0.025, 0.02, 0.025]} />
    </group>
  );
}

function Flag() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    ref.current!.rotation.y = Math.sin(clock.elapsedTime * 2.2) * 0.25;
    ref.current!.scale.x = 0.34 * (0.92 + 0.08 * Math.sin(clock.elapsedTime * 3.1));
  });
  return (
    <group position={[0, 3.95, 0]}>
      <mesh geometry={G.cylLo} material={M.woodDark} position-y={0.25} scale={[0.015, 0.5, 0.015]} />
      <group position={[0, 0.4, 0]} rotation-y={0}>
        <mesh ref={ref} geometry={G.plane} position={[0.17, 0, 0]} scale={[0.34, 0.2, 1]}>
          <meshStandardMaterial color={C.accent} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

function ClockTower() {
  const z = ZONES.plan;
  const t = textures();
  const calMats = useMemo(() => [t.cal1, t.cal2, t.cal3].map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.8 })), [t]);
  const kanbanMat = useMemo(() => new THREE.MeshStandardMaterial({ map: t.kanban, roughness: 0.8 }), [t]);
  return (
    <group position={[z.x, 0, z.z]}>
      <Platform r={z.r} material={M.towerPad} />
      <FocusRing index={1} r={z.r} />
      <group position-y={0.14} rotation-y={0.22}>
        {/* plinth + shaft */}
        <mesh geometry={G.box} material={M.trim} position-y={0.1} scale={[1.05, 0.2, 1.05]} />
        <mesh geometry={G.box} material={M.stone} position-y={1.15} scale={[0.8, 1.9, 0.8]} />
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => <mesh key={`${sx}${sz}`} geometry={G.box} material={M.trim} position={[sx * 0.4, 1.15, sz * 0.4]} scale={[0.1, 1.9, 0.1]} />)
        )}
        {/* door + windows */}
        <mesh geometry={G.box} material={M.woodDark} position={[0, 0.48, 0.405]} scale={[0.28, 0.5, 0.02]} />
        <mesh geometry={G.cyl} material={M.woodDark} position={[0, 0.73, 0.405]} rotation-x={Math.PI / 2} scale={[0.14, 0.02, 0.14]} />
        {[1.25, 1.7].map((y) => (
          <mesh key={y} geometry={G.box} material={M.ink} position={[0, y, 0.405]} scale={[0.14, 0.22, 0.02]} />
        ))}
        {/* clock stage */}
        <mesh geometry={G.box} material={M.trim} position-y={2.14} scale={[1.02, 0.1, 1.02]} />
        <mesh geometry={G.box} material={M.stone} position-y={2.58} scale={[0.95, 0.8, 0.95]} />
        <mesh geometry={G.box} material={M.trim} position-y={3.02} scale={[1.06, 0.1, 1.06]} />
        <ClockFace position={[0, 2.58, 0.48]} />
        <ClockFace position={[0.48, 2.58, 0]} rotation-y={Math.PI / 2} />
        <object3D position={[0, 2.58, 0.52]} ref={(o) => void (tourState.anchors[1] = o)} />
        {/* roof */}
        <mesh position-y={3.5} rotation-y={Math.PI / 4} material={M.roof}>
          <coneGeometry args={[0.86, 0.9, 4]} />
        </mesh>
        <Flag />
      </group>
      {/* floating calendar tiles + a kanban board */}
      <Bob position={[-1.05, 2.2, 0.35]} amp={0.08} speed={1.1} rotation-y={0.4}>
        <mesh geometry={G.box} material={[M.paper, M.paper, M.paper, M.paper, calMats[0], M.paper]} scale={[0.36, 0.4, 0.03]} />
      </Bob>
      <Bob position={[-0.85, 1.35, 0.75]} amp={0.07} speed={0.9} phase={1.5} rotation-y={0.3}>
        <mesh geometry={G.box} material={[M.paper, M.paper, M.paper, M.paper, calMats[1], M.paper]} scale={[0.3, 0.33, 0.03]} />
      </Bob>
      <Bob position={[0.95, 0.85, 0.85]} amp={0.06} speed={1.2} phase={2.4} rotation-y={-0.2}>
        <mesh geometry={G.box} material={[M.paper, M.paper, M.paper, M.paper, calMats[2], M.paper]} scale={[0.3, 0.33, 0.03]} />
      </Bob>
      <Bob position={[1.35, 2.35, 0.1]} amp={0.07} speed={0.8} phase={0.7} rotation-y={-0.35}>
        <mesh geometry={G.box} material={[M.wood, M.wood, M.wood, M.wood, kanbanMat, M.wood]} scale={[0.95, 0.72, 0.04]} />
      </Bob>
    </group>
  );
}

// ── Vault ──────────────────────────────────────────────────────────────────────────────
function Vault() {
  const z = ZONES.spend;
  const t = textures();
  const receiptMat = useMemo(() => new THREE.MeshStandardMaterial({ map: t.receipt, transparent: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }), [t]);
  const stacks = useMemo(() => {
    const out: Item[] = [];
    const bases: [number, number, number][] = [
      [0.55, 0.62, 7],
      [0.82, 0.3, 4],
      [0.25, 0.85, 3],
      [-0.7, 0.55, 5],
    ];
    const rand = rng(41);
    for (const [x, zz, n] of bases)
      for (let i = 0; i < n; i++) out.push({ p: [x + (rand() - 0.5) * 0.02, 0.16 + i * 0.037, zz + (rand() - 0.5) * 0.02], r: [0, rand() * TAU, 0] });
    return out;
  }, []);
  return (
    <group position={[z.x, 0, z.z]}>
      <Platform r={z.r} material={M.steel} />
      <FocusRing index={2} r={z.r} />
      <group position={[0, 0.14, -0.15]} rotation-y={0.75}>
        {/* body */}
        <RoundedBox args={[0.95, 0.95, 0.85]} radius={0.07} smoothness={3} position-y={0.52} material={M.safe} />
        <mesh geometry={G.box} material={M.safeDark} position={[0, 0.52, 0.4]} scale={[0.74, 0.74, 0.06]} />
        <mesh geometry={G.cyl} material={M.gold} position={[-0.12, 0.35, 0.37]} scale={[0.09, 0.14, 0.09]} />
        <mesh geometry={G.cyl} material={M.gold} position={[0.12, 0.35, 0.37]} scale={[0.09, 0.1, 0.09]} />
        {/* door, hinged on the left, swung open */}
        <group position={[-0.39, 0.52, 0.43]} rotation-y={-1.05}>
          <RoundedBox args={[0.78, 0.78, 0.09]} radius={0.03} smoothness={2} position-x={0.39} material={M.safe} />
          <group position={[0.39, 0, 0.06]}>
            <mesh geometry={G.cyl} material={M.gold} rotation-x={Math.PI / 2} scale={[0.14, 0.05, 0.14]} />
            {[0, 1, 2].map((i) => (
              <mesh key={i} geometry={G.cylLo} material={M.gold} rotation-z={(i / 3) * Math.PI} position-z={0.03} scale={[0.018, 0.38, 0.018]} />
            ))}
            <object3D position={[0, 0, 0.06]} ref={(o) => void (tourState.anchors[2] = o)} />
          </group>
          {[-0.28, 0, 0.28].map((y) => (
            <mesh key={y} geometry={G.cylLo} material={M.steel} rotation-z={Math.PI / 2} position={[0.8, y, 0]} scale={[0.03, 0.08, 0.03]} />
          ))}
        </group>
      </group>
      <Instances geometry={G.coin} material={M.gold} items={stacks} />
      {/* floating coins + receipts */}
      {[
        [0.2, 1.55, 0.3, 0],
        [0.65, 1.2, 0.0, 1.2],
        [-0.3, 1.8, -0.2, 2.1],
      ].map(([x, y, zz, ph], i) => (
        <Bob key={i} position={[x, y, zz]} amp={0.1} speed={1.3} phase={ph} spin={1.4}>
          <mesh geometry={G.coin} material={M.gold} rotation-x={Math.PI / 2} scale={1.5} />
        </Bob>
      ))}
      <Bob position={[-0.75, 1.3, 0.35]} amp={0.08} speed={0.9} phase={0.4} rotation={[0.1, 0.9, -0.12]}>
        <mesh geometry={G.plane} material={receiptMat} scale={[0.3, 0.62, 1]} userData={{ noShadow: true }} />
      </Bob>
      <Bob position={[0.95, 1.65, -0.5]} amp={0.07} speed={1.1} phase={2.2} rotation={[-0.1, 0.3, 0.15]}>
        <mesh geometry={G.plane} material={receiptMat} scale={[0.26, 0.54, 1]} userData={{ noShadow: true }} />
      </Bob>
    </group>
  );
}

// ── Campfire ───────────────────────────────────────────────────────────────────────────
const FLAME_GEO = new THREE.LatheGeometry(
  [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.15, 0.08),
    new THREE.Vector2(0.18, 0.2),
    new THREE.Vector2(0.12, 0.42),
    new THREE.Vector2(0.04, 0.62),
    new THREE.Vector2(0, 0.7),
  ],
  12
);
const EMBERS = 36;

function Campfire({ lite }: { lite: boolean }) {
  const z = ZONES.ask;
  const t = textures();
  const flames = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const embers = useRef<THREE.Points>(null);
  const flameMats = useMemo(
    () =>
      ["#e8846f", "#f6a55f", "#ffe0a3"].map(
        (color, i) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: [0.92, 0.95, 1][i], depthWrite: false, toneMapped: false })
      ),
    []
  );
  const glowMat = useMemo(() => new THREE.SpriteMaterial({ map: t.glow, transparent: true, depthWrite: false, toneMapped: false }), [t]);
  const emberData = useMemo(() => {
    const rand = rng(53);
    const pos = new Float32Array(EMBERS * 3);
    const seed = Array.from({ length: EMBERS }, () => ({ a: rand() * TAU, r: rand() * 0.15, s: 0.35 + rand() * 0.5, o: rand() }));
    return { pos, seed };
  }, []);
  const stones = useMemo(() => {
    const rand = rng(61);
    return Array.from({ length: 13 }, (_, i): Item => {
      const a = (i / 13) * TAU;
      const s = 0.1 + rand() * 0.05;
      return { p: [Math.cos(a) * 0.52, 0.16 + s * 0.4, Math.sin(a) * 0.52], s: [s * 1.2, s, s * 1.1], r: [rand(), rand() * TAU, rand()], c: rand() < 0.5 ? "#a39b92" : "#8f8983" };
    });
  }, []);

  useFrame(({ clock }) => {
    const tt = clock.elapsedTime;
    flames.current!.children.forEach((f, i) => {
      const k = 1 + 0.14 * Math.sin(tt * 9 + i * 1.7) + 0.08 * Math.sin(tt * 15.3 + i);
      f.scale.set((1 - i * 0.28) * (1 + 0.06 * Math.sin(tt * 11 + i)), (1 - i * 0.22) * k, (1 - i * 0.28) * (1 + 0.06 * Math.cos(tt * 10 + i)));
      f.rotation.y = tt * (0.6 + i * 0.4);
    });
    if (light.current) light.current.intensity = 3.2 + Math.sin(tt * 10) * 0.5 + Math.sin(tt * 23) * 0.35;
    const { pos, seed } = emberData;
    seed.forEach((e, i) => {
      const life = (tt * e.s * 0.5 + e.o) % 1;
      pos[i * 3] = Math.cos(e.a + life * 3) * (e.r + life * 0.25);
      pos[i * 3 + 1] = 0.3 + life * 1.6;
      pos[i * 3 + 2] = Math.sin(e.a + life * 3) * (e.r + life * 0.25);
    });
    embers.current!.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <group position={[z.x, 0, z.z]}>
      <Platform r={z.r} material={M.plaza} h={0.1} />
      <FocusRing index={3} r={z.r} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.105} userData={{ noShadow: true }}>
        <circleGeometry args={[0.45, 32]} />
        <meshStandardMaterial color="#4a3b32" roughness={1} />
      </mesh>
      <Instances geometry={G.dodeca} material={M.white} items={stones} />
      {/* logs */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} geometry={G.cylLo} material={M.woodDark} position={[0, 0.2, 0]} rotation={[0.9, (i / 4) * TAU, 0]} scale={[0.055, 0.62, 0.055]} />
      ))}
      <group ref={flames} position-y={0.12}>
        {flameMats.map((m, i) => (
          <mesh key={i} geometry={FLAME_GEO} material={m} userData={{ noShadow: true }} />
        ))}
      </group>
      <object3D position={[0, 0.78, 0]} ref={(o) => void (tourState.anchors[3] = o)} />
      <sprite material={glowMat} position-y={0.45} scale={1.5} />
      <points ref={embers} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[emberData.pos, 3]} usage={THREE.DynamicDrawUsage} />
        </bufferGeometry>
        <pointsMaterial color="#f08a4b" size={0.05} sizeAttenuation transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </points>
      <pointLight ref={light} color="#ffab73" position-y={0.7} distance={4.5} decay={1.6} castShadow={false} />
      {/* log benches */}
      {[
        [-0.95, 0.1, 0.35],
        [0.95, 0.1, 0.3],
      ].map(([x, y, zz], i) => (
        <mesh key={i} geometry={G.cylLo} material={M.wood} position={[x, y + 0.1, zz]} rotation={[Math.PI / 2, 0, i ? 0.4 : -0.4]} scale={[0.09, 0.62, 0.09]} />
      ))}
      {!lite && <mesh geometry={G.ico} material={M.bush} position={[-0.7, 0.2, -0.55]} scale={[0.22, 0.18, 0.22]} />}
    </group>
  );
}

// ── Crystal (router agent) + routing threads ────────────────────────────────────────────
const CRYSTAL_GEO = new THREE.OctahedronGeometry(1, 0);
const CRYSTAL_EDGES = new THREE.EdgesGeometry(CRYSTAL_GEO);

function Crystal({ lite, routing }: { lite: boolean; routing?: RefObject<number> }) {
  const ref = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, dt) => {
    const tt = clock.elapsedTime;
    ref.current!.position.y = CRYSTAL_Y + Math.sin(tt * 1.1) * 0.08;
    ref.current!.rotation.y += dt * 0.35;
    const pulse = 1 + (routing?.current ?? tourState.routing) * 0.25 * (0.5 + 0.5 * Math.sin(tt * 4));
    core.current!.scale.set(0.16 * pulse, 0.22 * pulse, 0.16 * pulse);
    halo.current!.rotation.z += dt * 0.4;
  });
  return (
    <group ref={ref} position-y={CRYSTAL_Y}>
      <mesh geometry={CRYSTAL_GEO} scale={[0.52, 0.7, 0.52]} userData={{ noShadow: true }}>
        {lite ? (
          <meshStandardMaterial color="#dcebf5" roughness={0.12} metalness={0.1} transparent opacity={0.78} flatShading />
        ) : (
          <meshPhysicalMaterial color="#e3f1fa" roughness={0.1} transmission={0.9} thickness={1.2} ior={1.5} clearcoat={1} attenuationColor="#a7cbe3" attenuationDistance={1.6} flatShading />
        )}
      </mesh>
      <lineSegments geometry={CRYSTAL_EDGES} scale={[0.52, 0.7, 0.52]} userData={{ noShadow: true }}>
        <lineBasicMaterial color={C.slate} transparent opacity={0.55} toneMapped={false} />
      </lineSegments>
      <mesh ref={core} geometry={CRYSTAL_GEO} userData={{ noShadow: true }}>
        <meshBasicMaterial color={C.accent} transparent opacity={0.7} toneMapped={false} />
      </mesh>
      <mesh ref={halo} rotation-x={Math.PI / 2.4} userData={{ noShadow: true }}>
        <torusGeometry args={[0.72, 0.008, 6, 96]} />
        <meshBasicMaterial color={C.leather} transparent opacity={0.55} toneMapped={false} />
      </mesh>
    </group>
  );
}

const routeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const routeFragment = /* glsl */ `
  uniform float uTime;
  uniform float uOn;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float along = vUv.x;
    float grow = smoothstep(uOn * 1.1, uOn * 1.1 - 0.08, along);
    float p = fract(along * 1.6 - uTime * 0.55);
    float glow = pow(1.0 - p, 7.0);
    vec3 col = mix(uColor, vec3(1.0, 0.9, 0.78), glow * 0.7);
    float a = (0.35 + 0.65 * glow) * grow * min(uOn * 3.0, 1.0);
    if (a < 0.003) discard;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

function Routes({ routing }: { routing?: RefObject<number> }) {
  const tubes = useMemo(() => {
    const fire = new THREE.Vector3(ZONES.ask.x, 0.95, ZONES.ask.z);
    const up = new THREE.Vector3(0, 1.7, 1.3);
    const crystal = new THREE.Vector3(0, CRYSTAL_Y, 0);
    const ends = [
      [new THREE.Vector3(-1.6, 2.05, 0.3), new THREE.Vector3(ZONES.learn.x + 0.1, 1.5, ZONES.learn.z - 0.3)],
      [new THREE.Vector3(0.15, 2.3, -1.3), new THREE.Vector3(ZONES.plan.x, 2.1, ZONES.plan.z + 0.6)],
      [new THREE.Vector3(1.6, 2.0, 0.3), new THREE.Vector3(ZONES.spend.x - 0.2, 1.3, ZONES.spend.z)],
    ];
    return ends.map(([mid, end]) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([fire, up, crystal, mid, end]), 120, 0.022, 6, false));
  }, []);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: routeVertex,
        fragmentShader: routeFragment,
        uniforms: { uTime: { value: 0 }, uOn: { value: 0 }, uColor: { value: new THREE.Color(C.accent) } },
        transparent: true,
        depthWrite: false,
      }),
    []
  );
  const group = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = group.current!;
    const u = ((g.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    u.uTime.value += dt;
    const on = routing?.current ?? tourState.routing;
    u.uOn.value += (on - u.uOn.value) * Math.min(1, dt * 6);
    g.visible = u.uOn.value > 0.005;
  });
  return (
    <group ref={group}>
      {tubes.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} userData={{ noShadow: true }} />
      ))}
    </group>
  );
}

// ── Sky dressing (outside the bobbing island group) ────────────────────────────────────
const CLOUDS: { p: [number, number, number]; s: number }[] = [
  { p: [-7.2, -1.6, 3.2], s: 1.1 },
  { p: [7.8, -2.4, 2.4], s: 1.3 },
  { p: [-5.6, 2.8, -5.5], s: 0.9 },
  { p: [6.4, 1.8, -4.6], s: 1.0 },
  { p: [-9.5, 0.4, -1.2], s: 0.8 },
  { p: [2.5, -5.2, 5.5], s: 1.2 },
  { p: [-1.5, 4.6, -8.5], s: 1.0 },
  { p: [10, 3.6, 0.8], s: 0.8 },
  { p: [-3.5, -4.6, -4], s: 1.1 },
];

function Cloud({ p, s, i }: { p: [number, number, number]; s: number; i: number }) {
  const puffs = useMemo(() => {
    const rand = rng(100 + i);
    return Array.from({ length: 6 }, () => ({
      p: [(rand() - 0.5) * 2.2, (rand() - 0.3) * 0.5, (rand() - 0.5) * 1.0] as [number, number, number],
      s: 0.45 + rand() * 0.55,
    }));
  }, [i]);
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    ref.current!.position.x = p[0] + Math.sin(clock.elapsedTime * 0.08 + i) * 0.6;
  });
  return (
    <group ref={ref} position={p} scale={s}>
      {puffs.map((q, k) => (
        <mesh key={k} geometry={G.sphere} material={M.cloud} position={q.p} scale={[q.s * 1.3, q.s, q.s]} />
      ))}
    </group>
  );
}

function Islet({ position, scale, phase }: { position: [number, number, number]; scale: number; phase: number }) {
  return (
    <Bob position={position} amp={0.2} speed={0.5} phase={phase}>
      <group scale={scale}>
        <mesh position-y={-0.9} rotation-x={Math.PI}>
          <coneGeometry args={[1, 1.8, 7]} />
          <meshStandardMaterial color="#35505f" flatShading roughness={0.95} />
        </mesh>
        <mesh geometry={G.cyl} material={M.band} position-y={-0.08} scale={[1.02, 0.16, 1.02]} />
        <mesh geometry={G.cyl} material={M.sandTop} position-y={0.02} scale={[0.98, 0.04, 0.98]} />
        <mesh geometry={G.ico} material={M.bush} position={[0.25, 0.25, 0.1]} scale={0.3} />
      </group>
    </Bob>
  );
}

// ── Assembly ───────────────────────────────────────────────────────────────────────────
export function IslandModel({ lite, shadows, still, spin = false, routing }: { lite: boolean; shadows: boolean; still: boolean; spin?: boolean; routing?: RefObject<number> }) {
  const turn = useRef(0);
  const island = useRef<THREE.Group>(null);
  const reveal = useRef(still ? 1 : 0);

  useLayoutEffect(() => {
    island.current!.traverse((o) => {
      if ((o as THREE.Mesh).isMesh || (o as THREE.InstancedMesh).isInstancedMesh) {
        const skip = o.userData.noShadow;
        o.castShadow = shadows && !skip;
        o.receiveShadow = shadows && !skip;
      }
    });
  }, [shadows]);

  useFrame(({ clock }, dt) => {
    const g = island.current!;
    reveal.current = Math.min(1, reveal.current + dt / 2.2);
    const e = 1 - Math.pow(1 - reveal.current, 3);
    const bob = still ? 0 : Math.sin(clock.elapsedTime * 0.5) * 0.08;
    g.position.y = (1 - e) * -1.6 + bob;
    // Turn slowly in-app; snap back to the tour's orientation (leader-line anchors assume it).
    if (spin) turn.current += dt * 0.12;
    else turn.current = 0;
    g.rotation.y = (1 - e) * -0.45 + turn.current;
    g.scale.setScalar(0.9 + 0.1 * e);
  });

  return (
    <>
      <group ref={island}>
        <Terrain />
        <Paths />
        <Planting lite={lite} />
        <Lanterns />
        <Library />
        <ClockTower />
        <Vault />
        <Campfire lite={lite} />
        <Crystal lite={lite} routing={routing} />
        <Routes routing={routing} />
      </group>
      {CLOUDS.slice(0, lite ? 6 : CLOUDS.length).map((c, i) => (
        <Cloud key={i} i={i} {...c} />
      ))}
      <Islet position={[-8.4, -1.2, -3.4]} scale={0.6} phase={0} />
      <Islet position={[7.4, 0.6, -5.2]} scale={0.42} phase={1.7} />
      {!lite && <Islet position={[5.8, -3.1, 4.6]} scale={0.34} phase={3.1} />}
    </>
  );
}
