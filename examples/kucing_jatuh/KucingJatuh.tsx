// Kucing Jatuh Berdiri · Bagian 1 contoh (frasa 1-5, 15.2 dtk) untuk vonis Falken.
// Card cat (new, active mimic, centred proportional face) in a Revisi-style
// realistic living room: CC0 photo PBR, warm window sun + cool fill, real
// shadow-map silhouette following the cat model, dense props (wardrobe, sofa,
// rug, window, plant, lamp). No subtitles; pop boards only when named.
// REALISTIS upgrade (17 Dec, Falken: grafik + tekstur kucing lebih realistis):
// procedural tabby fur (1024px hair strokes + bump + sheen + fuzz shell),
// iris/nose/inner-ear detail, photographic window garden, desaturated PBR
// tints, finer weave/grain repeats, sheer curtain, leaf-card plants, sofa
// piping/buttons, book spines, glass sheen, lifted soft shadows. Timing,
// pose, layout, spline/anticipation/spring/secondary dynamics UNCHANGED
// (layout.ts untouched). Honest ceiling: card character stays stylised —
// this is realistic-material card, not a photoreal cat.
//   npx remotion still examples/kucing_jatuh/index.ts KucingJatuh out/kucing-48.png --frame=48 --scale=0.5 --gl=swangle
import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { roundedBox, texBase, texturesReady, pbrSet, type PBRSet } from "../../kit/materials";
import { mountLights, skyUrls, haloTex } from "../pirate_ship/lights";
import { contactShadow } from "../../kit/light";
import { WIDTH, HEIGHT, FACE, SUN_DIR, catPose, catDynamics, cinemaCam, popScale, BOARDS,
  heartState, earInset, eyeArrows, flashOpacity } from "./layout";

const INK = "#321d26";
const std = (color: string, rough = 0.85, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const pbr = (set: PBRSet, rx: number, ry: number, tint = "#ffffff", roughMul = 1, env = 0.55, clear = 0, norK = 0.95) => {
  const clone = (t: THREE.Texture) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); c.anisotropy = 16; return c; };
  return new THREE.MeshPhysicalMaterial({ map: clone(set.col), normalMap: clone(set.nor),
    normalScale: new THREE.Vector2(norK, norK), roughnessMap: clone(set.rough), color: tint,
    roughness: roughMul, metalness: 0, envMapIntensity: env, clearcoat: clear, clearcoatRoughness: 0.32 });
};
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
const mesh = (g: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material,
  x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const box = (g: THREE.Group, w: number, h: number, d: number, mat: THREE.Material,
  x: number, y: number, z: number, ry = 0, rz = 0) =>
  mesh(g, roundedBox(w, h, d, Math.min(0.045, Math.min(w, h, d) * 0.32)), mat, x, y, z, 0, ry, rz);
const cyl = (g: THREE.Group, r0: number, r1: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, rz = 0, rx = 0) =>
  mesh(g, new THREE.CylinderGeometry(r0, r1, h, 20), mat, x, y, z, rx, 0, rz);
const ball = (g: THREE.Group, r: number, mat: THREE.Material, x: number, y: number, z: number,
  sx = 1, sy = 1, sz = 1) => {
  const m = mesh(g, new THREE.SphereGeometry(r, 26, 18), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
const plane = (g: THREE.Group, w: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, ry = 0, rx = 0) => {
  const m = mesh(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, 0);
  m.castShadow = false; return m;
};
const tube = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) => {
  const d = b.clone().sub(a), len = Math.max(0.001, d.length());
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 12), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
/** card-character ink shell: slightly larger back-face clone = clean outline.
 *  Realistis pass: thinner + warm dark-brown + slightly translucent, so it
 *  reads as fur shadow edge instead of a thick cartoon stroke. */
const inkShell = (m: THREE.Mesh, k = 1.05) => {
  const s = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: "#3a2114", side: THREE.BackSide,
    transparent: true, opacity: 0.9, toneMapped: false }));
  s.position.copy(m.position); s.rotation.copy(m.rotation);
  s.scale.copy(m.scale).multiplyScalar(1 + (k - 1) * 0.52); s.castShadow = true; s.receiveShadow = false;
  m.parent?.add(s); return s;
};

// ---------- canvas textures ----------
const boardTex = (line1: string, line2: string, bg: string) => canvasTex(1024, 340, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(14, 14, 996, 312, 46); x.fill();
  x.lineWidth = 16; x.strokeStyle = "#241a16"; x.stroke();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 122px Arial, sans-serif"; x.fillText(line1, 512, line2 ? 112 : 172);
  if (line2) { x.font = "900 104px Arial, sans-serif"; x.fillText(line2, 512, 242); }
});
// ---- procedural tabby fur: 1024px, tens of thousands of individual hair
// strokes (dark guard hairs + pale tips), broken feathered tabby bands
// (never solid painted stripes), matching bump. Deterministic seeded RNG.
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type FurMaps = { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
const furMaps = (kind: "orange" | "cream" | "dark"): FurMaps => {
  const P = kind === "orange"
    ? { base: ["#c96f2a", "#dd8438", "#e99a4c"], hair: ["#b85f22", "#e08a3c", "#f0a558", "#a34e18", "#f7c07c"],
        guard: "#7e3c10", tip: "rgba(255,214,160,.5)", band: "rgba(122,58,16,", seed: 7101 }
    : kind === "cream"
    ? { base: ["#e8d3ae", "#f2e2c2", "#f8ecd4"], hair: ["#dcc49c", "#efdcb8", "#fbf2de", "#cdb086", "#fff8ea"],
        guard: "#b89a6c", tip: "rgba(255,255,248,.55)", band: "rgba(196,152,96,", seed: 9202 }
    : { base: ["#9a551f", "#aa6226", "#b56f30"], hair: ["#8a4a1a", "#a35c22", "#bd7434", "#743a10", "#cf8a48"],
        guard: "#5c2c0a", tip: "rgba(240,190,130,.45)", band: "rgba(84,38,8,", seed: 5303 };
  const draw = (bump: boolean) => canvasTex(1024, 1024, (x) => {
    const R = rng(P.seed + (bump ? 77 : 0));
    const g = x.createLinearGradient(0, 0, 0, 1024);
    if (bump) { g.addColorStop(0, "#7a7a7a"); g.addColorStop(0.5, "#8c8c8c"); g.addColorStop(1, "#6e6e6e"); }
    else { g.addColorStop(0, P.base[0]); g.addColorStop(0.45, P.base[1]); g.addColorStop(1, P.base[2]); }
    x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
    if (!bump) for (let i = 0; i < 260; i++) { // soft mottling under the hairs
      x.fillStyle = `rgba(${R() < 0.5 ? "255,196,130" : "140,72,24"},${0.05 + R() * 0.07})`;
      x.beginPath(); x.ellipse(R() * 1024, R() * 1024, 30 + R() * 110, 16 + R() * 60, R() * 3, 0, 7); x.fill();
    }
    // tabby bands: horizontal (wrap around body, perpendicular to spine),
    // built from clustered short strokes so edges feather and break up
    const bands = kind === "cream" ? 4 : 7;
    for (let b = 0; b < bands; b++) {
      const cy = ((b + 0.5) / bands) * 1024 + (R() - 0.5) * 40, half = kind === "cream" ? 16 : 30 + R() * 22;
      const n = bump ? 1500 : 3000;
      for (let i = 0; i < n; i++) {
        const px = R() * 1024, off = (R() + R() + R() - 1.5) / 1.5; // bell profile
        const py = cy + off * half * 2.1 + Math.sin(px * 0.012 + b * 2.1) * 9;
        const a = Math.max(0, 1 - Math.abs(off)) * (kind === "cream" ? 0.13 : 0.34);
        x.strokeStyle = bump ? `rgba(40,40,40,${a * 0.8})` : `${P.band}${a})`;
        x.lineWidth = 1.6 + R() * 1.6;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 7, py + 9 + R() * 15); x.stroke();
      }
    }
    // the coat itself: layered hair strokes flowing along +v
    const hairs = bump ? 9000 : 19000;
    for (let i = 0; i < hairs; i++) {
      const px = R() * 1024, py = R() * 1024, len = 11 + R() * 22, drift = (R() - 0.5) * 8;
      const r = R();
      x.strokeStyle = bump ? `rgba(${r < 0.5 ? "210,210,210" : "70,70,70"},${0.25 + R() * 0.4})`
        : r < 0.07 ? P.guard : P.hair[(R() * P.hair.length) | 0];
      x.globalAlpha = bump ? 1 : 0.26 + R() * 0.42; x.lineWidth = R() < 0.12 ? 2.1 : 1.25;
      x.beginPath(); x.moveTo(px, py);
      x.quadraticCurveTo(px + drift * 0.4, py + len * 0.55, px + drift, py + len); x.stroke();
      if (!bump && R() < 0.3) { x.globalAlpha = 0.5; x.strokeStyle = P.tip; x.lineWidth = 1.1;
        x.beginPath(); x.moveTo(px + drift * 0.8, py + len * 0.8); x.lineTo(px + drift, py + len + 3); x.stroke(); }
    }
    x.globalAlpha = 1;
  });
  const map = draw(false), bump = draw(true);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; }
  bump.colorSpace = THREE.NoColorSpace;
  return { map, bump };
};
/** fur material: sheen rim (backlit coat edge) + bump relief, never plastic */
const furMat = (maps: FurMaps, sheenCol: string, rx = 2, ry = 2) => {
  const map = maps.map.clone(); map.needsUpdate = true; map.repeat.set(rx, ry);
  const bump = maps.bump.clone(); bump.needsUpdate = true; bump.repeat.set(rx, ry);
  return new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 0.3, roughness: 0.94,
    envMapIntensity: 0.42, sheen: 1, sheenColor: new THREE.Color(sheenCol), sheenRoughness: 0.52 });
};
/** strand alpha for the fuzz shell: sparse vertical hairs, denser at base */
const furAlphaTex = () => {
  const t = canvasTex(512, 512, (x) => {
    const R = rng(4242); x.fillStyle = "#000"; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const px = R() * 512, py = R() * 512, len = 14 + R() * 30;
      const gr = x.createLinearGradient(0, py, 0, py + len);
      gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      x.strokeStyle = gr; x.lineWidth = 1.3;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 6, py + len); x.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; return t;
};
let FUZZ_ALPHA: THREE.CanvasTexture | null = null;
/** fuzz shell: hair-strand alpha clone just above the coat = soft silhouette */
const fuzzShell = (m: THREE.Mesh, maps: FurMaps, k = 1.045) => {
  FUZZ_ALPHA ??= furAlphaTex();
  const alpha = FUZZ_ALPHA.clone(); alpha.needsUpdate = true; alpha.repeat.set(7, 5);
  const map = maps.map.clone(); map.needsUpdate = true; map.repeat.set(2, 2);
  const s = new THREE.Mesh(m.geometry, new THREE.MeshStandardMaterial({ map, alphaMap: alpha,
    transparent: true, depthWrite: false, roughness: 0.96, envMapIntensity: 0.35 }));
  s.position.copy(m.position); s.rotation.copy(m.rotation);
  s.scale.copy(m.scale).multiplyScalar(k); s.castShadow = false; s.receiveShadow = false;
  s.renderOrder = 3; m.parent?.add(s); return s;
};
/** iris: radial striations + limbal ring + darker pupil bed */
const irisTex = () => canvasTex(256, 256, (x) => {
  const R = rng(3131);
  const g = x.createRadialGradient(128, 128, 8, 128, 128, 128);
  g.addColorStop(0, "#0d3a22"); g.addColorStop(0.34, "#1d7a45"); g.addColorStop(0.72, "#35a862");
  g.addColorStop(0.92, "#7cc46a"); g.addColorStop(1, "#123d24");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { const a = R() * Math.PI * 2, r0 = 14 + R() * 30, r1 = r0 + 34 + R() * 74;
    x.strokeStyle = R() < 0.5 ? "rgba(220,255,190,.28)" : "rgba(6,40,22,.34)"; x.lineWidth = 1 + R() * 1.4;
    x.beginPath(); x.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    x.lineTo(128 + Math.cos(a + (R() - 0.5) * 0.08) * r1, 128 + Math.sin(a + (R() - 0.5) * 0.08) * r1); x.stroke(); }
  x.strokeStyle = "rgba(8,34,20,.9)"; x.lineWidth = 13;
  x.beginPath(); x.arc(128, 128, 119, 0, 7); x.stroke();
});
/** nose leather: pink-brown gradient, fine grain, moist highlight bed */
const noseTex = () => canvasTex(256, 256, (x) => {
  const R = rng(6060);
  const g = x.createRadialGradient(108, 92, 12, 128, 140, 170);
  g.addColorStop(0, "#e88a96"); g.addColorStop(0.55, "#cf5f72"); g.addColorStop(1, "#9c3d50");
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i++) { x.fillStyle = R() < 0.5 ? "rgba(255,190,196,.24)" : "rgba(110,36,52,.22)";
    x.fillRect(R() * 256, R() * 256, 2.4, 2.4); }
});
/** inner ear: pink gradient + fine pale hairs + soft veins */
const innerEarTex = () => canvasTex(256, 384, (x) => {
  const R = rng(8080);
  const g = x.createLinearGradient(0, 384, 0, 0);
  g.addColorStop(0, "#b85a6e"); g.addColorStop(0.5, "#d98a96"); g.addColorStop(1, "#eeb4b4");
  x.fillStyle = g; x.fillRect(0, 0, 256, 384);
  x.strokeStyle = "rgba(160,80,96,.2)"; x.lineWidth = 2.4;
  for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(128, 384);
    x.quadraticCurveTo(60 + i * 22, 220, 26 + i * 34, 30 + (i % 3) * 36); x.stroke(); }
  for (let i = 0; i < 2600; i++) { const px = R() * 256, py = R() * 384;
    x.strokeStyle = R() < 0.6 ? "rgba(255,238,230,.4)" : "rgba(190,110,120,.35)"; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 6, py - 8 - R() * 16); x.stroke(); }
});
/** leaf card: pointed-oval alpha leaf, veins, mottled green (plants) */
const leafTex = () => canvasTex(256, 384, (x) => {
  const R = rng(1212); x.clearRect(0, 0, 256, 384);
  const g = x.createLinearGradient(0, 384, 0, 0);
  g.addColorStop(0, "#315c34"); g.addColorStop(0.55, "#447446"); g.addColorStop(1, "#5d9252");
  x.fillStyle = g; x.beginPath();
  x.moveTo(128, 380); x.bezierCurveTo(14, 300, 8, 130, 128, 6);
  x.bezierCurveTo(248, 130, 242, 300, 128, 380); x.fill();
  x.save(); x.clip();
  for (let i = 0; i < 900; i++) { x.fillStyle = R() < 0.5 ? "rgba(140,200,110,.16)" : "rgba(18,48,24,.2)";
    x.beginPath(); x.ellipse(R() * 256, R() * 384, 4 + R() * 20, 3 + R() * 12, R() * 3, 0, 7); x.fill(); }
  x.strokeStyle = "rgba(205,235,175,.75)"; x.lineWidth = 5;
  x.beginPath(); x.moveTo(128, 380); x.lineTo(128, 10); x.stroke();
  x.lineWidth = 2.4; x.strokeStyle = "rgba(190,225,160,.5)";
  for (let i = 0; i < 11; i++) { const y = 350 - i * 32;
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(128, y);
      x.quadraticCurveTo(128 + s * 56, y - 18, 128 + s * (104 - i * 6), y - 46); x.stroke(); } }
  const sheen = x.createLinearGradient(0, 0, 256, 0);
  sheen.addColorStop(0, "rgba(255,255,240,0)"); sheen.addColorStop(0.42, "rgba(255,255,240,.2)");
  sheen.addColorStop(0.62, "rgba(255,255,240,0)"); x.fillStyle = sheen; x.fillRect(0, 0, 256, 384);
  x.restore();
});
/** garden outside the window, photographic treatment: hazy layered hills,
 *  canopy built from thousands of leaf dabs (no flat cartoon blobs), soft
 *  defocused clouds, warm sun bloom, fence + path, foreground bokeh */
const windowViewTex = () => canvasTex(1024, 1280, (x) => {
  const R = rng(20260);
  const sky = x.createLinearGradient(0, 0, 0, 1280);
  sky.addColorStop(0, "#7fa8c8"); sky.addColorStop(0.42, "#c3d8dd"); sky.addColorStop(0.68, "#eee0bc"); sky.addColorStop(1, "#e8d3a4");
  x.fillStyle = sky; x.fillRect(0, 0, 1024, 1280);
  const sun = x.createRadialGradient(748, 238, 8, 748, 238, 430);
  sun.addColorStop(0, "rgba(255,246,214,.92)"); sun.addColorStop(0.14, "rgba(255,236,186,.6)");
  sun.addColorStop(0.5, "rgba(255,226,170,.18)"); sun.addColorStop(1, "rgba(255,226,170,0)");
  x.fillStyle = sun; x.fillRect(0, 0, 1024, 1280);
  // soft clouds: many overlapping blurred puffs, warm-lit undersides
  x.shadowBlur = 46;
  for (const [cx, cy, s] of [[230, 196, 1], [620, 140, 0.72], [838, 392, 0.85], [120, 420, 0.6]] as const)
    for (let i = 0; i < 26; i++) {
      const px = cx + (R() - 0.5) * 300 * s, py = cy + (R() - 0.5) * 64 * s, r = (26 + R() * 54) * s;
      x.shadowColor = "rgba(255,252,246,.9)"; x.fillStyle = `rgba(255,${244 + (R() * 10) | 0},${228 + (R() * 18) | 0},.5)`;
      x.beginPath(); x.ellipse(px, py, r * 1.7, r * 0.52, 0, 0, 7); x.fill();
    }
  x.shadowBlur = 0;
  // distant hazy ridge lines (aerial perspective: paler + bluer with distance)
  const ridge = (baseY: number, amp: number, col: string, seed: number) => {
    const r2 = rng(seed); x.fillStyle = col; x.beginPath(); x.moveTo(0, 1280);
    for (let px = 0; px <= 1024; px += 32)
      x.lineTo(px, baseY + Math.sin(px * 0.006 + seed) * amp + (r2() - 0.5) * amp * 0.5);
    x.lineTo(1024, 1280); x.closePath(); x.fill();
  };
  ridge(742, 42, "rgba(122,152,142,.8)", 11);
  ridge(812, 52, "rgba(90,124,96,.92)", 23);
  ridge(896, 46, "#5c7a4e", 37);
  // garden ground with mowing stripes + warm path
  const lawn = x.createLinearGradient(0, 930, 0, 1280);
  lawn.addColorStop(0, "#6d8a4e"); lawn.addColorStop(1, "#4a6534");
  x.fillStyle = lawn; x.fillRect(0, 930, 1024, 350);
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "rgba(255,246,200,.07)" : "rgba(30,60,26,.09)";
    x.beginPath(); x.moveTo(i * 128, 1280); x.lineTo(430 + i * 22, 930); x.lineTo(452 + i * 22, 930); x.lineTo(i * 128 + 128, 1280); x.fill(); }
  x.fillStyle = "rgba(198,178,140,.7)";
  x.beginPath(); x.moveTo(478, 1280); x.lineTo(524, 946); x.lineTo(556, 946); x.lineTo(618, 1280); x.fill();
  // tree canopy: thousands of leaf dabs per crown, sun side warmer
  const tree = (tx: number, ty: number, s: number, seed: number) => {
    const r2 = rng(seed);
    x.strokeStyle = "#4c3a28"; x.lineWidth = 13 * s; x.lineCap = "round";
    x.beginPath(); x.moveTo(tx, ty + 190 * s); x.quadraticCurveTo(tx + 8 * s, ty + 90 * s, tx - 4 * s, ty + 18 * s); x.stroke();
    x.lineWidth = 6 * s;
    for (const dx of [-62, -26, 30, 66]) { x.beginPath(); x.moveTo(tx, ty + 70 * s);
      x.quadraticCurveTo(tx + dx * 0.6 * s, ty + 26 * s, tx + dx * s, ty - 22 * s); x.stroke(); }
    for (let i = 0; i < 2600; i++) {
      const a = r2() * Math.PI * 2, rr = Math.pow(r2(), 0.62);
      const px = tx + Math.cos(a) * rr * 128 * s, py = ty - 34 * s + Math.sin(a) * rr * 104 * s;
      const sunSide = (px - tx) / (128 * s) * 0.5 + 0.5, top = 1 - (py - (ty - 138 * s)) / (208 * s);
      const warm = sunSide * 0.6 + top * 0.4, v = r2();
      x.fillStyle = v < 0.1 ? `rgba(172,196,104,${0.45 + warm * 0.35})`
        : `rgba(${(32 + warm * 44 + v * 18) | 0},${(66 + warm * 44 + v * 22) | 0},${(30 + v * 15) | 0},${0.62 + r2() * 0.38})`;
      x.beginPath(); x.ellipse(px, py, (3 + r2() * 7) * s, (2 + r2() * 4.6) * s, r2() * 3, 0, 7); x.fill();
    }
  };
  tree(168, 952, 1.18, 101); tree(872, 968, 1.34, 202); tree(668, 922, 0.82, 303); tree(392, 918, 0.66, 404);
  // hedge row + fence hints + flower specks
  for (let i = 0; i < 4200; i++) { const px = R() * 1024, py = 1086 + R() * 66;
    x.fillStyle = `rgba(${(46 + R() * 52) | 0},${(92 + R() * 56) | 0},${(40 + R() * 26) | 0},.8)`;
    x.beginPath(); x.ellipse(px, py, 3 + R() * 8, 2.4 + R() * 5, R() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 130; i++) { x.fillStyle = ["rgba(255,214,120,.75)", "rgba(255,170,190,.75)", "rgba(255,252,240,.8)"][(R() * 3) | 0];
    x.beginPath(); x.arc(R() * 1024, 1150 + R() * 118, 2 + R() * 3.4, 0, 7); x.fill(); }
  // foreground defocus bokeh leaves at frame edges (depth cue)
  x.shadowBlur = 30;
  for (let i = 0; i < 30; i++) { const edge = R() < 0.5 ? R() * 84 : 940 + R() * 84;
    x.shadowColor = "rgba(70,110,60,.4)"; x.fillStyle = `rgba(${(58 + R() * 34) | 0},${(100 + R() * 38) | 0},52,.2)`;
    x.beginPath(); x.ellipse(edge, R() * 1280, 22 + R() * 44, 13 + R() * 26, R() * 3, 0, 7); x.fill(); }
  x.shadowBlur = 0;
  const haze = x.createLinearGradient(0, 560, 0, 980);
  haze.addColorStop(0, "rgba(246,238,214,0)"); haze.addColorStop(1, "rgba(246,238,214,.2)");
  x.fillStyle = haze; x.fillRect(0, 560, 1024, 420);
});
const rugTex = () => canvasTex(1024, 768, (x) => {
  const R = rng(777);
  x.fillStyle = "#7c4636"; x.fillRect(0, 0, 1024, 768); // muted terracotta, sun-faded
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${R() < 0.5 ? "226,186,140" : "84,44,32"},${0.04 + R() * 0.06})`;
    x.beginPath(); x.ellipse(R() * 1024, R() * 768, 40 + R() * 150, 24 + R() * 80, R() * 3, 0, 7); x.fill(); }
  x.strokeStyle = "rgba(216,188,146,.85)"; x.lineWidth = 10; x.strokeRect(36, 36, 952, 696);
  x.strokeStyle = "rgba(216,188,146,.42)"; x.lineWidth = 4; x.strokeRect(78, 78, 868, 612);
  x.strokeStyle = "rgba(52,64,74,.5)"; x.lineWidth = 14; x.strokeRect(56, 56, 912, 656);
  x.fillStyle = "rgba(240,224,192,.1)";
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++)
    if ((i + j) % 2 === 0) { x.save(); x.translate(150 + i * 92, 130 + j * 86); x.rotate(Math.PI / 4);
      x.fillRect(-21, -21, 42, 42); x.strokeStyle = "rgba(240,224,192,.22)"; x.lineWidth = 3; x.strokeRect(-21, -21, 42, 42); x.restore(); }
  // woven pile: dense short fibre strokes over everything (kills flat fill)
  for (let i = 0; i < 26000; i++) {
    const px = R() * 1024, py = R() * 768;
    x.strokeStyle = R() < 0.5 ? `rgba(238,206,168,${0.05 + R() * 0.12})` : `rgba(58,30,22,${0.06 + R() * 0.13})`;
    x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 4, py + 3 + R() * 5); x.stroke();
  }
});
const posterTex = () => canvasTex(440, 600, (x) => {
  const gr = x.createLinearGradient(0, 0, 0, 600);
  gr.addColorStop(0, "#123a4d"); gr.addColorStop(1, "#0e9a8b");
  x.fillStyle = gr; x.fillRect(0, 0, 440, 600);
  x.strokeStyle = "#d9b36a"; x.lineWidth = 8; x.strokeRect(24, 24, 392, 552);
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = "900 150px Arial"; x.fillText("Gen", 220, 240);
  x.font = "700 42px Arial"; x.fillText("KISAH & SAINS", 220, 345);
  x.font = "400 34px Arial"; x.fillStyle = "#ffe9b0";
  x.fillText("kenapa kucing", 220, 435); x.fillText("selalu berdiri?", 220, 485);
});
const earTex = () => canvasTex(640, 640, (x) => {
  const gr = x.createRadialGradient(320, 300, 40, 320, 320, 330);
  gr.addColorStop(0, "#14586e"); gr.addColorStop(1, "#0a2e44");
  x.fillStyle = gr; x.beginPath(); x.arc(320, 320, 318, 0, 7); x.fill();
  x.strokeStyle = "#ffd23a"; x.lineWidth = 10; x.beginPath(); x.arc(320, 320, 302, 0, 7); x.stroke();
  // glowing semicircular canals (balance organ), three loops + cochlea spiral
  x.lineCap = "round"; x.shadowColor = "#5fe6e0"; x.shadowBlur = 26;
  const loops: [number, number, number, number, string][] = [
    [300, 250, 128, 92, "#5fe6e0"], [356, 300, 92, 138, "#ffd23a"], [258, 330, 150, 76, "#7dffb0"]];
  for (const [cx, cy, rx, ry, col] of loops) {
    x.strokeStyle = col; x.lineWidth = 27; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0.4, 0, 7); x.stroke();
    x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 8; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0.4, 0.4, 2.4); x.stroke();
  }
  x.shadowBlur = 18; x.strokeStyle = "#ff9ecb"; x.lineWidth = 17; x.beginPath();
  for (let a = 0; a < Math.PI * 5.2; a += 0.12) { const r = 8 + a * 7.4;
    const px = 330 + Math.cos(a) * r, py = 452 + Math.sin(a) * r * 0.82; a === 0 ? x.moveTo(px, py) : x.lineTo(px, py); }
  x.stroke(); x.shadowBlur = 0;
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.font = "900 40px Arial";
  x.fillText("TELINGA DALAM", 320, 98);
  x.font = "700 29px Arial"; x.fillStyle = "#bfefff"; x.fillText("sistem keseimbangan", 320, 580);
});
const labelTex = (txt: string, bg: string) => canvasTex(512, 170, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(10, 10, 492, 150, 42); x.fill();
  x.lineWidth = 11; x.strokeStyle = "#241a16"; x.stroke();
  x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 88px Arial"; x.fillText(txt, 256, 90);
});
const shaftTex = () => canvasTex(256, 512, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.55, "rgba(255,255,255,.36)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  const side = x.createLinearGradient(0, 0, 256, 0);
  side.addColorStop(0, "rgba(0,0,0,1)"); side.addColorStop(0.22, "rgba(0,0,0,0)");
  side.addColorStop(0.78, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,1)");
  x.globalCompositeOperation = "destination-out"; x.fillStyle = side; x.fillRect(0, 0, 256, 512);
});

// ---------- the card cat ----------
type CatRefs = { group: THREE.Group; front: THREE.Group; rear: THREE.Group; head: THREE.Group;
  legFL: THREE.Group; legFR: THREE.Group; legRL: THREE.Group; legRR: THREE.Group;
  earL: THREE.Group; earR: THREE.Group; eyeL: THREE.Group; eyeR: THREE.Group;
  pupilL: THREE.Group; pupilR: THREE.Group; browL: THREE.Mesh; browR: THREE.Mesh;
  mouthO: THREE.Mesh; smile: THREE.Mesh; tailSegs: THREE.Group[]; bell: THREE.Mesh;
  whiskerL: THREE.Group; whiskerR: THREE.Group };
const buildCat = (): CatRefs => {
  const orangeMaps = furMaps("orange"), creamMaps = furMaps("cream"), darkMaps = furMaps("dark");
  const fur = furMat(orangeMaps, "#ffb066");
  const furHead = furMat(orangeMaps, "#ffb066", 1.6, 1.6);
  const furLeg = furMat(orangeMaps, "#ffb066", 1.1, 0.85);
  const furDark = furMat(darkMaps, "#e89a58", 2.4, 2.4);
  const cream = furMat(creamMaps, "#fff2dc", 1.8, 1.8);
  const pink = new THREE.MeshPhysicalMaterial({ map: noseTex(), roughness: 0.38, clearcoat: 0.65,
    clearcoatRoughness: 0.35, envMapIntensity: 0.7 }); // moist nose leather
  const padMat = new THREE.MeshPhysicalMaterial({ color: "#c96a7c", roughness: 0.5, clearcoat: 0.35, envMapIntensity: 0.55 });
  const group = new THREE.Group(), front = new THREE.Group(), rear = new THREE.Group();
  group.add(front, rear);
  // belly bridge (main group) + chest (front) + hips (rear): front/rear roll
  // at different phases = visible twist; overlaps hide the seam
  const bellyM = ball(group, 0.345, fur, 0, -0.01, 0.02, 0.94, 1.55, 0.9); bellyM.rotation.x = Math.PI / 2; inkShell(bellyM, 1.04); fuzzShell(bellyM, orangeMaps);
  const bellyCream = ball(group, 0.3, cream, 0, -0.16, -0.02, 0.82, 0.72, 1.35); fuzzShell(bellyCream, creamMaps, 1.04); // cream belly
  const chestM = ball(front, 0.365, fur, 0, 0.02, -0.24, 0.96, 1.12, 0.94); chestM.rotation.x = Math.PI / 2; inkShell(chestM, 1.04); fuzzShell(chestM, orangeMaps);
  const hipsM = ball(rear, 0.385, fur, 0, 0.03, 0.3, 1.0, 1.08, 0.96); hipsM.rotation.x = Math.PI / 2; inkShell(hipsM, 1.04); fuzzShell(hipsM, orangeMaps);
  // cream chest bib (longer fur look via bigger fuzz) under the collar
  const bib = ball(front, 0.27, cream, 0, -0.14, -0.42, 0.86, 0.95, 0.72); fuzzShell(bib, creamMaps, 1.07);
  for (const [parent, z] of [[front, -0.34], [group, -0.02], [rear, 0.34]] as const) {
    const band = mesh(parent, new THREE.TorusGeometry(0.342, 0.02, 10, 36), furDark, 0, 0.01, z);
    band.scale.set(0.96, 0.92, 0.55); band.castShadow = false;
  }
  // legs: shoulder/hip pivot, upper + cream paw (sole at y=-0.59 standing)
  const leg = (parent: THREE.Group, x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, -0.14, z); parent.add(g);
    const upper = cyl(g, 0.085, 0.07, 0.4, furLeg, 0, -0.19, 0); inkShell(upper, 1.14); fuzzShell(upper, orangeMaps, 1.06);
    const paw = ball(g, 0.095, cream, 0, -0.4, -0.03, 1.05, 0.72, 1.45); inkShell(paw, 1.07); fuzzShell(paw, creamMaps, 1.05);
    // paw pads (visible when falling/rolling): main pad + toe beans
    ball(g, 0.042, padMat, 0, -0.455, 0.012, 1.1, 0.4, 1.2).castShadow = false;
    for (const dx of [-0.052, -0.018, 0.018, 0.052])
      ball(g, 0.018, padMat, dx, -0.45, -0.095, 1, 0.42, 1.1).castShadow = false;
    for (const dx of [-0.035, 0.035]) // toe grooves
      tube(g, new THREE.Vector3(dx, -0.425, -0.145), new THREE.Vector3(dx, -0.385, -0.16), 0.005, 0.005, std("#6e4a30", 0.85));
    return g;
  };
  const legFL = leg(front, -0.23, -0.36), legFR = leg(front, 0.23, -0.36);
  const legRL = leg(rear, -0.25, 0.4), legRR = leg(rear, 0.25, 0.4);
  for (const s of [-1, 1]) { const th = ball(rear, 0.17, fur, s * 0.27, -0.08, 0.42, 0.75, 1.15, 1.25);
    inkShell(th, 1.05); fuzzShell(th, orangeMaps, 1.05); } // thighs
  // tail: 3-segment chain curling up, striped rings, cream tip
  const tailSegs: THREE.Group[] = [];
  let tailParent: THREE.Group = rear, tailPos = new THREE.Vector3(0, 0.14, 0.66);
  for (let i = 0; i < 3; i++) {
    const segG = new THREE.Group(); segG.position.copy(tailPos); tailParent.add(segG); tailSegs.push(segG);
    const r = 0.088 - i * 0.015;
    const segM = cyl(segG, r * 0.9, r, 0.34, i === 2 ? cream : fur, 0, 0, 0.16, 0, Math.PI / 2);
    inkShell(segM, 1.13); fuzzShell(segM, i === 2 ? creamMaps : orangeMaps, 1.09); // bushy tail
    if (i < 2) { const ring = mesh(segG, new THREE.TorusGeometry(r, 0.014, 8, 24), furDark, 0, 0, 0.2); ring.castShadow = false; }
    tailParent = segG; tailPos = new THREE.Vector3(0, 0, 0.33);
  }
  // collar + gold bell (identity, sits at neck)
  const collar = mesh(front, new THREE.TorusGeometry(0.275, 0.037, 12, 36),
    new THREE.MeshPhysicalMaterial({ color: "#c2333b", roughness: 0.42, clearcoat: 0.5 }), 0, 0.1, -0.5);
  collar.rotation.x = 0.32;
  const bell = ball(front, 0.062, new THREE.MeshPhysicalMaterial({ color: "#f2b92e", roughness: 0.22, metalness: 0.9, envMapIntensity: 1.4 }), 0, -0.17, -0.58);
  // head: centred face, proportional (FACE constants), active mimic parts
  const head = new THREE.Group(); head.position.set(0, 0.2, -0.66); front.add(head);
  const headM = ball(head, FACE.headR, furHead, 0, 0, 0, 1.06, 0.94, 0.96); headM.rotation.x = Math.PI / 2; inkShell(headM, 1.045); fuzzShell(headM, orangeMaps, 1.04);
  for (const s of [-1, 1]) { // cheek ruffs: flattened fur wedges framing the face
    const ruff = ball(head, 0.145, furHead, s * 0.305, -0.12, -0.04, 0.5, 0.98, 0.78);
    ruff.rotation.z = s * 0.35; fuzzShell(ruff, orangeMaps, 1.08);
  }
  for (let i = -1; i <= 1; i++) { // forehead tabby stripes (tapered fur marks)
    const st = mesh(head, new THREE.ConeGeometry(0.021, 0.11, 10), furDark, i * 0.105, 0.225, -0.268);
    st.rotation.set(-0.5 + Math.PI, 0, i * 0.2); st.scale.z = 0.45; st.castShadow = false;
  }
  const innerEarMat = new THREE.MeshPhysicalMaterial({ map: innerEarTex(), roughness: 0.72,
    sheen: 0.7, sheenColor: new THREE.Color("#ffd9d2"), sheenRoughness: 0.6, envMapIntensity: 0.4 });
  const ear = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * FACE.earX, FACE.earY - 0.04, 0.02); head.add(g);
    const outer = mesh(g, new THREE.ConeGeometry(0.165, 0.36, 22), furHead, 0, 0.15, 0);
    outer.scale.set(1, 1, 0.48); inkShell(outer, 1.07); fuzzShell(outer, orangeMaps, 1.06);
    const inner = mesh(g, new THREE.ConeGeometry(0.105, 0.24, 18), innerEarMat, 0, 0.12, -0.055);
    inner.scale.set(1, 1, 0.32); inner.castShadow = false;
    const tuft = mesh(g, new THREE.ConeGeometry(0.026, 0.085, 10), furHead, side * 0.015, 0.345, 0); // ear-tip tuft
    tuft.rotation.z = side * -0.22; tuft.scale.z = 0.5; fuzzShell(tuft, orangeMaps, 1.12);
    g.rotation.z = side * -0.16;
    return g;
  };
  const earL = ear(-1), earR = ear(1);
  const muzzle = ball(head, 0.175, cream, 0, -0.14, -0.24, 1.28, 0.74, 0.66); fuzzShell(muzzle, creamMaps, 1.035); // muzzle
  const nose = ball(head, 0.048, pink, 0, FACE.noseY, -0.385, 1.35, 0.78, 0.62); // nose
  nose.castShadow = false;
  for (const s of [-1, 1]) // nostrils
    ball(head, 0.011, std("#5c2432", 0.45), s * 0.026, FACE.noseY - 0.012, -0.414, 1.25, 0.7, 0.5).castShadow = false;
  tube(head, new THREE.Vector3(0, -0.105, -0.39), new THREE.Vector3(0, -0.145, -0.39), 0.006, 0.006, std("#7a4a3a", 0.8));
  const smile = mesh(head, new THREE.TorusGeometry(0.078, 0.0135, 8, 28, Math.PI), std(INK, 0.8), 0, FACE.mouthY + 0.045, -0.378);
  smile.rotation.z = Math.PI; smile.castShadow = false;
  const mouthO = mesh(head, new THREE.TorusGeometry(0.047, 0.016, 8, 24), std("#7a2c3a", 0.7), 0, FACE.mouthY - 0.01, -0.382);
  mouthO.castShadow = false;
  const irisMat = new THREE.MeshPhysicalMaterial({ map: irisTex(), roughness: 0.14, clearcoat: 1,
    clearcoatRoughness: 0.08, envMapIntensity: 1.15 }); // wet cornea over striated iris
  const eye = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * FACE.eyeX, FACE.eyeY, -0.295); head.add(g);
    ball(g, FACE.eyeR, new THREE.MeshPhysicalMaterial({ color: "#f4efe4", roughness: 0.22, clearcoat: 0.7, envMapIntensity: 0.8 }),
      0, 0, 0, 1, 1.16, 0.46).castShadow = false; // warm sclera, glossy
    const lid = mesh(g, new THREE.TorusGeometry(FACE.eyeR * 0.99, 0.011, 8, 32, Math.PI * 1.15),
      furDark, 0, 0.004, -0.026); // upper eyelid rim (fur-dark, not ink)
    lid.rotation.z = -0.24; lid.scale.y = 1.16; lid.castShadow = false;
    const pupil = new THREE.Group(); pupil.position.z = -0.03; g.add(pupil);
    ball(pupil, 0.046, irisMat, 0, 0, 0, 1, 1.12, 0.4).castShadow = false;
    ball(pupil, 0.021, new THREE.MeshPhysicalMaterial({ color: "#0c0a09", roughness: 0.12, clearcoat: 1 }), 0, 0, -0.017, 0.55, 1.5, 0.4).castShadow = false; // cat slit pupil
    ball(pupil, 0.013, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), -0.016, 0.02, -0.03).castShadow = false;
    ball(pupil, 0.006, new THREE.MeshBasicMaterial({ color: "#cfe6ff", toneMapped: false, transparent: true, opacity: 0.85 }), 0.018, -0.022, -0.03).castShadow = false;
    return { g, pupil };
  };
  const eL = eye(-1), eR = eye(1);
  const brow = (side: number) => {
    const b = box(head, 0.092, 0.015, 0.02, furDark, side * FACE.eyeX, FACE.eyeY + 0.145, -0.3, 0, side * 0.14);
    b.castShadow = false; return b;
  };
  const browL = brow(-1), browR = brow(1);
  const whiskers: THREE.Group[] = [];
  const whiskerMat = new THREE.MeshStandardMaterial({ color: "#f6f1e6", roughness: 0.42, envMapIntensity: 0.7 });
  for (const side of [-1, 1]) { // soft blush + whiskers (pivoted groups: they trail the motion)
    const blush = ball(head, 0.055, new THREE.MeshBasicMaterial({ color: "#e8988c", transparent: true, opacity: 0.34, toneMapped: false }),
      side * 0.24, -0.09, -0.27, 1.25, 0.72, 0.3); blush.castShadow = false;
    const wg = new THREE.Group(); wg.position.set(side * 0.13, -0.12, -0.35); head.add(wg); whiskers.push(wg);
    for (let i = 0; i < 5; i++) { // 5 tapered, gently curved whiskers + pore dots
      const y0 = 0.032 - i * 0.027, y1 = 0.1 - i * 0.055, len = 0.3 + (i % 3) * 0.035;
      const mid = new THREE.Vector3(side * len * 0.55, (y0 + y1) / 2 + 0.014, 0.028);
      tube(wg, new THREE.Vector3(0, y0, 0), mid, 0.0042, 0.0028, whiskerMat).castShadow = false;
      tube(wg, mid, new THREE.Vector3(side * len, y1, 0.055), 0.0028, 0.0012, whiskerMat).castShadow = false;
      ball(wg, 0.0038, std("#a8876a", 0.85), side * 0.008, y0, -0.008).castShadow = false;
    }
    // brow whiskers (superciliary) above the eyes
    for (let i = 0; i < 2; i++)
      tube(head, new THREE.Vector3(side * (0.1 + i * 0.05), FACE.eyeY + 0.13, -0.3),
        new THREE.Vector3(side * (0.26 + i * 0.05), FACE.eyeY + 0.21 + i * 0.025, -0.27), 0.0026, 0.001, whiskerMat).castShadow = false;
  }
  group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; } });
  return { group, front, rear, head, legFL, legFR, legRL, legRR, earL, earR,
    eyeL: eL.g, eyeR: eR.g, pupilL: eL.pupil, pupilR: eR.pupil, browL, browR, mouthO, smile, tailSegs, bell,
    whiskerL: whiskers[0], whiskerR: whiskers[1] };
};

// ---------- living room ----------
let LEAF_MAT: THREE.MeshPhysicalMaterial | null = null;
const plant = (g: THREE.Group, x: number, z: number, s = 1, y0 = 0) => {
  cyl(g, 0.3 * s, 0.34 * s, 0.045 * s, std("#8a7a68", 0.8), x, y0 + 0.023 * s, z);
  const pot = cyl(g, 0.21 * s, 0.27 * s, 0.44 * s, new THREE.MeshPhysicalMaterial({ color: "#96573f", roughness: 0.62, clearcoat: 0.22, envMapIntensity: 0.6 }), x, y0 + 0.25 * s, z);
  const rim = mesh(g, new THREE.TorusGeometry(0.225 * s, 0.028 * s, 10, 28), pot.material as THREE.Material, x, y0 + 0.47 * s, z, Math.PI / 2);
  rim.castShadow = true;
  cyl(g, 0.2 * s, 0.2 * s, 0.03 * s, std("#2e2118", 1), x, y0 + 0.5 * s, z);
  const R = rng(((x * 100 + z * 37) | 0) + 500);
  for (let i = 0; i < 14; i++) { // soil pebbles
    const a = R() * Math.PI * 2, rr = R() * 0.16 * s;
    ball(g, (0.016 + R() * 0.02) * s, std(["#6e5c48", "#8a7a62", "#54453a"][i % 3], 0.95),
      x + Math.cos(a) * rr, y0 + 0.515 * s, z + Math.sin(a) * rr, 1, 0.6, 1).castShadow = false;
  }
  cyl(g, 0.028 * s, 0.045 * s, 0.8 * s, std("#5d4a33", 0.92), x, y0 + 0.85 * s, z);
  // leaf cards: veined alpha leaves on stems (not green ellipsoids)
  LEAF_MAT ??= new THREE.MeshPhysicalMaterial({ map: leafTex(), transparent: true, alphaTest: 0.42,
    side: THREE.DoubleSide, roughness: 0.58, sheen: 0.5, sheenColor: new THREE.Color("#b8d890"),
    sheenRoughness: 0.6, envMapIntensity: 0.55 });
  const leafGeo = new THREE.PlaneGeometry(0.3, 0.46, 1, 4);
  { const pos = leafGeo.attributes.position; // gentle lengthwise curl
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.pow(Math.abs(pos.getX(i)) / 0.15, 2) * 0.035 - Math.pow((pos.getY(i) + 0.23) / 0.46, 2) * 0.05);
    leafGeo.computeVertexNormals(); }
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + (i % 5) * 0.34, tier = i % 6;
    const r = (0.1 + tier * 0.055) * s, ly = y0 + (1.16 + tier * 0.14) * s;
    const lx = x + Math.cos(a) * r, lz = z + Math.sin(a) * r;
    tube(g, new THREE.Vector3(x, y0 + (0.95 + tier * 0.09) * s, z),
      new THREE.Vector3(lx, ly - 0.16 * s, lz), 0.008 * s, 0.005 * s, std("#4a6038", 0.85)).castShadow = false;
    const leaf = mesh(g, leafGeo, LEAF_MAT, lx, ly, lz);
    const ls = s * (0.82 + (i % 4) * 0.14); leaf.scale.setScalar(ls);
    leaf.rotation.set(Math.sin(a) * 0.62 - 0.24, a + Math.PI / 2, Math.cos(a) * 0.62);
  }
};
type Dyn = { boards: Record<string, THREE.Group>; hearts: { g: THREE.Group; cross: THREE.Group; home: THREE.Vector3 }[];
  ear: THREE.Group; earGlow: THREE.Mesh; earArrow: THREE.Group; arrows: THREE.Group;
  dust: THREE.Points; shaftMat: THREE.MeshBasicMaterial; pendant: THREE.Group; lampGlow: THREE.Mesh;
  catPool: THREE.Mesh; yarn: THREE.Group };
const buildRoom = (): { group: THREE.Group; dyn: Dyn } => {
  const g = new THREE.Group();
  const floorSet = pbrSet("wood_floor", "2k"), wallSet = pbrSet("beige_wall_001", "2k"),
    oakSet = pbrSet("oak_veneer_01", "2k"), carpetSet = pbrSet("dirty_carpet", "2k"),
    leatherSet = pbrSet("leather_white", "2k"), linenSet = pbrSet("rough_linen", "2k");
  const oak = pbr(oakSet, 1.6, 2.1, "#b99268", 0.58, 0.85, 0.38);
  const oakDark = pbr(oakSet, 1.4, 1.9, "#8f6c48", 0.64, 0.7, 0.26);

  const floor = plane(g, 17, 15, pbr(floorSet, 3.4, 3.0, "#c8ab8c", 0.42, 1.1, 0.5, 1.15), 0, 0, 1.2, 0, -Math.PI / 2);
  floor.receiveShadow = true;
  const carpetNor = carpetSet.nor.clone(); carpetNor.needsUpdate = true; carpetNor.repeat.set(9, 7);
  const carpetRough = carpetSet.rough.clone(); carpetRough.needsUpdate = true; carpetRough.repeat.set(9, 7);
  const rug = plane(g, 4.5, 3.3, new THREE.MeshPhysicalMaterial({ map: rugTex(), normalMap: carpetNor,
    normalScale: new THREE.Vector2(1.15, 1.15), roughnessMap: carpetRough, roughness: 1, envMapIntensity: 0.2,
    sheen: 0.6, sheenColor: new THREE.Color("#d8a878"), sheenRoughness: 0.8 }), 0, 0.014, 0.15, 0, -Math.PI / 2);
  rug.receiveShadow = true;
  for (let i = 0; i < 26; i++) { const fx = -2.1 + i * 0.168; // rug fringe
    tube(g, new THREE.Vector3(fx, 0.016, -1.52), new THREE.Vector3(fx + 0.02 * Math.sin(i * 2.7), 0.012, -1.66), 0.006, 0.004, std("#d9c9a3", 0.95)); }

  // back wall around ONE big window (x -0.55..1.35, y 1.35..3.85)
  const seg = (w: number, h: number, x: number, y: number) =>
    box(g, w, h, 0.18, pbr(wallSet, Math.max(0.9, w * 0.55), Math.max(0.9, h * 0.55), "#efe4d0", 0.96, 0.38, 0, 1.25), x, y, 3.05);
  seg(11, 1.35, 0, 0.675); seg(11, 2.75, 0, 5.225);
  seg(4.95, 2.5, -3.02, 2.6); seg(4.15, 2.5, 3.42, 2.6);
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3.6, 2.4, "#e9dcc4", 0.96, 0.38, 0, 1.25), -3.75, 3.3, 0.3).castShadow = false;
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3.6, 2.4, "#e5d6ba", 0.96, 0.38, 0, 1.25), 3.9, 3.3, 0.3).castShadow = false;
  box(g, 11, 0.92, 0.06, pbr(oakSet, 7, 0.8, "#98744e", 0.72, 0.55), 0, 0.46, 2.94); // wainscot
  for (let i = 0; i < 9; i++) box(g, 0.05, 0.8, 0.03, oakDark, -4.4 + i * 1.1, 0.46, 2.9); // wainscot stiles
  box(g, 11, 0.09, 0.09, std("#b8945a", 0.34, 0.85), 0, 0.95, 2.92);
  box(g, 11, 0.16, 0.07, std("#463626", 0.82), 0, 0.08, 2.93);
  box(g, 11, 0.14, 9, pbr(wallSet, 5, 4, "#f2ead8", 0.97, 0.3, 0, 0.7), 0, 4.82, 0.3).castShadow = false; // ceiling
  for (const bz of [-1.4, 0.7, 2.7]) box(g, 11, 0.2, 0.24, pbr(oakSet, 6, 0.45, "#a97f54", 0.74, 0.55), 0, 4.66, bz).castShadow = false;
  // soft AO gradients: wall base + ceiling cove (grounding, not darkness)
  const aoTex = canvasTex(64, 256, (x) => { const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(46,32,20,0)"); gr.addColorStop(1, "rgba(46,32,20,.34)");
    x.fillStyle = gr; x.fillRect(0, 0, 64, 256); });
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
  const aoBase = plane(g, 11, 0.85, aoMat, 0, 0.43, 2.9, Math.PI); aoBase.renderOrder = 2;
  const aoCove = plane(g, 11, 0.7, aoMat, 0, 4.42, 2.9, Math.PI); aoCove.rotation.z = Math.PI; aoCove.renderOrder = 2;

  // window: garden view, mullions, curtains, blinds, shaft, floor patch
  const shaftMat = new THREE.MeshBasicMaterial({ color: "#ffd98f", map: shaftTex(), transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  box(g, 2.06, 2.66, 0.1, pbr(oakSet, 2.2, 2.6, "#6e5138", 0.6, 0.6, 0.2), 0.4, 2.6, 2.95);
  plane(g, 1.9, 2.5, new THREE.MeshBasicMaterial({ map: windowViewTex(), color: "#f2ead8" }), 0.4, 2.6, 2.89, Math.PI);
  // glass: faint reflective sheet + diagonal sheen streak (reads as real pane)
  const glass = plane(g, 1.9, 2.5, new THREE.MeshPhysicalMaterial({ color: "#dfeaf2", transparent: true, opacity: 0.07,
    roughness: 0.06, metalness: 0, envMapIntensity: 1.6, clearcoat: 1, depthWrite: false }), 0.4, 2.6, 2.845, Math.PI);
  glass.renderOrder = 4;
  const sheenTex = canvasTex(256, 256, (x) => { const gr = x.createLinearGradient(0, 256, 256, 0);
    gr.addColorStop(0.32, "rgba(255,255,255,0)"); gr.addColorStop(0.47, "rgba(255,250,235,.2)");
    gr.addColorStop(0.56, "rgba(255,250,235,.1)"); gr.addColorStop(0.68, "rgba(255,255,255,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256); });
  const sheen = plane(g, 1.9, 2.5, new THREE.MeshBasicMaterial({ map: sheenTex, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false }), 0.4, 2.6, 2.84, Math.PI);
  sheen.renderOrder = 4;
  for (const dx of [-0.32, 0.32]) box(g, 0.045, 2.5, 0.05, std("#38312a", 0.4, 0.55), 0.4 + dx, 2.6, 2.86);
  box(g, 1.9, 0.045, 0.05, std("#38312a", 0.4, 0.55), 0.4, 2.6, 2.86);
  box(g, 2.2, 0.07, 0.24, oakDark, 0.4, 1.3, 2.84);
  plant(g, -0.44, 2.78, 0.27, 1.34);
  for (let i = 0; i < 6; i++) { const slat = box(g, 1.84, 0.055, 0.012,
    new THREE.MeshStandardMaterial({ color: "#e9dec6", roughness: 0.82, emissive: "#ffdfae", emissiveIntensity: 0.13 }), 0.4, 3.74 - i * 0.115, 2.82);
    slat.rotation.x = 0.55; }
  // sheer inner curtain: wavy translucent linen diffusing the daylight
  const sheerGeo = new THREE.PlaneGeometry(1.86, 2.52, 48, 1);
  { const pos = sheerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 16) * 0.028);
    sheerGeo.computeVertexNormals(); }
  const sheer = mesh(g, sheerGeo, new THREE.MeshPhysicalMaterial({ color: "#fdf6e8", transparent: true, opacity: 0.17,
    roughness: 0.9, side: THREE.DoubleSide, depthWrite: false, sheen: 0.8,
    sheenColor: new THREE.Color("#ffe9c4"), sheenRoughness: 0.7, envMapIntensity: 0.4 }), 0.4, 2.58, 2.79, 0, Math.PI);
  sheer.castShadow = false; sheer.renderOrder = 3;
  for (const side of [-1, 1]) { // linen curtains with folds, muted terracotta
    for (let i = 0; i < 6; i++)
      box(g, 0.1, 2.9, 0.07, pbr(linenSet, 2.6, 5.5, side < 0 ? "#a85f42" : "#9e563c", 0.97, 0.3, 0, 1.1),
        0.4 + side * (1.06 + i * 0.05), 2.5, 2.8 - (i % 2) * 0.055);
    cyl(g, 0.02, 0.02, 0.16, std("#8a6a3a", 0.35, 0.8), 0.4 + side * 1.32, 4.02, 2.8, Math.PI / 2);
    ball(g, 0.035, std("#a8843e", 0.3, 0.9), 0.4 + side * 1.42, 4.02, 2.8); // finial
  }
  cyl(g, 0.018, 0.018, 2.9, std("#8a6a3a", 0.35, 0.8), 0.4, 4.02, 2.8, Math.PI / 2);
  for (const ry of [0.3, -0.26]) {
    const shaft = plane(g, 1.95, 5.0, shaftMat, 0.05, 1.65, 1.25, ry, 0);
    shaft.rotation.x = 0.66; shaft.rotation.z = 0.3; shaft.renderOrder = 5;
  }
  const dustGeo = new THREE.BufferGeometry(), dustPos = new Float32Array(320 * 3);
  for (let i = 0; i < 320; i++) { const t = ((i * 167) % 100) / 100;
    dustPos[i * 3] = 0.4 - t * 1.3 + (((i * 137) % 130) - 65) / 100;
    dustPos[i * 3 + 1] = 3.6 - t * 3.2 + (((i * 211) % 70) - 35) / 100;
    dustPos[i * 3 + 2] = 2.7 - t * 3.0 + (((i * 89) % 80) - 40) / 100; }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: "#ffedb8", size: 0.015,
    transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.renderOrder = 6; g.add(dust);

  // wardrobe (left): the hook launch pad, cushion + boxes + books on top
  const ward = new THREE.Group(); ward.position.set(-1.95, 0, 1.55); ward.rotation.y = 0.06; g.add(ward);
  box(ward, 1.9, 2.5, 0.78, oak, 0, 1.25, 0);
  box(ward, 1.98, 0.09, 0.86, oakDark, 0, 2.545, 0);
  box(ward, 1.98, 0.14, 0.86, oakDark, 0, 0.07, 0);
  for (const side of [-1, 1]) {
    box(ward, 0.84, 2.24, 0.045, pbr(oakSet, 1.1, 2.2, side < 0 ? "#caa26f" : "#c29864", 0.62, 0.85, 0.34), side * 0.45, 1.28, -0.41);
    box(ward, 0.62, 0.92, 0.03, oakDark, side * 0.45, 1.78, -0.44);
    box(ward, 0.62, 0.72, 0.03, oakDark, side * 0.45, 0.68, -0.44);
    cyl(ward, 0.018, 0.018, 0.34, std("#d9b36a", 0.3, 0.85), side * 0.09, 1.28, -0.47);
  }
  box(ward, 0.78, 0.13, 0.6, pbr(linenSet, 4.5, 4.5, "#6e4a62", 0.96, 0.3), 0.42, 2.66, 0.02, 0.12); // cat cushion on top
  box(ward, 0.68, 0.07, 0.5, pbr(linenSet, 4.2, 4.2, "#7d5570", 0.96, 0.3), 0.42, 2.75, 0.02, 0.12);
  box(ward, 0.52, 0.36, 0.44, pbr(linenSet, 3, 3, "#ac9070", 0.95, 0.3), -0.58, 2.77, 0.05, -0.14); // storage box
  box(ward, 0.54, 0.05, 0.46, std("#a98a64", 0.92), -0.58, 2.97, 0.05, -0.14);
  for (let i = 0; i < 4; i++) box(ward, 0.07, 0.34, 0.26, std(["#b03a2e", "#2f62c9", "#d9a441", "#0e7a6e"][i], 0.82), -0.05 + i * 0.085, 2.76, -0.18, 0, i === 3 ? -0.16 : 0);

  // sofa (right): linen teal, cushions, pillows, throw — replay launch pad
  const sofa = new THREE.Group(); sofa.position.set(1.95, 0, 1.5); sofa.rotation.y = -0.1; g.add(sofa);
  const sofaMat = pbr(linenSet, 6, 6, "#2e6058", 0.97, 0.32, 0, 1.15);
  const sofaDark = pbr(linenSet, 6, 6, "#264f49", 0.97, 0.3, 0, 1.15);
  box(sofa, 2.15, 0.42, 0.95, sofaDark, 0, 0.36, 0);
  box(sofa, 2.15, 0.85, 0.26, sofaMat, 0, 0.88, 0.36);
  for (const side of [-1, 1]) {
    box(sofa, 0.3, 0.62, 0.98, sofaMat, side * 0.98, 0.68, 0);
    box(sofa, 0.92, 0.2, 0.78, pbr(linenSet, 5.4, 5.4, "#326a60", 0.97, 0.35, 0, 1.15), side * 0.48, 0.65, -0.04);
    const back = box(sofa, 0.9, 0.62, 0.2, pbr(linenSet, 5.4, 5.4, "#2d635a", 0.97, 0.35, 0, 1.15), side * 0.48, 0.98, 0.24);
    back.rotation.x = -0.14;
    cyl(sofa, 0.035, 0.045, 0.16, oakDark, side * 0.95, 0.08, -0.38);
    cyl(sofa, 0.035, 0.045, 0.16, oakDark, side * 0.95, 0.08, 0.38);
  }
  const pillow1 = box(sofa, 0.44, 0.44, 0.15, pbr(linenSet, 4.4, 4.4, "#c98c38", 0.97, 0.3, 0, 1.1), -0.68, 0.92, 0.14, 0.2, 0.24);
  pillow1.rotation.x = -0.2;
  const pillow2 = box(sofa, 0.44, 0.44, 0.15, pbr(linenSet, 4.4, 4.4, "#a83a68", 0.97, 0.3, 0, 1.1), 0.72, 0.92, 0.14, -0.15, -0.2);
  pillow2.rotation.x = -0.2;
  box(sofa, 0.7, 0.06, 0.9, pbr(linenSet, 5, 5, "#d3b98c", 0.98, 0.28, 0, 1.1), -0.55, 0.78, -0.05, 0.08); // throw
  // sofa tailoring: cushion piping + back-cushion buttons (sewn detail)
  const pipeMat = pbr(linenSet, 5, 5, "#1f443e", 0.97, 0.28, 0, 1.1);
  for (const side of [-1, 1]) {
    for (const pz of [-0.42, 0.34])
      tube(sofa, new THREE.Vector3(side * 0.48 - 0.44, 0.755, pz), new THREE.Vector3(side * 0.48 + 0.44, 0.755, pz), 0.014, 0.014, pipeMat).castShadow = false;
    for (const px of [-0.44, 0.44])
      tube(sofa, new THREE.Vector3(side * 0.48 + px, 0.755, -0.42), new THREE.Vector3(side * 0.48 + px, 0.755, 0.34), 0.014, 0.014, pipeMat).castShadow = false;
    for (const bx of [-0.22, 0.22]) for (const by of [0.86, 1.1])
      ball(sofa, 0.02, pipeMat, side * 0.48 + bx, by, 0.115, 1, 1, 0.45).castShadow = false;
  }

  // bookshelf right wall, side table + lamp left, scratching post, yarn
  const shelf = new THREE.Group(); shelf.position.set(3.35, 0, 0.4); shelf.rotation.y = -Math.PI / 2 + 0.12; g.add(shelf);
  for (const dx of [-0.62, 0.62]) box(shelf, 0.05, 2.15, 0.36, oak, dx, 1.07, 0);
  const cols = ["#b03a2e", "#2f62c9", "#d9a441", "#0e7a6e", "#8f2c5f", "#d96c2c", "#37415c", "#5d7a3a"];
  for (let sh = 0; sh < 4; sh++) {
    box(shelf, 1.3, 0.045, 0.36, oak, 0, 0.18 + sh * 0.53, 0);
    let bx = -0.56;
    for (let i = 0; i < 9 && bx < 0.5; i++) {
      const bw = 0.07 + ((i * 7 + sh * 3) % 4) * 0.02, bh = 0.34 + ((i + sh) % 3) * 0.05;
      if ((i + sh) % 6 === 5) { plant(shelf, bx + 0.15, 0, 0.3, 0.2 + sh * 0.53); bx += 0.34; continue; }
      const lean = i === 8 ? -0.13 : 0, bookY = 0.2 + sh * 0.53 + bh / 2;
      box(shelf, bw, bh, 0.26, pbr(linenSet, 2.2, 2.2, cols[(i + sh * 2) % 8], 0.86, 0.35), bx + bw / 2, bookY, 0, 0, lean);
      // page block + gilt spine bands (books read as books, not colour bars)
      box(shelf, bw * 0.72, bh * 0.92, 0.02, std("#efe6d0", 0.94), bx + bw / 2, bookY, -0.135, 0, lean).castShadow = false;
      for (const fy of [0.22, 0.5, 0.78])
        box(shelf, bw * 0.94, 0.016, 0.012, std("#d9b36a", 0.38, 0.75),
          bx + bw / 2, 0.2 + sh * 0.53 + bh * fy, 0.132, 0, lean).castShadow = false;
      bx += bw + 0.012;
    }
  }
  const table = new THREE.Group(); table.position.set(-2.85, 0, 0.1); g.add(table);
  cyl(table, 0.42, 0.42, 0.045, oak, 0, 0.62, 0);
  cyl(table, 0.035, 0.05, 0.6, oakDark, 0, 0.3, 0);
  cyl(table, 0.26, 0.3, 0.04, oakDark, 0, 0.02, 0);
  const mugMat = new THREE.MeshPhysicalMaterial({ color: "#a83a40", roughness: 0.24, clearcoat: 0.85, envMapIntensity: 0.9 });
  cyl(table, 0.05, 0.042, 0.12, mugMat, 0.16, 0.7, 0.1);
  const handle = mesh(table, new THREE.TorusGeometry(0.034, 0.009, 10, 24, Math.PI), mugMat, 0.212, 0.7, 0.1);
  handle.rotation.z = -Math.PI / 2;
  cyl(table, 0.042, 0.042, 0.012, new THREE.MeshPhysicalMaterial({ color: "#3c2412", roughness: 0.12, clearcoat: 1, envMapIntensity: 1.1 }), 0.16, 0.755, 0.1);
  for (let i = 0; i < 3; i++) box(table, 0.26 - i * 0.02, 0.04, 0.34, std(cols[i * 2], 0.82), -0.14, 0.665 + i * 0.042, -0.05, 0.16 - i * 0.12);
  // floor lamp with warm glow (left foreground, never over the cat)
  cyl(g, 0.24, 0.28, 0.045, std("#2c3038", 0.45, 0.5), -3.05, 0.023, -1.15);
  cyl(g, 0.022, 0.022, 1.62, std("#454b58", 0.35, 0.7), -3.05, 0.85, -1.15);
  const shade = mesh(g, new THREE.ConeGeometry(0.34, 0.42, 26, 1, true),
    (() => { const m = pbr(linenSet, 4, 2.4, "#e8d5ae", 0.92, 0.3, 0, 1.1);
      m.side = THREE.DoubleSide; m.emissive = new THREE.Color("#ffca7a"); m.emissiveIntensity = 0.42; return m; })(), -3.05, 1.82, -1.15);
  shade.castShadow = false;
  const lampGlow = ball(g, 0.09, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 2.6, roughness: 0.4 }), -3.05, 1.74, -1.15);
  lampGlow.castShadow = false;
  const lampLight = new THREE.PointLight("#ffc98a", 5.5, 7, 1.9); lampLight.position.set(-3.05, 1.72, -1.15); g.add(lampLight);
  const lampHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca7a",
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.42 }));
  lampHalo.scale.setScalar(1.25); lampHalo.position.set(-3.05, 1.76, -1.15); g.add(lampHalo);
  // scratching post + cat tree ball, yarn balls, toy mouse
  box(g, 0.52, 0.06, 0.52, oakDark, 2.9, 0.03, -0.85);
  cyl(g, 0.09, 0.09, 0.95, pbr(linenSet, 4.5, 2.2, "#c9a878", 0.98, 0.25), 2.9, 0.53, -0.85);
  for (let i = 0; i < 7; i++) { const ring = mesh(g, new THREE.TorusGeometry(0.092, 0.012, 8, 24), std("#a98a64", 0.95), 2.9, 0.14 + i * 0.13, -0.85, Math.PI / 2); ring.castShadow = false; }
  box(g, 0.56, 0.09, 0.56, pbr(linenSet, 4.5, 4.5, "#6e4a62", 0.96, 0.3), 2.9, 1.05, -0.85);
  tube(g, new THREE.Vector3(2.9, 1.0, -0.85), new THREE.Vector3(2.72, 0.72, -0.7), 0.008, 0.008, std("#8a7a5f", 0.9));
  ball(g, 0.055, std("#c2337b", 0.85), 2.72, 0.68, -0.7);
  const yarn = new THREE.Group(); yarn.position.set(-1.55, 0.11, -1.05); g.add(yarn);
  ball(yarn, 0.11, new THREE.MeshPhysicalMaterial({ color: "#33589e", roughness: 0.95, sheen: 1, sheenColor: new THREE.Color("#7ea4e0"), sheenRoughness: 0.65, envMapIntensity: 0.35 }), 0, 0, 0);
  for (let i = 0; i < 5; i++) { const wrap = mesh(yarn, new THREE.TorusGeometry(0.108, 0.011, 8, 28), std("#24509e", 0.92), 0, 0, 0, i * 0.62, i * 0.4); wrap.castShadow = false; }
  tube(g, new THREE.Vector3(-1.46, 0.03, -0.98), new THREE.Vector3(-1.05, 0.025, -0.78), 0.011, 0.009, std("#2f62c9", 0.92));
  tube(g, new THREE.Vector3(-1.05, 0.025, -0.78), new THREE.Vector3(-0.82, 0.03, -0.95), 0.009, 0.007, std("#2f62c9", 0.92));
  ball(g, 0.1, new THREE.MeshPhysicalMaterial({ color: "#c98c38", roughness: 0.95, sheen: 1, sheenColor: new THREE.Color("#ffd9a0"), sheenRoughness: 0.65, envMapIntensity: 0.35 }), 1.7, 0.1, -1.25);
  ball(g, 0.07, std("#9aa3b0", 0.9), 0.95, 0.06, -1.45, 1, 0.82, 1.5); // toy mouse
  tube(g, new THREE.Vector3(0.95, 0.05, -1.34), new THREE.Vector3(1.08, 0.03, -1.18), 0.008, 0.005, std("#e87a8a", 0.8));

  // wall dressing: Gen poster, photo frames, clock
  box(g, 0.74, 1.0, 0.05, oakDark, 2.72, 2.85, 2.9);
  plane(g, 0.64, 0.9, new THREE.MeshStandardMaterial({ map: posterTex(), roughness: 0.62 }), 2.72, 2.85, 2.87, Math.PI);
  const posterGlass = plane(g, 0.64, 0.9, new THREE.MeshPhysicalMaterial({ color: "#e6eef4", transparent: true,
    opacity: 0.08, roughness: 0.05, clearcoat: 1, envMapIntensity: 1.5, depthWrite: false }), 2.72, 2.85, 2.862, Math.PI);
  posterGlass.renderOrder = 4;
  for (const [fx, fy, col] of [[-3.58, 2.9, "#e8893a"], [-3.58, 1.95, "#2c6e66"]] as const) {
    const fr = new THREE.Group(); fr.position.set(fx, fy, 0.9); fr.rotation.y = Math.PI / 2; g.add(fr);
    box(fr, 0.62, 0.8, 0.045, oakDark, 0, 0, 0);
    plane(fr, 0.52, 0.7, new THREE.MeshStandardMaterial({ roughness: 0.55, map: canvasTex(320, 420, (x) => {
      x.fillStyle = "#fdf8ec"; x.fillRect(0, 0, 320, 420);
      x.fillStyle = col; x.beginPath(); x.ellipse(160, 215, 92, 78, 0, 0, 7); x.fill(); // cat silhouette photo
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(160 + s * 62, 158); x.lineTo(160 + s * 88, 78); x.lineTo(160 + s * 18, 128); x.closePath(); x.fill(); }
      x.fillStyle = "#fff"; x.beginPath(); x.arc(128, 205, 13, 0, 7); x.arc(192, 205, 13, 0, 7); x.fill();
      x.fillStyle = "#26355e"; x.textAlign = "center"; x.font = "900 34px Arial"; x.fillText("Gen", 160, 368);
    }) }), 0, 0, -0.028, Math.PI);
  }
  plant(g, 3.25, 2.35, 1.05); plant(g, -3.2, 2.45, 0.85); plant(g, 2.55, -1.9, 1.25);
  // pendant lamp centre
  const pendant = new THREE.Group(); pendant.position.set(0.1, 4.72, 0.3); g.add(pendant);
  cyl(pendant, 0.014, 0.014, 1.0, std("#2c3038", 0.5, 0.4), 0, -0.5, 0);
  const pShade = mesh(pendant, new THREE.ConeGeometry(0.38, 0.34, 28, 1, true),
    new THREE.MeshStandardMaterial({ color: "#2c4f57", roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.9 }), 0, -1.08, 0);
  pShade.castShadow = true;
  ball(pendant, 0.085, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 2.4, roughness: 0.4 }), 0, -1.22, 0).castShadow = false;
  const pLight = new THREE.PointLight("#ffc98a", 4.5, 8, 1.8); pLight.position.set(0, -1.3, 0); pendant.add(pLight);

  for (const [ax, az, ar] of [[-1.95, 1.6, 1.25], [1.95, 1.55, 1.4], [2.9, -0.85, 0.45], [-2.85, 0.1, 0.5], [3.25, 2.35, 0.5]] as const)
    contactShadow(g, ax, 0.025, az, ar, ar * 0.72, 0.42);
  // dynamic cat contact pool (tight, under paws; silhouette is the real shadow)
  const catPool = contactShadow(g, 0, 0.03, 0, 0.62, 0.5, 0.55) as unknown as THREE.Mesh;

  // pop boards (one at a time, only when named)
  const mkBoard = (l1: string, l2: string, bg: string, x: number, y: number, z: number) => {
    const b = new THREE.Group(); b.position.set(x, y, z); b.visible = false; g.add(b);
    plane(b, 1.95, 0.65, new THREE.MeshBasicMaterial({ map: boardTex(l1, l2, bg), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);
    return b;
  };
  const boards = {
    jatuh: mkBoard("JATUH", "TERBALIK?!", "#d63a2e", -0.25, 2.9, 0.15),
    nyawa: mkBoard("BUKAN", "9 NYAWA", "#7a2c8f", 0, 2.66, -0.15),
    refleks: mkBoard("REFLEKS", "MEMBALIK BADAN", "#0e7a6e", 0.38, 2.48, 0.05),
  };
  // 9 lives hearts with red crosses
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.16);
  heartShape.bezierCurveTo(-0.24, 0.02, -0.17, 0.22, -0.07, 0.22);
  heartShape.bezierCurveTo(-0.02, 0.22, 0, 0.16, 0, 0.12);
  heartShape.bezierCurveTo(0, 0.16, 0.02, 0.22, 0.07, 0.22);
  heartShape.bezierCurveTo(0.17, 0.22, 0.24, 0.02, 0, -0.16);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.07, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 2 });
  const hearts: Dyn["hearts"] = [];
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.12 + 0.76 * (i / 8)); // arc over the cat
    const home = new THREE.Vector3(-0.05 + Math.cos(a) * 0.84, 1.42 + Math.sin(a) * 0.74, -0.62);
    const hg = new THREE.Group(); hg.position.copy(home); hg.visible = false; g.add(hg);
    const hm = new THREE.Mesh(heartGeo, new THREE.MeshPhysicalMaterial({ color: "#e83a5c", roughness: 0.32, clearcoat: 0.7, emissive: "#8f1630", emissiveIntensity: 0.35 }));
    hm.castShadow = true; hg.add(hm); inkShell(hm, 1.06);
    const cross = new THREE.Group(); cross.position.z = -0.055; cross.visible = false; hg.add(cross);
    for (const rz of [0.72, -0.72]) box(cross, 0.3, 0.07, 0.03, std("#d63a2e", 0.5), 0, 0.03, 0, 0, rz);
    hearts.push({ g: hg, cross, home });
  }
  // inner-ear inset (glowing diagram disc) + down arrow of gravity
  const ear = new THREE.Group(); ear.position.set(0.47, 1.84, -0.25); ear.visible = false; g.add(ear);
  const earGlow = plane(ear, 1.02, 1.02, new THREE.MeshBasicMaterial({ map: earTex(), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);
  const earRing = mesh(ear, new THREE.TorusGeometry(0.495, 0.026, 10, 48),
    new THREE.MeshPhysicalMaterial({ color: "#d9b36a", roughness: 0.3, metalness: 0.85, emissive: "#8a6a1e", emissiveIntensity: 0.4 }), 0, 0, -0.01);
  earRing.castShadow = false;
  const earHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#5fe6e0",
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 }));
  earHalo.scale.setScalar(1.6); ear.add(earHalo);
  const earArrow = new THREE.Group(); earArrow.position.set(0.3, 1.5, -0.3); earArrow.visible = false; g.add(earArrow);
  cyl(earArrow, 0.035, 0.035, 0.5, new THREE.MeshBasicMaterial({ color: "#ffd23a", toneMapped: false }), 0, 0.12, 0);
  mesh(earArrow, new THREE.ConeGeometry(0.11, 0.24, 18), new THREE.MeshBasicMaterial({ color: "#ffd23a", toneMapped: false }), 0, -0.24, 0, Math.PI);
  // atas / bawah arrows for phrase 5
  const arrows = new THREE.Group(); arrows.visible = false; g.add(arrows);
  const mkArrow = (x: number, y: number, up: boolean, col: string, label: string) => {
    const a = new THREE.Group(); a.position.set(x, y, -0.35); arrows.add(a);
    const mat = new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    cyl(a, 0.04, 0.04, 0.55, mat, 0, 0, 0);
    mesh(a, new THREE.ConeGeometry(0.13, 0.28, 18), mat, 0, up ? 0.42 : -0.42, 0, up ? 0 : Math.PI);
    plane(a, 0.78, 0.26, new THREE.MeshBasicMaterial({ map: labelTex(label, col), transparent: true, toneMapped: false }),
      0, up ? -0.52 : 0.52, 0, Math.PI);
    return a;
  };
  mkArrow(-1.12, 2.15, true, "#2f62c9", "ATAS");
  mkArrow(1.12, 0.85, false, "#d96c2c", "BAWAH");

  // back-wall architecture does not cast (film cheat, as kantor_realistis):
  // sun floods in as window light; cat/furniture cast real silhouettes
  g.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  g.traverse((o) => { const mm = o as THREE.Mesh; if (!mm.isMesh) return;
    mm.getWorldPosition(wp); if (wp.z > 2.45) mm.castShadow = false; });

  return { group: g, dyn: { boards, hearts, ear, earGlow, earArrow, arrows, dust, shaftMat, pendant, lampGlow, catPool, yarn } };
};

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.22; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#e9dcc2");
    scene.fog = new THREE.Fog("#e9dcc2", 10.5, 22);
    const L = mountLights(scene, gl);
    const cool = new THREE.DirectionalLight("#bcd4f2", 0.3);
    cool.position.set(-4, 3.2, -6); scene.add(cool, cool.target);
    // warm floor bounce back onto the cat's shadow side (lifted shadows)
    const bounce = new THREE.DirectionalLight("#e8b98a", 0.34);
    bounce.position.set(0.6, -1.6, -3.4); scene.add(bounce, bounce.target);
    scene.add(new THREE.HemisphereLight("#fff1d8", "#7a5c3e", 0.24));
    const room = buildRoom(); scene.add(room.group);
    const cat = buildCat(); scene.add(cat.group);
    return { L, dyn: room.dyn, cat,
      load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and PBR textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = cinemaCam(F);
  cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.rotation.z += THREE.MathUtils.degToRad(s.roll);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  W.L.blend("afternoon", "afternoon", 0);
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set("#ffd2a0"); W.L.light.sun.intensity = 6.3;
  W.L.light.sun.shadow.radius = 2.3; // softer penumbra, silhouette still readable
  W.L.light.sun.shadow.normalBias = 0.02; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.46;
  scene.environmentIntensity = 0.38;
  W.L.light.fit(cam, 11, 5.5); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  // ---- cat acting for this frame (+ secondary dynamics follow-through) ----
  const p = catPose(F), dyn = catDynamics(F), c = W.cat, D = THREE.MathUtils.degToRad;
  const squashEff = THREE.MathUtils.clamp(p.squash + dyn.stretch * 0.55, 0.7, 1.2);
  c.group.position.set(p.pos[0] + dyn.weightShift, p.pos[1] + (p.breathe - 0.5) * 0.012 * dyn.breatheAmp, p.pos[2]);
  c.group.rotation.set(p.pitch + dyn.headBob * 0.35, p.yaw, dyn.weightShift * 0.7);
  // volume-preserving squash & stretch: taller = narrower, squashed = wider
  c.group.scale.set(1 + (1 - squashEff) * 0.38, squashEff, 1 + (1 - squashEff) * 0.22);
  const breatheK = 1 + (p.breathe - 0.5) * 0.045 * dyn.breatheAmp;
  c.front.scale.set(breatheK, breatheK, 1);
  const breatheRear = 1 + (Math.sin(F * 0.11 - 0.9) * 0.5) * 0.03 * dyn.breatheAmp; // delayed belly breath
  c.rear.scale.set(breatheRear, breatheRear, 1);
  c.front.rotation.z = D(p.rollF); c.rear.rotation.z = D(p.rollR);
  c.head.rotation.z = D(p.rollH - p.rollF) + p.headTilt + dyn.headLag;
  c.head.rotation.x = -p.pupil[1] * 0.16 - p.sit * 0.55 + dyn.headBob; // gaze + landing head lag
  c.head.rotation.y = p.pupil[0] * 0.3 + dyn.saccade[0] * 0.35;
  const landBend = Math.max(0, 1 - squashEff) * 1.4;
  // legs paddle alternately while airborne (never mirror-identical), phase-lagged
  const pad = dyn.paddle, ph = dyn.paddlePhase;
  c.legFL.rotation.set(-p.tuckF * 1.12 - landBend * 0.5 - p.sit * 0.48 + Math.sin(ph) * 0.5 * pad, 0,
    -p.spread * 0.4 - p.sit * 0.06 - 0.03 - Math.cos(ph) * 0.12 * pad);
  c.legFR.rotation.set(-p.tuckF * 1.12 - landBend * 0.5 - p.sit * 0.48 + Math.sin(ph + Math.PI) * 0.5 * pad, 0,
    p.spread * 0.4 + p.sit * 0.06 + 0.03 + Math.cos(ph + Math.PI) * 0.12 * pad);
  c.legRL.rotation.set(p.sit * -1.15 - landBend * 0.45 + p.spread * 0.14 + Math.sin(ph + Math.PI * 0.85) * 0.42 * pad, 0,
    -p.spread * 0.46 - p.sit * 0.3 - Math.cos(ph + 0.6) * 0.1 * pad);
  c.legRR.rotation.set(p.sit * -1.15 - landBend * 0.45 + p.spread * 0.14 + Math.sin(ph + Math.PI * 1.85) * 0.42 * pad, 0,
    p.spread * 0.46 + p.sit * 0.3 + Math.cos(ph + 0.6) * 0.1 * pad);
  // ears trail the fall (lag), twitch while listening in phrase 4
  const earTwitch = F > 282 && F < 345 ? Math.max(0, Math.sin(F * 0.9)) * 0.14 : 0;
  c.earL.rotation.z = 0.16 + p.earFlat * 0.85 + dyn.tailLag * 0.16;
  c.earR.rotation.z = -0.16 - p.earFlat * 0.85 + dyn.tailLag * 0.16;
  c.earL.rotation.x = p.earFlat * 0.5 - dyn.earLag + earTwitch;
  c.earR.rotation.x = p.earFlat * 0.5 - dyn.earLag * 0.88 + earTwitch * 0.5;
  // whiskers sweep back/up against the fall, trembling slightly
  const whiskTremble = Math.sin(F * 1.7) * 0.02 * (0.4 + dyn.airborne);
  c.whiskerL.rotation.z = -dyn.whisker * 0.55 + whiskTremble;
  c.whiskerR.rotation.z = dyn.whisker * 0.55 - whiskTremble;
  c.whiskerL.rotation.x = dyn.whisker * 0.3; c.whiskerR.rotation.x = dyn.whisker * 0.3;
  // organic blink: soft double-blink cycle, never a hard cut
  const blinkPhase = F % 113;
  const blinkDip = (c0: number, w: number, depth: number) =>
    depth * Math.exp(-Math.pow((blinkPhase - c0) / w, 2));
  const blink = 1 - blinkDip(4, 2.2, 0.88) - blinkDip(13, 1.8, 0.45);
  c.eyeL.scale.set(1, Math.max(0.05, p.eye * blink), 1); c.eyeR.scale.copy(c.eyeL.scale);
  for (const pupil of [c.pupilL, c.pupilR])
    pupil.position.set((p.pupil[0] + dyn.saccade[0]) * 0.026, (p.pupil[1] + dyn.saccade[1]) * 0.03, -0.03);
  c.browL.position.y = FACE.eyeY + 0.145 + p.brow * 0.045; c.browR.position.y = c.browL.position.y;
  c.browL.rotation.z = -0.14 - p.brow * 0.5; c.browR.rotation.z = 0.14 + p.brow * 0.5;
  c.mouthO.scale.setScalar(Math.max(0.01, p.mouthO)); c.mouthO.visible = p.mouthO > 0.04;
  c.smile.scale.set(Math.max(0.01, p.smile), Math.max(0.01, p.smile * (0.7 + p.smile * 0.5)), 1);
  c.smile.visible = p.smile > 0.04;
  // tail: travelling wave + lag against the roll (counterweight follow-through)
  c.tailSegs.forEach((segG, i) => {
    segG.rotation.x = -(0.16 + p.tail * 0.3) - i * 0.12 - dyn.earLag * 0.35;
    segG.rotation.y = dyn.tailLag * (0.45 + i * 0.38) + Math.sin(F * 0.18 - i * 0.95) * (0.1 + 0.16 * p.tail);
  });
  // bell swings as a pendulum from the body's velocity
  c.bell.position.set(dyn.bellSwing * 0.055, -0.17 + dyn.bellBob * 0.03 + Math.sin(F * 0.7) * 0.006, -0.58);
  c.bell.rotation.z = dyn.bellSwing * 0.8;

  // ---- dynamic props ----
  const d = W.dyn;
  const boardAt = (b: THREE.Group, span: [number, number], baseY: number) => {
    const k = popScale(F, span), age = F - span[0];
    b.visible = k > 0.01; b.scale.setScalar(Math.max(0.01, k));
    // settle wobble after the pop, decaying like a sprung sign
    const wobble = age > 0 ? Math.sin(age * 0.42) * 0.045 * Math.exp(-age / 16) : 0;
    b.position.y = baseY + 0.08 * k + wobble * 0.35; b.rotation.z = -0.025 * k + wobble;
  };
  boardAt(d.boards.jatuh, BOARDS.jatuh, 2.9);
  boardAt(d.boards.nyawa, BOARDS.nyawa, 2.66);
  boardAt(d.boards.refleks, BOARDS.refleks, 2.48);
  d.hearts.forEach((h, i) => {
    const st = heartState(F, i);
    const k = st.pop * (1 - st.gone);
    h.g.visible = k > 0.01;
    h.g.scale.setScalar(Math.max(0.01, k * 0.74 * (1 + 0.14 * Math.sin(Math.min(1, st.pop) * Math.PI))));
    h.g.position.copy(h.home); h.g.position.y += Math.sin(F * 0.12 + i * 1.3) * 0.035 - st.gone * 0.85;
    h.g.rotation.z = Math.sin(F * 0.1 + i) * 0.1 - st.gone * 0.7;
    h.cross.visible = st.cross > 0.02; h.cross.scale.setScalar(Math.max(0.01, st.cross * 1.12));
  });
  const earK = earInset(F);
  d.ear.visible = earK > 0.01;
  d.ear.scale.setScalar(Math.max(0.01, earK * (1 + 0.035 * Math.sin(F * 0.35))));
  d.ear.rotation.z = 0.03 * Math.sin(F * 0.11);
  (d.earGlow.material as THREE.MeshBasicMaterial).color.setScalar(0.92 + 0.16 * (0.5 + 0.5 * Math.sin(F * 0.35)));
  d.earArrow.visible = earK > 0.05;
  d.earArrow.scale.setScalar(Math.max(0.01, earK));
  d.earArrow.position.y = 1.5 + 0.09 * Math.sin(F * 0.3);
  const arrK = eyeArrows(F);
  d.arrows.visible = arrK > 0.01; d.arrows.scale.setScalar(Math.max(0.01, arrK));
  d.arrows.position.y = 0.05 * Math.sin(F * 0.22);
  d.dust.position.y = 0.05 * Math.sin(F * 0.021); d.dust.position.x = 0.06 * Math.sin(F * 0.013 + 2);
  d.shaftMat.opacity = 0.12 + 0.02 * Math.sin(F * 0.045);
  d.pendant.rotation.z = 0.012 * Math.sin(F * 0.05); d.pendant.rotation.x = 0.009 * Math.sin(F * 0.041);
  (d.lampGlow.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 + 0.18 * Math.sin(F * 0.6);
  const yarnK = F < 86 ? 0 : 1 - Math.exp(-(F - 86) / 26); // nudged at landing, rolls out decaying
  d.yarn.rotation.z = yarnK * 1.5;
  d.yarn.position.x = -1.55 - yarnK * 0.17;
  // cat contact pool follows paws, fades/shrinks with height (real silhouette does the rest)
  const heightK = THREE.MathUtils.clamp(1 - (p.pos[1] - 0.58) / 2.4, 0.25, 1);
  d.catPool.position.set(p.pos[0], 0.03, p.pos[2] + 0.05);
  d.catPool.scale.set(heightK, 1, heightK);
  (d.catPool.material as THREE.MeshBasicMaterial).opacity = 0.17 * heightK;
  invalidate();
  return null;
};

export const KucingJatuh: React.FC = () => {
  const F = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#e9dcc2" }}>
      <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 54, near: 0.05, far: 2500 }}>
        <Inner />
      </ThreeCanvas>
      <AbsoluteFill style={{ background:
        "linear-gradient(180deg, rgba(255,190,110,0.08) 0%, rgba(0,0,0,0) 36%, rgba(26,56,80,0.11) 100%)",
        pointerEvents: "none" }} />
      <AbsoluteFill style={{ background:
        "radial-gradient(ellipse 88% 78% at 50% 46%, rgba(0,0,0,0) 62%, rgba(36,22,10,0.3) 100%)",
        pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#fff6e0", opacity: flashOpacity(F), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
