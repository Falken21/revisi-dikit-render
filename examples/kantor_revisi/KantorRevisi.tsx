// Dunia Revisi · EMPTY world, no characters (Falken 17 Dec: "dunia Revisi
// tanpa karakter dulu... lantai keramik"). Grammar copied from the final
// frames of prod-revisi-dikit-versi-kita: vast open-plan office, full-height
// window wall across the back, huge warm floor foreground, straight desk
// rows with monitors facing the seated side, black office chairs, green
// pendant-lamp rows, indoor trees in terracotta pots, ceiling beams, warm
// late-afternoon sun throwing LONG shadows toward the camera.
// Floor: glossy CERAMIC TILE (not wood) — large warm tiles, grout lines,
// clearcoat sheen + env reflection + pendant/window light pools.
//   npx remotion still examples/kantor_revisi/index.ts KantorRevisi out/krev-150.png --frame=150 --scale=0.5 --gl=swangle
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { roundedBox, texBase, texturesReady, pbrSet, type PBRSet } from "../../kit/materials";
import { mountLights, skyUrls } from "../pirate_ship/lights";
import { WIDTH, HEIGHT, worldCam, SUN_DIR, DESK_ROWS, DESK_COLS } from "./layout";

const std = (color: string, rough = 0.82, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const pbr = (set: PBRSet, rx: number, ry: number, tint = "#ffffff", roughMul = 1, env = 0.55, clear = 0) => {
  const clone = (t: THREE.Texture) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); c.anisotropy = 16; return c; };
  return new THREE.MeshPhysicalMaterial({ map: clone(set.col), normalMap: clone(set.nor),
    normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap: clone(set.rough), color: tint,
    roughness: roughMul, metalness: 0, envMapIntensity: env, clearcoat: clear, clearcoatRoughness: 0.3 });
};
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const mesh = (g: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material,
  x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const box = (g: THREE.Group, w: number, h: number, d: number, mat: THREE.Material,
  x: number, y: number, z: number, ry = 0, rz = 0) =>
  mesh(g, roundedBox(w, h, d, Math.min(0.04, Math.min(w, h, d) * 0.3)), mat, x, y, z, 0, ry, rz);
const cyl = (g: THREE.Group, r0: number, r1: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, rz = 0, rx = 0) =>
  mesh(g, new THREE.CylinderGeometry(r0, r1, h, 20), mat, x, y, z, rx, 0, rz);
const ball = (g: THREE.Group, r: number, mat: THREE.Material, x: number, y: number, z: number, sy = 1) => {
  const m = mesh(g, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z); m.scale.y = sy; return m;
};
const plane = (g: THREE.Group, w: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, ry = 0, rx = 0) => {
  const m = mesh(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, 0);
  m.castShadow = false; return m;
};

/** Glossy ceramic tile: 2x2 large warm tiles per repeat, grout, faint veins,
 *  per-tile tone shift. Roughness twin: tile face polished, grout matte. */
const ceramicMaps = () => {
  const S = 1024, T = S / 2, G = 7;
  const tones = ["#e8d3ae", "#ecd8b4", "#e4cda6", "#ead6b0"];
  const col = canvasTex(S, S, (x) => {
    x.fillStyle = "#8a7355"; x.fillRect(0, 0, S, S); // grout
    let n = 0;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++, n++) {
      const ox = i * T + G, oy = j * T + G, w = T - G * 2;
      const grad = x.createLinearGradient(ox, oy, ox + w, oy + w);
      grad.addColorStop(0, tones[n]); grad.addColorStop(0.55, "#f2e2c2"); grad.addColorStop(1, tones[(n + 1) % 4]);
      x.fillStyle = grad; x.fillRect(ox, oy, w, w);
      // faint marble veins
      x.strokeStyle = "rgba(160,128,88,0.20)"; x.lineWidth = 2;
      for (let v = 0; v < 7; v++) {
        x.beginPath(); let px = ox + ((v * 173 + n * 61) % w), py = oy;
        x.moveTo(px, py);
        while (py < oy + w) { py += 46; px += Math.sin(py * 0.02 + v * 2.4) * 26; x.lineTo(px, py); }
        x.stroke();
      }
      // speckle
      x.fillStyle = "rgba(120,92,58,0.16)";
      for (let s = 0; s < 260; s++) x.fillRect(ox + ((s * 389 + n * 97) % w), oy + ((s * 271 + n * 53) % w), 2, 2);
      // bevel light on top-left edge, shade bottom-right
      x.fillStyle = "rgba(255,250,235,0.55)"; x.fillRect(ox, oy, w, 3); x.fillRect(ox, oy, 3, w);
      x.fillStyle = "rgba(90,66,40,0.35)"; x.fillRect(ox, oy + w - 3, w, 3); x.fillRect(ox + w - 3, oy, 3, w);
    }
  });
  const rough = canvasTex(S, S, (x) => {
    x.fillStyle = "#c8c8c8"; x.fillRect(0, 0, S, S);       // grout rough
    x.fillStyle = "#1e1e1e";                                // tile polished
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++)
      x.fillRect(i * T + G, j * T + G, T - G * 2, T - G * 2);
  });
  rough.colorSpace = THREE.NoColorSpace;
  return { col, rough };
};
const screenTex = (accent: string, seed: number) => canvasTex(512, 320, (x) => {
  x.fillStyle = "#f7f9fc"; x.fillRect(0, 0, 512, 320);
  x.fillStyle = accent; x.fillRect(0, 0, 512, 44);
  x.fillStyle = "#ffffff"; x.beginPath(); x.arc(28, 22, 9, 0, 7); x.fill();
  x.fillRect(52, 14, 150, 16);
  for (let r = 0; r < 8; r++) {
    x.fillStyle = r % 3 === seed % 3 ? "#cfe3d8" : "#e6ebf2";
    x.fillRect(24, 66 + r * 30, 464 - ((r * 67 + seed * 31) % 150), 15);
  }
  x.fillStyle = "#f2b134"; x.fillRect(24, 66, 90, 15);
  x.fillStyle = "#3fae6a"; x.fillRect(124, 66, 70, 15);
});
const cityTex = () => canvasTex(2048, 768, (x) => {
  const sky = x.createLinearGradient(0, 0, 0, 768);
  sky.addColorStop(0, "#cfe0ea"); sky.addColorStop(0.45, "#f4ddba"); sky.addColorStop(0.8, "#f7c98d"); sky.addColorStop(1, "#eebd85");
  x.fillStyle = sky; x.fillRect(0, 0, 2048, 768);
  x.fillStyle = "rgba(255,244,214,0.9)"; x.beginPath(); x.arc(430, 210, 74, 0, 7); x.fill();
  x.fillStyle = "rgba(255,238,196,0.35)"; x.beginPath(); x.arc(430, 210, 150, 0, 7); x.fill();
  const layer = (base: number, col: string, seed: number, win: string) => {
    let px = -40;
    for (let i = 0; px < 2100; i++) {
      const w = 90 + ((i * 137 + seed) % 130), h = 190 + ((i * 211 + seed * 3) % 330);
      x.fillStyle = col; x.fillRect(px, base - h, w, h);
      x.fillStyle = win;
      for (let wy = base - h + 22; wy < base - 26; wy += 34)
        for (let wx = px + 14; wx < px + w - 18; wx += 30)
          if ((wx * 7 + wy * 13 + seed) % 5 < 2) x.fillRect(wx, wy, 13, 17);
      px += w + 14 + ((i * 71) % 40);
    }
  };
  layer(768, "rgba(146,152,160,0.55)", 11, "rgba(255,240,205,0.5)");
  layer(768, "rgba(104,106,112,0.8)", 47, "rgba(255,226,170,0.75)");
  layer(790, "rgba(72,74,82,0.95)", 83, "rgba(255,214,150,0.9)");
});
const glowTex = () => canvasTex(256, 256, (x) => {
  const g = x.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, "rgba(255,226,170,0.85)"); g.addColorStop(0.4, "rgba(255,210,140,0.32)"); g.addColorStop(1, "rgba(255,210,140,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
});

type Dyn = { pendants: THREE.Group[]; dust: THREE.Points };
const ACCENTS = ["#f07d1e", "#0e9a8b", "#2f62c9", "#c2337b", "#5d7a3a", "#7a4fd0"];

const monitor = (g: THREE.Group, x: number, y: number, z: number, accent: string, seed: number) => {
  const gloss = new THREE.MeshPhysicalMaterial({ color: "#1b1e26", roughness: 0.24, metalness: 0.25,
    clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 1.2 });
  box(g, 0.38, 0.035, 0.26, gloss, x, y + 0.02, z + 0.05);
  box(g, 0.07, 0.36, 0.045, std("#9aa3b0", 0.28, 0.9), x, y + 0.2, z + 0.1);
  box(g, 0.82, 0.52, 0.04, gloss, x, y + 0.48, z + 0.08);
  const st = screenTex(accent, seed);
  // screen faces the chair side (-z, toward camera) like Revisi rows
  plane(g, 0.74, 0.45, new THREE.MeshStandardMaterial({ map: st, emissive: "#ffffff",
    emissiveMap: st, emissiveIntensity: 0.55, roughness: 0.3 }), x, y + 0.48, z + 0.055, Math.PI);
};
const chair = (g: THREE.Group, x: number, z: number, ry: number) => {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  const fabric = std("#23262e", 0.92), metal = std("#8b939f", 0.3, 0.85);
  box(c, 0.52, 0.09, 0.5, fabric, 0, 0.48, 0);
  const back = box(c, 0.5, 0.72, 0.09, fabric, 0, 0.92, -0.27); back.rotation.x = -0.1;
  box(c, 0.34, 0.16, 0.07, fabric, 0, 1.34, -0.31);
  for (const sx of [-0.3, 0.3]) { box(c, 0.06, 0.05, 0.34, fabric, sx, 0.68, 0.02); cyl(c, 0.02, 0.02, 0.2, metal, sx, 0.57, -0.1); }
  cyl(c, 0.035, 0.035, 0.42, metal, 0, 0.24, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = box(c, 0.34, 0.04, 0.06, metal, Math.cos(a) * 0.17, 0.06, Math.sin(a) * 0.17, -a);
    void leg; ball(c, 0.045, std("#17191f", 0.6), Math.cos(a) * 0.33, 0.045, Math.sin(a) * 0.33, 0.8);
  }
};
const desk = (g: THREE.Group, M: { top: THREE.Material }, x: number, z: number, seed: number) => {
  box(g, 1.7, 0.055, 0.82, M.top, x, 0.765, z);
  box(g, 1.62, 0.04, 0.74, std("#7d5c3a", 0.8), x, 0.72, z);
  for (const dx of [-0.78, 0.78]) for (const dz of [-0.33, 0.33])
    box(g, 0.06, 0.74, 0.06, std("#2c2f36", 0.45, 0.6), x + dx, 0.37, z + dz);
  box(g, 0.44, 0.62, 0.66, std("#e9e3d6", 0.7), x + 0.56, 0.36, z);
  for (let i = 0; i < 3; i++) box(g, 0.37, 0.16, 0.02, std("#f5f0e4", 0.65), x + 0.56, 0.56 - i * 0.2, z - 0.34);
  monitor(g, x - 0.28, 0.79, z + 0.12, ACCENTS[seed % ACCENTS.length], seed);
  if (seed % 3 !== 1) monitor(g, x + 0.48, 0.79, z + 0.14, ACCENTS[(seed + 2) % ACCENTS.length], seed + 5);
  box(g, 0.46, 0.025, 0.17, std("#262a33", 0.55), x - 0.28, 0.805, z - 0.22);       // keyboard
  ball(g, 0.04, std("#262a33", 0.5), x + 0.06, 0.815, z - 0.22, 0.55);              // mouse
  cyl(g, 0.045, 0.04, 0.1, std(ACCENTS[(seed + 1) % ACCENTS.length], 0.5), x - 0.68, 0.845, z - 0.18); // mug
  box(g, 0.3, 0.012, 0.42, std("#fdfcf6", 0.9), x + 0.62, 0.8, z - 0.16, 0.16 * ((seed % 3) - 1)); // papers
  // small desk plant, Revisi signature
  cyl(g, 0.055, 0.042, 0.09, std("#b45a34", 0.85), x - 0.72, 0.84, z + 0.2);
  ball(g, 0.085, std("#2e7d3a", 0.95), x - 0.72, 0.97, z + 0.2, 0.9);
  ball(g, 0.06, std("#3c9448", 0.95), x - 0.66, 1.03, z + 0.16, 0.9);
};
const tree = (g: THREE.Group, x: number, z: number, s = 1) => {
  cyl(g, 0.34 * s, 0.26 * s, 0.52 * s, std("#a44e2c", 0.88), x, 0.26 * s, z);
  cyl(g, 0.36 * s, 0.36 * s, 0.07 * s, std("#8f4225", 0.88), x, 0.52 * s, z);
  cyl(g, 0.045 * s, 0.06 * s, 0.85 * s, std("#5d4630", 0.9), x, 0.9 * s, z);
  const greens = ["#256b31", "#2e7d3a", "#3c9448", "#2a7438"];
  const blobs: [number, number, number, number][] = [[0, 1.62, 0, 0.52], [-0.36, 1.38, 0.1, 0.38],
    [0.36, 1.42, -0.08, 0.4], [0.05, 1.95, 0.12, 0.4], [-0.14, 1.78, -0.28, 0.34], [0.28, 1.72, 0.26, 0.32]];
  blobs.forEach(([dx, dy, dz, r], i) => ball(g, r * s, std(greens[i % 4], 0.96), x + dx * s, dy * s, z + dz * s, 0.92));
};

const buildWorld = (): { group: THREE.Group; dyn: Dyn } => {
  const g = new THREE.Group();
  const deskSet = pbrSet("oak_veneer_01", "2k"), wallSet = pbrSet("beige_wall_001", "2k");
  const M = { top: pbr(deskSet, 1.5, 0.8, "#e3c298", 0.55, 0.9, 0.4) };

  // ---- CERAMIC TILE floor: glossy, grout, reflections (Falken) ----
  const cer = ceramicMaps();
  cer.col.repeat.set(9, 9); cer.rough.repeat.set(9, 9);
  const floor = plane(g, 22, 22, new THREE.MeshPhysicalMaterial({
    map: cer.col, roughnessMap: cer.rough, roughness: 1, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.5,
    normalScale: new THREE.Vector2(0.4, 0.4) }), 0, 0, 0.5, 0, -Math.PI / 2);
  floor.receiveShadow = true;
  // warm light pools on the gloss: window sun + pendant reflections
  const glow = glowTex();
  const pool = (x: number, z: number, w: number, d: number, o: number, rz = 0) => {
    const p = plane(g, w, d, new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: o,
      blending: THREE.AdditiveBlending, depthWrite: false }), x, 0.012, z, 0, -Math.PI / 2);
    p.rotation.z = rz; p.renderOrder = 2;
  };
  for (const wx of [-4.5, -1.5, 1.5, 4.5]) pool(wx + 0.9, 1.8, 3.4, 6.4, 0.2, 0.42); // sun streaks
  for (const px of [-3.3, 0, 3.3]) for (const pz of [-2.6, 0.4, 3.4]) pool(px, pz, 1.7, 1.7, 0.18);

  // ---- full-height window wall (back, z=6.2): mullions + city + sun ----
  const city = plane(g, 19, 5.6, new THREE.MeshBasicMaterial({ map: cityTex() }), 0, 2.8, 6.55, Math.PI);
  city.castShadow = false;
  const frameMat = std("#2e3138", 0.42, 0.55);
  for (let i = -5; i <= 5; i++) box(g, 0.11, 5.6, 0.14, frameMat, i * 1.9, 2.8, 6.2).castShadow = false;
  for (const y of [0.06, 1.9, 3.75, 5.54]) box(g, 19, 0.12, 0.14, frameMat, 0, y, 6.2).castShadow = false;
  // glass sheen streaks
  for (const gx of [-5.2, -0.6, 4.1]) {
    const gs = plane(g, 1.1, 5.2, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true,
      opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false }), gx, 2.8, 6.12, Math.PI);
    gs.rotation.z = 0.34; gs.renderOrder = 3;
  }
  // side walls + pillars (Revisi depth)
  for (const sx of [-8.6, 8.6]) {
    box(g, 0.2, 5.8, 17, pbr(wallSet, 5, 2, "#f2e6cf", 0.94, 0.4), sx, 2.9, -0.5).castShadow = false;
  }
  for (const px of [-6.4, 6.4]) for (const pz of [-3.4, 1.2, 5.4])
    box(g, 0.42, 5.8, 0.42, pbr(wallSet, 0.6, 2.4, "#f6ecd9", 0.92, 0.45), px, 2.9, pz);

  // ---- ceiling + beams (Revisi diagonal beam grammar) ----
  box(g, 19, 0.16, 17, std("#f3ead6", 0.95), 0, 5.72, -0.5).castShadow = false;
  for (const bz of [-4.6, -1.6, 1.4, 4.4])
    box(g, 19, 0.24, 0.3, std("#4a4038", 0.8), 0, 5.5, bz).castShadow = false;
  for (const bx of [-4.6, 0, 4.6])
    box(g, 0.26, 0.2, 17, std("#5a4c3e", 0.82), bx, 5.56, -0.5).castShadow = false;

  // ---- green pendant rows (Revisi signature) ----
  const pendants: THREE.Group[] = [];
  const shadeMat = new THREE.MeshPhysicalMaterial({ color: "#0f4023", roughness: 0.34, metalness: 0.25,
    clearcoat: 0.6, clearcoatRoughness: 0.25, envMapIntensity: 1.1, side: THREE.DoubleSide });
  for (const px of [-3.3, 0, 3.3]) for (const pz of [-2.6, 0.4, 3.4]) {
    const p = new THREE.Group(); p.position.set(px, 5.62, pz); g.add(p); pendants.push(p);
    cyl(p, 0.012, 0.012, 1.15, std("#23262e", 0.6), 0, -0.57, 0);
    const shade = mesh(p, new THREE.CylinderGeometry(0.09, 0.34, 0.36, 26, 1, true), shadeMat, 0, -1.28, 0);
    shade.castShadow = false;
    ball(p, 0.085, new THREE.MeshBasicMaterial({ color: "#ffe9bb", toneMapped: false }), 0, -1.42, 0, 0.85).castShadow = false;
    const halo = plane(p, 1.15, 1.15, new THREE.MeshBasicMaterial({ map: glow, transparent: true, opacity: 0.5,
      blending: THREE.AdditiveBlending, depthWrite: false }), 0, -1.44, 0);
    halo.renderOrder = 4;
    const pt = new THREE.PointLight("#ffd9a0", 7, 7.5, 1.9); pt.position.set(0, -1.5, 0); p.add(pt);
  }

  // ---- desk rows: straight grid, monitors, chairs (empty, nobody seated) ----
  let seed = 0;
  for (const rz of DESK_ROWS) for (const cx of DESK_COLS) {
    if (rz === -1.6 && cx === 0) { seed++; continue; } // centre aisle foreground, floor reads
    desk(g, M, cx, rz, seed);
    chair(g, cx - 0.28, rz - 0.92, Math.PI + ((seed % 5) - 2) * 0.14);
    if (seed % 2 === 0) chair(g, cx + 0.52, rz - 0.98, Math.PI + ((seed % 3) - 1) * 0.3);
    seed++;
  }
  // foreground partial desks at frame edges (Revisi close-camera grammar)
  desk(g, M, -3.6, -4.3, 21); chair(g, -3.9, -5.2, Math.PI + 0.35);
  desk(g, M, 3.7, -4.5, 22); chair(g, 3.4, -5.4, Math.PI - 0.3);

  // ---- indoor trees between rows + by the windows ----
  tree(g, -3.35, 1.95, 1.05); tree(g, 3.35, 2.0, 0.95); tree(g, -5.6, -0.6, 0.9);
  tree(g, 5.6, -0.4, 1.0); tree(g, -1.15, 4.6, 0.85); tree(g, 5.9, 4.7, 0.9);

  // ---- lived-in props: shelf, cabinets, dispenser, boxes, coat stand ----
  const shelf = new THREE.Group(); shelf.position.set(-7.6, 0, 3.6); shelf.rotation.y = Math.PI / 2; g.add(shelf);
  for (let i = 0; i < 4; i++) box(shelf, 1.9, 0.05, 0.36, M.top, 0, 0.35 + i * 0.48, 0);
  for (const sx of [-0.92, 0.92]) box(shelf, 0.05, 1.95, 0.36, std("#6e4f30", 0.8), sx, 0.98, 0);
  for (let i = 0; i < 26; i++) {
    const lvl = i % 4;
    box(shelf, 0.07, 0.34, 0.24, std(ACCENTS[i % ACCENTS.length], 0.85),
      -0.8 + ((i * 53) % 150) / 100, 0.55 + lvl * 0.48, 0);
  }
  box(g, 0.9, 1.5, 0.55, std("#9aa3b0", 0.45, 0.45), 7.7, 0.75, 3.4, -0.2);
  box(g, 0.55, 0.4, 0.45, std("#cbb894", 0.9), 7.6, 1.72, 3.35, 0.25);
  box(g, 0.48, 0.34, 0.4, std("#b7a37e", 0.9), -6.2, 0.17, -3.2, 0.4);
  cyl(g, 0.17, 0.2, 1.05, std("#e8e2d4", 0.6), 6.9, 0.53, -2.8);
  cyl(g, 0.15, 0.15, 0.42, new THREE.MeshPhysicalMaterial({ color: "#bcd9ea", roughness: 0.15,
    transparent: true, opacity: 0.75, clearcoat: 0.8 }), 6.9, 1.27, -2.8);
  cyl(g, 0.03, 0.03, 1.8, std("#5d4630", 0.7), -6.9, 0.9, -2.6);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2;
    cyl(g, 0.016, 0.016, 0.34, std("#5d4630", 0.7), -6.9 + Math.cos(a) * 0.15, 1.68, -2.6 + Math.sin(a) * 0.15, Math.cos(a) * 0.9, -Math.sin(a) * 0.9); }
  // modest in-world Gen plaque on a pillar (set piece, small)
  plane(g, 0.62, 0.62, new THREE.MeshStandardMaterial({ roughness: 0.5, map: canvasTex(256, 256, (x) => {
    x.fillStyle = "#17130f"; x.beginPath(); x.arc(128, 128, 122, 0, 7); x.fill();
    x.strokeStyle = "#c9a35c"; x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.stroke();
    x.fillStyle = "#f4e8cf"; x.font = "900 92px Georgia"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("Gen", 128, 134); }) }), 6.4, 2.5, 0.97, Math.PI);

  // dust motes in the window light
  const dustGeo = new THREE.BufferGeometry();
  const dp = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    dp[i * 3] = -6 + ((i * 167) % 1200) / 100;
    dp[i * 3 + 1] = 0.4 + ((i * 211) % 380) / 100;
    dp[i * 3 + 2] = -3 + ((i * 89) % 850) / 100;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: "#ffedb8", size: 0.02,
    transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.renderOrder = 6; g.add(dust);
  return { group: g, dyn: { pendants, dust } };
};

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.28;
    scene.background = new THREE.Color("#ecdcbc");
    scene.fog = new THREE.Fog("#ecdcbc", 13, 26);
    const L = mountLights(scene, gl);
    const cool = new THREE.DirectionalLight("#bcd4f2", 0.22);
    cool.position.set(-5, 4, -7); scene.add(cool, cool.target);
    scene.add(new THREE.HemisphereLight("#fff1d8", "#7a5c38", 0.2));
    const world = buildWorld(); scene.add(world.group);
    return { L, dyn: world.dyn,
      load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and PBR textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = worldCam(F);
  cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.rotation.z += THREE.MathUtils.degToRad(s.roll);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  W.L.blend("afternoon", "afternoon", 0);
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set("#ffd9a3"); W.L.light.sun.intensity = 9.2;
  W.L.light.sun.shadow.radius = 2.2; // long soft Revisi shadows
  W.L.light.sun.shadow.normalBias = 0.02; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.3;
  scene.environmentIntensity = 0.55; // ceramic gloss picks up the room
  W.L.light.fit(cam, 15, 8); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;
  W.dyn.pendants.forEach((p, i) => { p.rotation.z = 0.01 * Math.sin(F * 0.05 + i * 2.1);
    p.rotation.x = 0.008 * Math.sin(F * 0.041 + i); });
  W.dyn.dust.position.y = 0.05 * Math.sin(F * 0.021);
  W.dyn.dust.position.x = 0.06 * Math.sin(F * 0.013 + 2);
  return null;
};

export const KantorRevisi: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#ecdcbc" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 56, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill style={{ background:
      "linear-gradient(180deg, rgba(255,186,102,0.10) 0%, rgba(0,0,0,0) 36%, rgba(24,58,84,0.13) 100%)",
      pointerEvents: "none" }} />
    <AbsoluteFill style={{ background:
      "radial-gradient(ellipse 88% 78% at 50% 46%, rgba(0,0,0,0) 62%, rgba(34,20,8,0.32) 100%)",
      pointerEvents: "none" }} />
  </AbsoluteFill>
);
