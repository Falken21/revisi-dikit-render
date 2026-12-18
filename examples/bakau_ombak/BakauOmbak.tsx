// Bakau Ombak · Gen3D Bagian 1 (kit kartu Segment Zero, dunia low-poly
// dicat pola Setau Kita: SATU panggung persisten pantai bakau+desa+laut,
// kamera menjelajahinya). Tanpa subtitle/watermark/CTA. Kit tidak diubah.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { applySiteLight } from "../../kit/character/paint";
import { roundedBox, texBase, texturesReady } from "../../kit/materials";
import { mountLights, skyUrls, haloTex } from "../pirate_ship/lights";
import { contactShadow } from "../../kit/light";
import { genPlaque, loadGenLogo } from "../gen_logo";
import { BOARDS, FRAMES, HEIGHT, SUN_DIR, WIDTH, cinemaCam, clampRange, seg, shotAt } from "./layout";
import { HAMMER, KID1, KID2, PLANTER, PLANTER2, hammerPose, kidPose, planter2Pose,
  planterPose, squashOf, type CastMember } from "./acting";
import type { Pose3 } from "../../kit/character/skeleton";

const std = (color: string, rough = 0.85, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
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
  mesh(g, roundedBox(w, h, d, Math.min(0.05, Math.min(w, h, d) * 0.3)), mat, x, y, z, 0, ry, rz);
const cyl = (g: THREE.Group, r0: number, r1: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, rz = 0, rx = 0) =>
  mesh(g, new THREE.CylinderGeometry(r0, r1, h, 14), mat, x, y, z, rx, 0, rz);
const ball = (g: THREE.Group, r: number, mat: THREE.Material, x: number, y: number, z: number, sy = 1) => {
  const m = mesh(g, new THREE.SphereGeometry(r, 16, 11), mat, x, y, z); m.scale.y = sy; return m;
};
const plane = (g: THREE.Group, w: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, ry = 0, rx = 0) => {
  const m = mesh(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, 0);
  m.castShadow = false; return m;
};
const tube = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) => {
  const d = b.clone().sub(a), len = Math.max(0.001, d.length());
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 10), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
// pseudo-random deterministik
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const boardTex = (text: string, bg: string) => canvasTex(1400, 360, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(10, 10, 1380, 340, 46); x.fill();
  x.lineWidth = 16; x.strokeStyle = "#ffffff"; x.stroke();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  let size = 168;
  x.font = `900 ${size}px Arial, sans-serif`;
  while (x.measureText(text).width > 1280 && size > 60) { size -= 8; x.font = `900 ${size}px Arial, sans-serif`; }
  x.fillText(text, 700, 188);
});
const mudTex = () => {
  const t = canvasTex(1024, 512, (x) => {
    x.fillStyle = "#6e5136"; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 2600; i++) {
      x.fillStyle = `rgba(${80 + (i * 37) % 60},${58 + (i * 53) % 42},${34 + (i * 29) % 26},.5)`;
      x.beginPath(); x.ellipse((i * 173) % 1024, (i * 269) % 512, 14 + (i % 5) * 7, 5 + (i % 3) * 3, i, 0, 7); x.fill();
    }
    for (let i = 0; i < 46; i++) { // genangan berkilau
      x.fillStyle = "rgba(168,216,240,.4)";
      x.beginPath(); x.ellipse((i * 211) % 1024, (i * 157) % 512, 34 + (i % 4) * 16, 8 + (i % 3) * 4, 0, 0, 7); x.fill();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2); return t;
};
const seaTex = () => {
  const t = canvasTex(1024, 512, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#1e7fa8"); gr.addColorStop(0.55, "#2a9ec4"); gr.addColorStop(1, "#57c4d8");
    x.fillStyle = gr; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 300; i++) { // goresan cat ombak
      x.strokeStyle = i % 4 ? "rgba(255,255,255,.34)" : "rgba(16,90,130,.4)";
      x.lineWidth = 3 + (i % 3) * 2; x.beginPath();
      const px = (i * 197) % 1024, py = (i * 131) % 512;
      x.moveTo(px, py); x.quadraticCurveTo(px + 26, py - 7, px + 54, py); x.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 3); return t;
};

type Dyn = {
  crowns: THREE.InstancedMesh; crownBase: { x: number; y: number; z: number; s: number; ph: number }[];
  seedStem: THREE.InstancedMesh; seedLeaf: THREE.InstancedMesh;
  seedBase: { x: number; z: number; s: number; order: number }[];
  wave: THREE.Group; waveMat: THREE.MeshStandardMaterial; crestMat: THREE.MeshStandardMaterial;
  foamBands: THREE.Mesh[];
  bursts: { sp: THREE.Sprite; at: number; vx: number; vy: number; vz: number; ox: number; oy: number; oz: number }[];
  fish: THREE.Group[]; crabs: THREE.Group[]; birds: THREE.Group[]; clouds: THREE.Group;
  boats: THREE.Group[]; palms: THREE.Group[]; clothes: THREE.Group;
  boards: THREE.Group[]; haha: THREE.Group; chunk: THREE.Mesh;
  hammerProp: THREE.Group; stakeDust: THREE.Sprite[];
};

function buildWorld(logoTex: THREE.Texture): { group: THREE.Group; dyn: Dyn } {
  const g = new THREE.Group();
  // ---- laut (z < -1.3), lumpur (-1.6..2.3), desa (z > 3) ----
  const sea = plane(g, 64, 30, new THREE.MeshStandardMaterial({ map: seaTex(), roughness: 0.32,
    emissive: "#ffffff", emissiveMap: seaTex(), emissiveIntensity: 0.1 }), 0, 0.02, -16.2, 0, -Math.PI / 2);
  sea.receiveShadow = false;
  const mud = plane(g, 64, 5.6, new THREE.MeshStandardMaterial({ map: mudTex(), roughness: 0.62 }),
    0, 0.0, 0.55, 0, -Math.PI / 2);
  mud.receiveShadow = true;
  const shore = box(g, 64, 0.5, 3.4, std("#7a9a52", 0.95), 0, 0.05, 4.1); // tanah desa
  shore.castShadow = false;
  const bank = box(g, 64, 0.62, 0.85, std("#7d5a38", 0.92), 0, 0.16, 2.42); // tebing terkikis
  bank.rotation.x = 0.22; bank.castShadow = false;
  // gumpalan tanah yang runtuh shot 3
  const chunk = box(g, 0.85, 0.5, 0.6, std("#6e4f2e", 0.95), 2.45, 0.42, 2.28, 0.3);
  ball(g, 0.3, std("#5d8a44", 0.9), 2.45, 0.72, 2.28, 0.5).castShadow = false;
  // parit air di lumpur (yang dilompati)
  const ditch = plane(g, 7.5, 0.85, new THREE.MeshStandardMaterial({ color: "#3d9ec4", roughness: 0.18,
    transparent: true, opacity: 0.88 }), 2.3, 0.035, 2.05, 0, -Math.PI / 2);
  ditch.receiveShadow = true;

  // ---- bakau dewasa instancing: batang + tajuk + akar tunjang ----
  type Tree = { x: number; z: number; s: number };
  const trees: Tree[] = [];
  let ti = 0;
  for (const rz of [-0.4, 0.55, 1.45]) {
    for (let x = -10.5; x <= 10.5; x += 1.12) {
      ti++;
      const jx = x + (rnd(ti) - 0.5) * 0.55, jz = rz + (rnd(ti + 40) - 0.5) * 0.4;
      if (Math.abs(jx) < 2.45 && jz > 0.15) continue;      // lahan tanam bersih
      if (Math.abs(jx + 2.5) < 0.7 && jz > 1.1) continue;  // titian C
      if (Math.abs(jx - 2.3) < 0.85 && jz > 0.9) continue; // koridor lompat
      if (Math.abs(jx + 1.7) < 0.85 && jz > 0.9) continue; // koridor terpeleset
      trees.push({ x: jx, z: jz, s: 0.72 + rnd(ti + 80) * 0.42 });
    }
  }
  // foreground tajuk besar tepi frame (lewat kamera shot 1/8)
  trees.push({ x: -5.2, z: -3.2, s: 1.18 }, { x: 5.5, z: -3.4, s: 1.12 },
    { x: -7.0, z: -2.0, s: 1.05 }, { x: 7.4, z: -1.8, s: 1.02 });
  const dummy = new THREE.Object3D();
  const trunkIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.105, 1.85, 10), std("#5d4630", 0.92), trees.length);
  const rootIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.036, 0.72, 7), std("#4e3a28", 0.95), trees.length * 5);
  const crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 14, 10),
    new THREE.MeshStandardMaterial({ roughness: 0.82 }), trees.length * 3);
  trunkIM.castShadow = rootIM.castShadow = crowns.castShadow = true;
  crowns.receiveShadow = true;
  const crownBase: Dyn["crownBase"] = [];
  const greens = ["#1f7a3d", "#2a9e4e", "#176332", "#35b57c"].map((c) => new THREE.Color(c));
  trees.forEach((t, i) => {
    dummy.position.set(t.x, 0.92 * t.s + 0.08, t.z);
    dummy.scale.setScalar(t.s); dummy.rotation.set(0, rnd(i) * 3, (rnd(i + 9) - 0.5) * 0.09);
    dummy.updateMatrix(); trunkIM.setMatrixAt(i, dummy.matrix);
    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2 + rnd(i * 5 + r) * 0.5;
      dummy.position.set(t.x + Math.cos(a) * 0.3 * t.s, 0.3 * t.s, t.z + Math.sin(a) * 0.3 * t.s);
      dummy.rotation.set(Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72);
      dummy.scale.setScalar(t.s); dummy.updateMatrix();
      rootIM.setMatrixAt(i * 5 + r, dummy.matrix);
    }
    for (let c = 0; c < 3; c++) {
      const cx = t.x + (c - 1) * 0.36 * t.s, cy = (2.05 + (c === 1 ? 0.38 : 0)) * t.s + 0.22,
        cz = t.z + ((c * 7) % 3 - 1) * 0.22 * t.s, cs = t.s * (c === 1 ? 1.12 : 0.88);
      crownBase.push({ x: cx, y: cy, z: cz, s: cs, ph: i * 1.37 + c * 2.1 });
      dummy.position.set(cx, cy, cz); dummy.rotation.set(0, 0, 0);
      dummy.scale.set(cs, cs * 0.78, cs); dummy.updateMatrix();
      crowns.setMatrixAt(i * 3 + c, dummy.matrix);
      crowns.setColorAt(i * 3 + c, greens[(i + c) % 4]);
    }
  });
  g.add(trunkIM, rootIM, crowns);

  // ---- bibit instancing (pop berlipat shot 4-5) ----
  const seedBase: Dyn["seedBase"] = [];
  let si = 0;
  for (const rz of [-1.05, -0.68, -0.31, 0.06, 0.43]) {
    for (let x = -8.4; x <= 8.4; x += 0.44) {
      si++;
      seedBase.push({ x: x + (rnd(si + 200) - 0.5) * 0.2, z: rz + (rnd(si + 260) - 0.5) * 0.16,
        s: 0.8 + rnd(si + 320) * 0.55, order: rnd(si + 400) });
    }
  }
  const seedStem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.026, 0.3, 6), std("#5d6e34", 0.85), seedBase.length);
  const seedLeaf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 10, 7),
    new THREE.MeshStandardMaterial({ roughness: 0.8 }), seedBase.length);
  seedLeaf.castShadow = true;
  seedBase.forEach((sd, i) => seedLeaf.setColorAt(i, greens[i % 4]));
  g.add(seedStem, seedLeaf);

  // ---- desa: rumah panggung, titian, perahu, jemuran, plakat Gen ----
  const wallCols = ["#f2d492", "#a8d8f0", "#f6b8c8", "#b8e6c8", "#fde8c8"];
  const roofCols = ["#b84a2e", "#8a5a2e", "#a83a3a", "#7d4a26", "#c96a32"];
  const house = (hx: number, hz: number, s: number, i: number) => {
    const h = new THREE.Group(); h.position.set(hx, 0.28, hz); h.scale.setScalar(s); g.add(h);
    for (const [px, pz] of [[-0.75, -0.5], [0.75, -0.5], [-0.75, 0.5], [0.75, 0.5]] as const)
      cyl(h, 0.06, 0.07, 0.95, std("#5d4630", 0.92), px, 0.48, pz);
    box(h, 1.95, 0.12, 1.35, std("#8a6a44", 0.88), 0, 0.98, 0);
    box(h, 1.75, 1.05, 1.15, std(wallCols[i % 5], 0.85), 0, 1.56, 0);
    const roof = mesh(h, new THREE.ConeGeometry(1.55, 0.85, 4), std(roofCols[i % 5], 0.88), 0, 2.5, 0, 0, Math.PI / 4);
    roof.scale.set(1.08, 1, 0.82);
    box(h, 0.42, 0.78, 0.06, std("#5d3a22", 0.85), -0.38, 1.42, -0.6);
    for (const wx of [0.32, 0.72]) {
      const win = plane(h, 0.34, 0.4, new THREE.MeshStandardMaterial({ color: "#ffe9a8",
        emissive: "#ffca66", emissiveIntensity: 0.55, roughness: 0.4 }), wx, 1.66, -0.585, Math.PI);
      win.castShadow = false;
      box(h, 0.4, 0.05, 0.05, std("#5d4630", 0.85), wx, 1.89, -0.59);
    }
    box(h, 0.5, 0.08, 0.4, std("#8a6a44", 0.88), -0.38, 0.86, -0.85); // tangga teras
    return h;
  };
  house(-5.6, 5.1, 1.05, 0); house(-2.9, 5.5, 0.92, 1); house(-0.2, 5.2, 1.12, 2);
  house(2.7, 5.5, 0.95, 3); house(5.5, 5.1, 1.05, 4); house(8.1, 5.6, 0.9, 1); house(-8.2, 5.6, 0.9, 3);
  // titian papan sepanjang pantai
  const walk = new THREE.Group(); g.add(walk);
  for (let x = -7.5; x <= 7.5; x += 0.52)
    box(walk, 0.48, 0.07, 0.95, std(x % 1.04 < 0.52 ? "#9a744c" : "#8a653e", 0.9), x, 0.32, 2.75);
  for (let x = -7.5; x <= 7.5; x += 1.56) for (const pz of [2.42, 3.08])
    cyl(walk, 0.045, 0.055, 0.36, std("#5d4630", 0.92), x, 0.15, pz);
  // plakat Gen in-world di tiang titian (set piece sopan)
  const post = new THREE.Group(); post.position.set(3.35, 0.34, 2.72); g.add(post);
  cyl(post, 0.045, 0.055, 1.5, std("#5d4630", 0.9), 0, 0.75, 0);
  const plaque = genPlaque(logoTex, 0.56); plaque.position.set(0, 1.62, 0); post.add(plaque);
  // jemuran
  const clothes = new THREE.Group(); clothes.position.set(-6.4, 0, 4.3); g.add(clothes);
  for (const px of [-1.1, 1.1]) cyl(clothes, 0.035, 0.045, 1.7, std("#5d4630", 0.9), px, 1.1, 0);
  tube(clothes, new THREE.Vector3(-1.1, 1.92, 0), new THREE.Vector3(1.1, 1.92, 0), 0.012, 0.012, std("#37414c", 0.7));
  ["#d63a2e", "#f2b92e", "#2fb3c9", "#f06ba8"].forEach((c, i) =>
    box(clothes, 0.44, 0.56, 0.03, std(c, 0.92), -0.78 + i * 0.52, 1.62, 0));
  // perahu nelayan di lumpur
  const boats: THREE.Group[] = [];
  const boat = (bx: number, bz: number, ry: number, col: string) => {
    const b = new THREE.Group(); b.position.set(bx, 0.16, bz); b.rotation.y = ry; g.add(b);
    const hull = box(b, 2.1, 0.42, 0.62, std(col, 0.7), 0, 0.12, 0);
    hull.scale.set(1, 1, 1);
    box(b, 1.9, 0.1, 0.5, std("#e8dcc2", 0.85), 0, 0.36, 0);
    const bow = mesh(b, new THREE.ConeGeometry(0.31, 0.7, 4), std(col, 0.7), 1.32, 0.14, 0, 0, 0, -Math.PI / 2);
    bow.scale.set(1, 1, 0.72);
    cyl(b, 0.03, 0.04, 1.15, std("#5d4630", 0.9), -0.2, 0.85, 0);
    ball(b, 0.2, std("#2f9e6e", 0.95), 0.45, 0.42, 0, 0.55); // jaring
    for (const cx of [-0.7, -0.35]) box(b, 0.3, 0.24, 0.34, std("#c98a3a", 0.85), cx, 0.48, 0);
    boats.push(b); return b;
  };
  boat(-4.9, -0.75, 0.5, "#1466a8"); boat(5.3, -0.6, -0.42, "#c22418"); boat(8.6, 0.4, 0.9, "#0e7a6e");
  // peti + ember di titian
  for (const [cx, col] of [[-5.9, "#d63a2e"], [-5.9, "#2f62c9"], [4.4, "#0e9a4e"]] as const)
    box(g, 0.44, 0.34, 0.44, std(col, 0.8), cx, col === "#2f62c9" ? 0.86 : 0.52, 2.78);
  cyl(g, 0.17, 0.13, 0.3, std("#f2b92e", 0.7), -1.15, 0.16, 1.35);
  // patok + palu properti (palu mengikuti tangan B di update)
  cyl(g, 0.045, 0.06, 0.62, std("#8a653e", 0.9), 1.28, 0.24, 0.62, 0.06);
  const hammerProp = new THREE.Group(); g.add(hammerProp);
  cyl(hammerProp, 0.028, 0.032, 0.52, std("#9a744c", 0.85), 0, 0.1, 0);
  box(hammerProp, 0.3, 0.13, 0.13, std("#6e4f2e", 0.8), 0, 0.4, 0);
  // bibit di tangan penanam (depan A/C)
  for (const [px, pz] of [[0.05, 0.42], [-1.45, 0.3]] as const) {
    cyl(g, 0.018, 0.028, 0.4, std("#3f7a34", 0.85), px, 0.2, pz);
    ball(g, 0.12, std("#2a9e4e", 0.82), px, 0.46, pz, 0.8);
  }
  // kelapa belakang desa + bukit + awan
  const palms: THREE.Group[] = [];
  for (let i = 0; i < 9; i++) {
    const px = -9 + i * 2.25 + (rnd(i + 500) - 0.5), pz = 7.4 + (i % 2) * 1.1;
    const p = new THREE.Group(); p.position.set(px, 0.28, pz); g.add(p);
    const trunk = cyl(p, 0.07, 0.12, 2.6, std("#7d6a4e", 0.92), 0.22, 1.3, 0, -0.16);
    trunk.castShadow = false;
    const crown = new THREE.Group(); crown.position.set(0.62, 2.68, 0); p.add(crown);
    for (let l = 0; l < 3; l++) {
      const leaf = ball(crown, 0.46, std(l ? "#2a8f4e" : "#35a85c", 0.85), (l - 1) * 0.42, l === 1 ? 0.3 : 0.05, (l % 2) * 0.24 - 0.12, 0.72);
      leaf.castShadow = false;
    }
    palms.push(crown);
  }
  const hill = (x: number, z: number, r: number, h: number, c: string) => {
    const m = mesh(g, new THREE.ConeGeometry(r, h, 7), std(c, 0.95), x, h / 2 - 0.3, z);
    m.castShadow = false; m.receiveShadow = false;
  };
  hill(-14, 30, 9, 5.0, "#9dc0e2"); hill(1, 33, 11, 6.0, "#8ab4dc"); hill(14, 30, 9, 4.6, "#a8c8e6");
  hill(-7, 19, 6, 3.2, "#7ab28a"); hill(9, 19, 6.5, 3.6, "#6ea87e");
  const clouds = new THREE.Group(); g.add(clouds);
  for (let i = 0; i < 7; i++) {
    const cx = -13 + i * 4.4, cy = 11.2 + (i % 3) * 1.0, cz = 14 + (i % 2) * 5;
    for (const [ox, oy, r] of [[0, 0, 1.15], [1.0, 0.18, 0.85], [-1.0, 0.12, 0.8]] as const) {
      const cl = ball(clouds, r, std("#ffffff", 1), cx + ox, cy + oy, cz, 0.45);
      cl.scale.x = 1.7; cl.castShadow = false; cl.receiveShadow = false;
    }
  }
  // ---- ombak: dinding crest + pita buih berjalan ----
  const wave = new THREE.Group(); g.add(wave);
  const waveMat = new THREE.MeshStandardMaterial({ color: "#1e8ab8", roughness: 0.25,
    transparent: true, opacity: 0.62, emissive: "#0e5a80", emissiveIntensity: 0.2 });
  const crestMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5,
    transparent: true, opacity: 0.96, emissive: "#ffffff", emissiveIntensity: 0.3 });
  const wall = box(wave, 15, 1.0, 0.5, waveMat, 0, 0.5, 0);
  wall.castShadow = false;
  const crest = cyl(wave, 0.17, 0.17, 15, crestMat, 0, 1.02, 0.12, 0, 0);
  crest.rotation.z = Math.PI / 2; crest.castShadow = false;
  for (let i = 0; i < 26; i++) {
    const fb = ball(wave, 0.07 + rnd(i + 600) * 0.07, crestMat, -7.2 + i * 0.58, 1.1 + rnd(i + 640) * 0.12, 0.28, 0.75);
    fb.castShadow = false;
  }
  const foamBands: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const band = plane(g, 26, 0.22, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true,
      opacity: 0.5, depthWrite: false }), 0, 0.055 + i * 0.004, -6 + i * 1.4, 0, -Math.PI / 2);
    band.receiveShadow = false; foamBands.push(band);
  }
  // semburan buih/lumpur (deterministik per frame)
  const bursts: Dyn["bursts"] = [];
  const mkBurst = (at: number, ox: number, oy: number, oz: number, n: number, col: string, spread: number, up: number) => {
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: col,
        transparent: true, opacity: 0, depthWrite: false }));
      sp.position.set(ox, oy, oz); g.add(sp);
      bursts.push({ sp, at: at + Math.floor(rnd(i + at) * 5), ox, oy, oz,
        vx: (rnd(i * 3 + at) - 0.5) * spread, vy: up * (0.55 + rnd(i * 5 + at) * 0.8),
        vz: (rnd(i * 7 + at) - 0.35) * spread * 0.7 });
    }
  };
  mkBurst(112, -1.5, 0.55, 2.1, 30, "#ffffff", 0.11, 0.085);   // ombak menghantam tebing
  mkBurst(104, -1.65, 0.16, 1.55, 14, "#7d5a38", 0.07, 0.055); // lumpur terpeleset
  mkBurst(372, 1.3, 0.5, 0.05, 34, "#ffffff", 0.12, 0.08);     // ombak pecah di batang
  mkBurst(182, 1.7, 0.14, 2.05, 12, "#a8d8f0", 0.06, 0.05);    // mendarat lompat
  mkBurst(168, 2.45, 0.3, 2.15, 12, "#8a6a44", 0.06, 0.045);   // tanah runtuh
  const stakeDust: THREE.Sprite[] = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#c8a878",
      transparent: true, opacity: 0, depthWrite: false }));
    sp.position.set(1.28, 0.42, 0.62); g.add(sp); stakeDust.push(sp);
  }
  // ---- ikan kecil di sela akar + kepiting lumpur ----
  const fish: THREE.Group[] = [];
  for (let i = 0; i < 14; i++) {
    const fg = new THREE.Group(); g.add(fg);
    const col = ["#f28c28", "#c8d8e2", "#f2b92e", "#7fc4d8"][i % 4];
    const body = ball(fg, 0.11, std(col, 0.45), 0, 0, 0, 0.72);
    body.scale.x = 1.9; body.castShadow = false;
    const tail = mesh(fg, new THREE.ConeGeometry(0.09, 0.16, 4), std(col, 0.5), -0.26, 0, 0, 0, 0, Math.PI / 2);
    tail.scale.z = 0.35; tail.castShadow = false;
    ball(fg, 0.028, std("#17130f", 0.4), 0.14, 0.035, 0.07).castShadow = false;
    fish.push(fg);
  }
  const crabs: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const cg = new THREE.Group(); g.add(cg);
    ball(cg, 0.11, std("#d63a2e", 0.6), 0, 0.07, 0, 0.55);
    for (const sgn of [-1, 1]) {
      ball(cg, 0.055, std("#c22418", 0.6), sgn * 0.16, 0.1, 0.08);
      for (let l = 0; l < 3; l++) tube(cg, new THREE.Vector3(sgn * 0.08, 0.05, -0.04 + l * 0.05),
        new THREE.Vector3(sgn * 0.2, 0.01, -0.08 + l * 0.07), 0.014, 0.01, std("#a32418", 0.65));
    }
    crabs.push(cg);
  }
  const birds: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const b = new THREE.Group(); g.add(b);
    for (const sgn of [-1, 1]) {
      const wing = box(b, 0.34, 0.025, 0.11, std("#2c3e50", 0.9), sgn * 0.17, 0, 0);
      wing.rotation.z = sgn * 0.5; wing.castShadow = false;
    }
    birds.push(b);
  }
  // ---- papan klaim pop + balon HAHA ----
  const boards = BOARDS.map((bd) => {
    const bg2 = new THREE.Group(); bg2.position.set(...bd.pos); g.add(bg2);
    const w = Math.min(bd.w ?? 1.85, 1.25 + bd.text.length * 0.062);
    plane(bg2, w, w * 0.257, new THREE.MeshBasicMaterial({ map: boardTex(bd.text, bd.bg),
      transparent: true, toneMapped: false, side: THREE.DoubleSide }), 0, 0, 0, Math.PI);
    bg2.visible = false;
    return bg2;
  });
  const haha = new THREE.Group(); haha.position.set(0.7, 2.55, 2.7); g.add(haha);
  plane(haha, 1.15, 0.5, new THREE.MeshBasicMaterial({ map: boardTex("HAHA!", "#f2b92e"),
    transparent: true, toneMapped: false, side: THREE.DoubleSide }), 0, 0, 0, Math.PI);
  haha.visible = false;
  contactShadow(g, 0.05, 0.045, 0.9, 0.5, 0.38, 0.4);
  contactShadow(g, 1.55, 0.045, 0.95, 0.5, 0.38, 0.4);
  return { group: g, dyn: { crowns, crownBase, seedStem, seedLeaf, seedBase, wave, waveMat,
    crestMat, foamBands, bursts, fish, crabs, birds, clouds, boats, palms, clothes, boards,
    haha, chunk, hammerProp, stakeDust } };
}

function addCharacter(chars: THREE.Group, cast: CastMember, pose: Pose3, env: Env,
  squash = 1, hairLag = 0): THREE.Group {
  const g = buildCharacter(pose, cast.style, env);
  g.traverse((o) => {
    const mm = o as THREE.Mesh;
    if (!mm.isMesh) return;
    const mat = mm.material as THREE.Material;
    mm.castShadow = !(mat.transparent && mat instanceof THREE.MeshBasicMaterial);
    mat.shadowSide = THREE.DoubleSide;
    mm.receiveShadow = false;
  });
  const fx = (pose.footR.p[0] + pose.footL.p[0]) / 2, fz = (pose.footR.p[2] + pose.footL.p[2]) / 2;
  const contact = contactShadow(g, fx, pose.footR.p[1] + 0.04, fz - 0.04, 0.44, 0.34, 0.45);
  contact.renderOrder = 2;
  const jt = g.userData.joints as import("../../kit/character/skeleton").Joints;
  const pantMat = std(cast.pants, 0.88);
  const shoeMat = new THREE.MeshPhysicalMaterial({ color: cast.shoes, roughness: 0.38,
    clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.9 });
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) => {
    tube(g, a, b, r0, r1, mat);
    const j = new THREE.Mesh(new THREE.SphereGeometry(r1, 14, 10), mat);
    j.position.copy(b); j.castShadow = true; g.add(j);
  };
  limb(jt.hipR, jt.kneeR, 0.108, 0.084, pantMat); limb(jt.kneeR, jt.ankleR, 0.078, 0.056, pantMat);
  limb(jt.hipL, jt.kneeL, 0.108, 0.084, pantMat); limb(jt.kneeL, jt.ankleL, 0.078, 0.056, pantMat);
  for (const [ankle, toe] of [[jt.ankleR, jt.toeR], [jt.ankleL, jt.toeL]] as const) {
    const dir = toe.clone().sub(ankle); dir.y = Math.min(dir.y, 0.02);
    const yaw = Math.atan2(dir.x, dir.z);
    const shoe = new THREE.Group();
    shoe.position.copy(ankle).addScaledVector(dir.clone().setY(0).normalize(), 0.09);
    shoe.position.y = Math.max(0.052, ankle.y - 0.01);
    shoe.rotation.y = yaw; shoe.rotation.x = THREE.MathUtils.clamp(-dir.y * 1.6, -0.5, 0.5);
    const sole = new THREE.Mesh(roundedBox(0.175, 0.05, 0.43, 0.022), std("#17130f", 0.6));
    sole.position.y = -0.032; sole.castShadow = true; shoe.add(sole);
    const upper = new THREE.Mesh(roundedBox(0.165, 0.115, 0.4, 0.045), shoeMat);
    upper.position.set(0, 0.018, 0.01); upper.castShadow = true; shoe.add(upper);
    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 16, 12), shoeMat);
    toeCap.scale.set(1.12, 0.8, 1.4); toeCap.position.set(0, 0.008, 0.195); toeCap.castShadow = true; shoe.add(toeCap);
    g.add(shoe);
  }
  const sq = clampRange(squash, 0.86, 1.12);
  g.scale.set(1 + (1 - sq) * 0.38, sq, 1 + (1 - sq) * 0.22);
  const hairCol = (cast.style.hair as { color?: string } | undefined)?.color ?? "#26221f";
  if (!cast.style.hat) {
    const tuft = new THREE.Group();
    tuft.position.copy(jt.head).add(new THREE.Vector3(hairLag * 0.35, 0.44, -0.06 - hairLag * 0.2));
    tuft.rotation.z = hairLag * 1.5; tuft.rotation.x = -hairLag * 0.8;
    for (let i = 0; i < 3; i++) {
      const lock = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 10), std(hairCol, 0.72));
      lock.scale.z = 0.45;
      lock.position.set((i - 1) * 0.13, 0.05, (i % 2) * 0.04 - 0.02);
      lock.rotation.z = (i - 1) * 0.38 + hairLag * (1.2 + i * 0.35);
      lock.rotation.x = -0.35;
      lock.castShadow = true; tuft.add(lock);
    }
    g.add(tuft);
  }
  chars.add(g);
  return g;
}

const popScale = (F: number, a: number, b: number) => {
  if (F < a || F > b) return 0;
  const inn = clampRange((F - a) / 9, 0, 1);
  const out = clampRange((b - F) / 7, 0, 1);
  const k = Math.min(inn, out);
  return Math.max(0.001, k * (1 + 0.22 * Math.sin(Math.min(1, inn) * Math.PI) * (inn < 1 ? 1 : 0)));
};

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.08; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#a8d8f0");
    scene.fog = new THREE.Fog("#bfe0f2", 18, 55);
    const L = mountLights(scene, gl);
    scene.add(new THREE.HemisphereLight("#e8f4fc", "#5d7a52", 0.5));
    const logo = loadGenLogo(staticFile("logo-gen.png"));
    const world = buildWorld(logo.tex); scene.add(world.group);
    const chars = new THREE.Group(); chars.scale.setScalar(0.5); scene.add(chars);
    return { L, chars, dyn: world.dyn,
      load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); await logo.ready; } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = cinemaCam(F);
  cam.position.set(...s.pos);
  cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.rotation.z += THREE.MathUtils.degToRad(s.roll);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  W.L.blend("afternoon", "afternoon", 0);
  scene.background = new THREE.Color("#a8d8f0");
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set("#fff0d8"); W.L.light.sun.intensity = 2.7;
  W.L.light.sun.shadow.radius = 3.4;
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.85;
  scene.environmentIntensity = 0.5;
  scene.fog = new THREE.Fog("#bfe0f2", 18, 55);
  W.L.light.fit(cam, 14, 8); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  const d = W.dyn;
  const shot = shotAt(F);
  const dummy = new THREE.Object3D();
  // tajuk bakau bergoyang angin laut
  d.crownBase.forEach((c, i) => {
    dummy.position.set(c.x + 0.035 * Math.sin(F * 0.05 + c.ph), c.y + 0.015 * Math.sin(F * 0.07 + c.ph * 1.3), c.z);
    dummy.rotation.set(0, 0, 0.02 * Math.sin(F * 0.045 + c.ph));
    dummy.scale.set(c.s, c.s * 0.78, c.s); dummy.updateMatrix();
    d.crowns.setMatrixAt(i, dummy.matrix);
  });
  d.crowns.instanceMatrix.needsUpdate = true;
  // bibit pop berlipat mulai shot 4 (ribuan bibit diperlihatkan)
  const grow = seg(F, 222, 302);
  d.seedBase.forEach((sd, i) => {
    const k = clampRange((grow - sd.order * 0.82) / 0.18, 0, 1);
    const sc = sd.s * k * (1 + 0.3 * Math.sin(k * Math.PI));
    dummy.rotation.set(0, sd.order * 6, 0);
    dummy.position.set(sd.x, 0.15 * sc, sd.z);
    dummy.scale.set(Math.max(0.001, sc), Math.max(0.001, sc), Math.max(0.001, sc));
    dummy.updateMatrix(); d.seedStem.setMatrixAt(i, dummy.matrix);
    dummy.position.set(sd.x, 0.34 * sc, sd.z);
    dummy.scale.set(Math.max(0.001, sc), Math.max(0.001, sc * 0.8), Math.max(0.001, sc));
    dummy.updateMatrix(); d.seedLeaf.setMatrixAt(i, dummy.matrix);
  });
  d.seedStem.instanceMatrix.needsUpdate = true;
  d.seedLeaf.instanceMatrix.needsUpdate = true;
  // ombak: besar menghantam shot 2, pecah di batang shot 6, jinak lainnya
  let wz = -7.5, wh = 0.35, wop = 0.55;
  if (shot === 1) { wz = -7.6 + 2.0 * seg(F, 0, 66); wh = 0.45; wop = 0.5; }
  else if (shot === 2) {
    const k = seg(F, 66, 112);
    wz = -4.6 + 6.25 * k; wh = 0.55 + 0.72 * Math.sin(Math.min(1, k * 1.15) * Math.PI * 0.62);
    wop = F > 118 ? 0.8 - 0.5 * seg(F, 118, 132) : 0.82;
    if (F > 112) { wz = 1.65 - 0.7 * seg(F, 112, 132); wh = 1.18 - 0.78 * seg(F, 112, 132); }
  } else if (shot === 3) { wz = 0.6 - 3.4 * seg(F, 132, 198); wh = 0.4; wop = 0.55; }
  else if (shot === 6) {
    const k = seg(F, 330, 372);
    wz = -4.4 + 4.35 * k; wh = 0.45 + 0.55 * Math.sin(Math.min(1, k * 1.1) * Math.PI * 0.6);
    wop = F > 378 ? 0.78 - 0.45 * seg(F, 378, 396) : 0.8;
    if (F > 372) { wz = -0.05 - 0.5 * seg(F, 372, 396); wh = 0.92 - 0.58 * seg(F, 372, 396); }
  } else { wz = -5.6 + 1.1 * Math.sin(F * 0.02); wh = 0.38; wop = 0.5; }
  d.wave.position.set(0, 0, wz);
  d.wave.scale.set(1, wh, 1);
  d.waveMat.opacity = wop; d.crestMat.opacity = Math.min(1, wop + 0.1);
  d.foamBands.forEach((band, i) => {
    const cyc = ((F * 0.011 + i * 0.2) % 1);
    band.position.z = -7.2 + cyc * 6.4;
    (band.material as THREE.MeshBasicMaterial).opacity = 0.17 * Math.sin(cyc * Math.PI);
  });
  // semburan
  for (const b of d.bursts) {
    const age = F - b.at;
    if (age < 0 || age > 26) { b.sp.material.opacity = 0; continue; }
    const t = age;
    b.sp.position.set(b.ox + b.vx * t, Math.max(0.06, b.oy + b.vy * t - 0.0035 * t * t), b.oz + b.vz * t);
    b.sp.material.opacity = 0.55 * (1 - age / 26);
    b.sp.scale.setScalar(0.13 + age * 0.016);
  }
  // debu patok tiap hantaman palu (siklus 24, hantam di akhir siklus)
  const hitAge = (F - 198) % 24;
  d.stakeDust.forEach((sp, i) => {
    const age = hitAge - 21;
    if (shot < 4 || shot > 5 || age < 0 || age > 8) { sp.material.opacity = 0; return; }
    sp.position.set(1.28 + (i - 1.5) * 0.05 * age * 0.4, 0.42 + age * 0.03, 0.62);
    sp.material.opacity = 0.5 * (1 - age / 8);
    sp.scale.setScalar(0.16 + age * 0.05);
  });
  // tanah runtuh shot 3
  const fall = seg(F, 158, 182);
  d.chunk.position.set(2.45, 0.42 - 0.3 * fall, 2.28 - 0.42 * fall);
  d.chunk.rotation.set(0.7 * fall, 0.3, 0.4 * fall);
  // ikan berenang di sela akar, kepiting menyamping
  d.fish.forEach((fg, i) => {
    const dir = i % 2 ? 1 : -1;
    const fx = dir * (2.6 * Math.sin(F * 0.012 + i * 1.9)) + (i % 3 - 1) * 0.7;
    fg.position.set(fx, 0.1 + 0.025 * Math.sin(F * 0.16 + i * 2), -0.55 + (i % 4) * 0.3);
    fg.scale.setScalar(shot >= 7 ? 0.85 : shot === 6 ? 0.5 : 0.001);
    fg.rotation.y = dir * Math.cos(F * 0.012 + i * 1.9) > 0 ? 0 : Math.PI;
    fg.rotation.z = 0.14 * Math.sin(F * 0.5 + i * 2.4);
  });
  d.crabs.forEach((cg, i) => {
    cg.position.set(-3.4 + i * 2.1 + 0.5 * Math.sin(F * 0.03 + i * 2.2), 0.02, 1.15 + (i % 2) * 0.5);
    cg.rotation.y = 0.4 * Math.sin(F * 0.03 + i * 2.2);
  });
  d.boats.forEach((b, i) => { b.rotation.z = 0.02 * Math.sin(F * 0.06 + i * 2); b.position.y = 0.16 + 0.015 * Math.sin(F * 0.08 + i); });
  d.palms.forEach((p, i) => { p.rotation.z = 0.03 * Math.sin(F * 0.05 + i * 1.4); });
  d.clothes.rotation.z = 0.02 * Math.sin(F * 0.07);
  d.clouds.position.x = 0.8 * Math.sin(F * 0.004) + F * 0.0012;
  d.birds.forEach((b, i) => {
    const bx = -13 + ((F * 0.045 + i * 5.2) % 27);
    b.position.set(bx, 5.4 + i * 0.45 + 0.18 * Math.sin(F * 0.09 + i * 2), 6.5 + i * 0.8);
    b.rotation.y = -Math.PI / 2;
    b.children.forEach((wing, wi) => { wing.rotation.z = (wi ? 1 : -1) * (0.25 + 0.55 * Math.sin(F * 0.55 + i)); });
  });
  // papan pop menghadap kamera (yaw saja), utuh dalam frame
  d.boards.forEach((bg2, i) => {
    const bd = BOARDS[i];
    const sc = popScale(F, bd.a, bd.b);
    bg2.visible = sc > 0;
    if (sc > 0) {
      bg2.scale.setScalar(sc);
      bg2.rotation.y = Math.atan2(cam.position.x - bd.pos[0], cam.position.z - bd.pos[2]) + Math.PI;
      bg2.position.y = bd.pos[1] + 0.05 * Math.sin(F * 0.12 + i);
    }
  });
  const hahaSc = popScale(F, 404, 448);
  d.haha.visible = hahaSc > 0;
  if (hahaSc > 0) {
    d.haha.scale.setScalar(hahaSc * (1 + 0.06 * Math.sin(F * 0.5)));
    d.haha.rotation.y = Math.atan2(cam.position.x - 0.7, cam.position.z - 2.7) + Math.PI;
  }

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(-0.4, 0.65, -0.55).normalize();
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#23402e", shadowStrength: 0.22, shadowLength: 0.85, ground: 0.05 };
  const charList = [
    { cast: PLANTER, pose: planterPose(F), squash: squashOf(F, 1) },
    { cast: HAMMER, pose: hammerPose(F), squash: squashOf(F, 2) },
    { cast: PLANTER2, pose: planter2Pose(F), squash: squashOf(F, 3) },
    { cast: KID1, pose: kidPose(F, 0), squash: squashOf(F, 4) },
    { cast: KID2, pose: kidPose(F, 1), squash: squashOf(F, 5) },
  ];
  useLayoutEffect(() => {
    const gs = charList.map((c) => {
      const g = addCharacter(W.chars, c.cast, c.pose, env, c.squash, 0.06 * Math.sin(F * 0.3));
      if (c.cast.id === "pemalu") {
        // palu menempel tangan kanan kit (satuan D -> dunia), miring ikut ayunan
        const jt = g.userData.joints as import("../../kit/character/skeleton").Joints;
        d.hammerProp.visible = shot >= 4 && shot <= 6;
        d.hammerProp.position.set(jt.handR.x * 0.5, jt.handR.y * 0.5, jt.handR.z * 0.5);
        const cyc = ((F - 198) % 24) / 24;
        const swing = cyc < 0.62 ? seg(cyc * 24, 0, 15) : 1 - Math.pow((cyc - 0.62) / 0.38, 0.6);
        d.hammerProp.rotation.set(-0.5 - 0.9 * swing, 0, 0.25 * swing);
      }
      return g;
    });
    applySiteLight(W.chars, { color: "#fff2dc", ambient: "#cfe4f2", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const BakauOmbak: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#a8d8f0" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 54, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill style={{ background:
      "linear-gradient(180deg, rgba(90,160,220,0.10) 0%, rgba(0,0,0,0) 36%, rgba(255,190,90,0.06) 80%, rgba(24,60,40,0.14) 100%)",
      pointerEvents: "none" }} />
    <AbsoluteFill style={{ background:
      "radial-gradient(ellipse 88% 78% at 50% 46%, rgba(0,0,0,0) 62%, rgba(20,44,34,0.30) 100%)",
      pointerEvents: "none" }} />
  </AbsoluteFill>
);
export { FRAMES };
