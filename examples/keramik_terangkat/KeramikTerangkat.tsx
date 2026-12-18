// Keramik Terangkat · Gen3D Bagian 1: satu dunia persisten ruang tamu +
// potongan lantai. Tanpa subtitle/watermark/CTA. Kit tidak diubah.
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
import { KID, OWNER, WIFE, kidPose, ownerPose, squashOf, wifePose, type CastMember } from "./acting";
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
  tentL: THREE.Group; tentR: THREE.Group; loose: THREE.Group;
  arrows: THREE.Group[]; heat: THREE.Sprite[]; dust: { sp: THREE.Sprite; at: number; vx: number; vy: number; vz: number; ox: number; oy: number; oz: number }[];
  boards: THREE.Group[]; sunPatch: THREE.Mesh; gapTiles: THREE.Mesh[];
  crack: THREE.Group; plant: THREE.Group; clockHand: THREE.Mesh; fan: THREE.Group;
  cat: THREE.Group;
};
const tileTex = (base: string, line: string) => {
  const t = canvasTex(512, 512, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = `rgba(255,255,255,${0.03 + (i % 5) * 0.012})`;
      x.beginPath(); x.ellipse((i * 173) % 512, (i * 269) % 512, 22 + (i % 4) * 12, 7 + (i % 3) * 4, i, 0, 7); x.fill();
    }
    x.strokeStyle = line; x.lineWidth = 5;
    x.beginPath(); x.moveTo(40, 470); x.bezierCurveTo(180, 330, 300, 380, 470, 60); x.stroke();
    x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(20, 420); x.bezierCurveTo(200, 300, 330, 340, 500, 20); x.stroke();
  });
  return t;
};
const soilTex = () => canvasTex(1024, 256, (x) => {
  x.fillStyle = "#6e4f2e"; x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1600; i++) {
    x.fillStyle = `rgba(${90 + (i * 37) % 70},${62 + (i * 53) % 44},${34 + (i * 29) % 26},.55)`;
    x.beginPath(); x.ellipse((i * 173) % 1024, (i * 269) % 256, 12 + (i % 5) * 6, 4 + (i % 3) * 3, i, 0, 7); x.fill();
  }
  for (let i = 0; i < 90; i++) { x.fillStyle = "rgba(210,190,160,.7)"; x.beginPath(); x.arc((i * 211) % 1024, (i * 157) % 256, 2 + (i % 3), 0, 7); x.fill(); }
});
const wallTex = () => {
  const t = canvasTex(1024, 512, (x) => {
    x.fillStyle = "#f6e8d2"; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 500; i++) {
      x.fillStyle = `rgba(220,190,150,${0.05 + (i % 4) * 0.02})`;
      x.beginPath(); x.ellipse((i * 197) % 1024, (i * 131) % 512, 30, 9, i, 0, 7); x.fill();
    }
    x.fillStyle = "rgba(180,140,95,.16)";
    for (let px = 0; px < 1024; px += 128) x.fillRect(px, 0, 3, 512);
  });
  t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
};

function buildWorld(logoTex: THREE.Texture): { group: THREE.Group; dyn: Dyn } {
  const g = new THREE.Group();
  const FLOOR_Y = 0.62;
  // ---- potongan lantai: tanah / beton / adukan (muka depan z=-0.55) ----
  const soil = box(g, 15, 2.32, 4.6, new THREE.MeshStandardMaterial({ map: soilTex(), roughness: 0.95 }), 0, -0.85, 1.75);
  soil.castShadow = false;
  box(g, 15, 0.16, 4.6, std("#9aa0a4", 0.9), 0, 0.39, 1.75).castShadow = false;      // beton
  box(g, 15, 0.13, 4.6, std("#c8b490", 0.95), 0, 0.535, 1.75).castShadow = false;    // adukan
  // rongga kopong di bawah keramik tengah (gelap, terlihat di potongan)
  box(g, 1.7, 0.1, 0.06, std("#2c2016", 1), 0, 0.55, -0.57).castShadow = false;
  // label lapisan kecil di muka potongan
  const layerLabel = (text: string, y: number, bg: string) => {
    const p = plane(g, 1.05, 0.2, new THREE.MeshBasicMaterial({ map: boardTex(text, bg), transparent: true, toneMapped: false }), -3.35, y, -0.58, Math.PI);
    p.castShadow = false;
  };
  layerLabel("KERAMIK", 0.68, "#1466a8"); layerLabel("ADUKAN", 0.535, "#8a5a2e");
  layerLabel("BETON", 0.39, "#5d6a72"); layerLabel("TANAH", 0.08, "#6e4f2e");
  // ---- keramik grid: 9 x 4, tengah jadi tenda ----
  const tileMatA = new THREE.MeshStandardMaterial({ map: tileTex("#e8e2d4", "rgba(150,130,100,.5)"), roughness: 0.32 });
  const tileMatB = new THREE.MeshStandardMaterial({ map: tileTex("#dfe8e2", "rgba(110,140,130,.45)"), roughness: 0.32 });
  const gapTiles: THREE.Mesh[] = [];
  for (let ix = -4; ix <= 4; ix++) for (let iz = 0; iz < 4; iz++) {
    const x = ix * 1.02, z = 0.15 + iz * 1.02;
    if (iz === 1 && (ix === -1 || ix === 0 || ix === 1)) continue; // zona tenda
    const t = box(g, 0.97, 0.07, 0.97, (ix + iz) % 2 ? tileMatA : tileMatB, x, FLOOR_Y, z);
    t.castShadow = false;
    if (iz === 1 && Math.abs(ix) === 2) gapTiles.push(t);
  }
  // tenda keramik: dua lembar miring bertemu di tengah + satu lepas
  const tentL = new THREE.Group(); tentL.position.set(-1.02, FLOOR_Y, 1.17); g.add(tentL);
  const tl = box(tentL, 1.5, 0.07, 0.97, new THREE.MeshStandardMaterial({ map: tileTex("#e0b490", "rgba(140,80,40,.55)"), roughness: 0.4 }), 0.72, 0, 0); tl.castShadow = true;
  const tentR = new THREE.Group(); tentR.position.set(1.02, FLOOR_Y, 1.17); g.add(tentR);
  const tr = box(tentR, 1.5, 0.07, 0.97, new THREE.MeshStandardMaterial({ map: tileTex("#d8a878", "rgba(140,80,40,.55)"), roughness: 0.4 }), -0.72, 0, 0); tr.castShadow = true;
  const loose = new THREE.Group(); loose.position.set(0, FLOOR_Y + 0.05, 2.19); g.add(loose);
  box(loose, 0.97, 0.07, 0.97, tileMatA, 0, 0, 0);
  // retak nat: garis gelap zigzag di lantai
  const crack = new THREE.Group(); g.add(crack);
  let cx = -2.4, cz = 0.7;
  for (let i = 0; i < 9; i++) {
    const nx = cx + 0.55, nz = cz + (i % 2 ? 0.22 : -0.18);
    tube(crack, new THREE.Vector3(cx, FLOOR_Y + 0.045, cz), new THREE.Vector3(nx, FLOOR_Y + 0.045, nz), 0.016, 0.016, std("#3a2c1e", 1));
    cx = nx; cz = nz;
  }
  crack.visible = false;
  // ---- dinding belakang + jendela matahari + pintu ----
  const wall = plane(g, 15, 5.6, new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.92 }), 0, FLOOR_Y + 2.8, 4.05, Math.PI);
  wall.receiveShadow = true;
  box(g, 15, 0.22, 0.14, std("#8a653e", 0.85), 0, FLOOR_Y + 0.11, 3.98).castShadow = false;
  // jendela kanan dengan cahaya
  const win = new THREE.Group(); win.position.set(3.1, FLOOR_Y + 2.55, 3.97); g.add(win);
  box(win, 2.3, 2.5, 0.12, std("#7d5a38", 0.85), 0, 0, 0);
  const glass = plane(win, 2.0, 2.2, new THREE.MeshBasicMaterial({ color: "#ffe9b0", toneMapped: false }), 0, 0, -0.08, Math.PI);
  glass.castShadow = false;
  box(win, 0.09, 2.2, 0.06, std("#7d5a38", 0.85), 0, 0, -0.1);
  box(win, 2.0, 0.09, 0.06, std("#7d5a38", 0.85), 0, 0, -0.1);
  for (const sgn of [-1, 1]) box(win, 0.42, 2.45, 0.08, std("#d66a4a", 0.92), sgn * 1.32, 0, -0.12);
  ball(win, 0.34, new THREE.MeshBasicMaterial({ color: "#fff3c0", toneMapped: false }), 0.45, 0.55, -0.12).castShadow = false;
  // berkas matahari ke lantai
  const sunPatch = plane(g, 3.4, 2.2, new THREE.MeshBasicMaterial({ color: "#ffd98a", transparent: true, opacity: 0.34, depthWrite: false }), 1.7, FLOOR_Y + 0.06, 2.2, 0, -Math.PI / 2);
  sunPatch.rotation.z = 0.5; sunPatch.receiveShadow = false;
  // pintu kiri
  const door = new THREE.Group(); door.position.set(-3.7, FLOOR_Y, 3.97); g.add(door);
  box(door, 1.25, 2.9, 0.14, std("#6e4a2c", 0.85), 0, 1.45, 0);
  box(door, 1.0, 2.62, 0.08, std("#8a5f36", 0.85), 0, 1.38, -0.06);
  ball(door, 0.07, std("#d8a838", 0.35, 0.7), 0.38, 1.35, -0.14);
  // plakat Gen di dinding
  const plaque = genPlaque(logoTex, 0.62); plaque.position.set(-1.15, FLOOR_Y + 3.35, 3.9); g.add(plaque);
  // jam dinding
  const clock = new THREE.Group(); clock.position.set(0.55, FLOOR_Y + 3.5, 3.93); g.add(clock);
  const rim = cyl(clock, 0.42, 0.42, 0.07, std("#37414c", 0.7), 0, 0, 0, 0, Math.PI / 2);
  rim.rotation.x = Math.PI / 2;
  const face = cyl(clock, 0.37, 0.37, 0.08, std("#ffffff", 0.6), 0, 0, -0.01, 0, Math.PI / 2);
  face.rotation.x = Math.PI / 2;
  const clockHand = box(clock, 0.045, 0.3, 0.03, std("#c22418", 0.6), 0, 0.1, -0.07);
  // lukisan + rak
  box(g, 1.5, 1.0, 0.09, std("#5d4630", 0.85), -2.5, FLOOR_Y + 3.1, 3.96);
  plane(g, 1.3, 0.82, new THREE.MeshBasicMaterial({ map: canvasTex(512, 320, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#a8d8f0"); gr.addColorStop(1, "#57a86e");
    x.fillStyle = gr; x.fillRect(0, 0, 512, 320);
    x.fillStyle = "#2a7a4e"; x.beginPath(); x.moveTo(0, 320); x.lineTo(170, 130); x.lineTo(340, 320); x.fill();
    x.fillStyle = "#1f6a42"; x.beginPath(); x.moveTo(220, 320); x.lineTo(400, 150); x.lineTo(512, 320); x.fill();
    x.fillStyle = "#fff3c0"; x.beginPath(); x.arc(430, 62, 34, 0, 7); x.fill();
  }), toneMapped: false }), -2.5, FLOOR_Y + 3.1, 3.9, Math.PI);
  // ---- sofa, meja, TV, karpet, tanaman, kipas ----
  const sofa = new THREE.Group(); sofa.position.set(-2.9, FLOOR_Y, 3.15); g.add(sofa);
  box(sofa, 2.5, 0.55, 1.0, std("#2f7a8f", 0.92), 0, 0.42, 0);
  box(sofa, 2.5, 0.95, 0.32, std("#276a7d", 0.92), 0, 0.95, 0.38);
  for (const sgn of [-1, 1]) box(sofa, 0.36, 0.72, 1.0, std("#276a7d", 0.92), sgn * 1.2, 0.62, 0);
  for (const [px, col] of [[-0.6, "#f2b92e"], [0.15, "#f06ba8"], [0.8, "#e8e2d4"]] as const)
    box(sofa, 0.55, 0.55, 0.18, std(col, 0.95), px, 0.82, 0.22, 0.15);
  const rug = plane(g, 3.6, 2.0, std("#b84a3a", 0.98), -2.7, FLOOR_Y + 0.055, 1.9, 0, -Math.PI / 2);
  rug.receiveShadow = true;
  plane(g, 3.2, 1.65, std("#d98a5a", 0.98), -2.7, FLOOR_Y + 0.06, 1.9, 0, -Math.PI / 2).receiveShadow = true;
  const table = new THREE.Group(); table.position.set(3.3, FLOOR_Y, 1.15); g.add(table);
  box(table, 1.35, 0.09, 0.8, std("#8a653e", 0.85), 0, 0.62, 0);
  for (const [lx, lz] of [[-0.58, -0.3], [0.58, -0.3], [-0.58, 0.3], [0.58, 0.3]] as const)
    cyl(table, 0.04, 0.04, 0.62, std("#5d4630", 0.9), lx, 0.31, lz);
  cyl(table, 0.11, 0.09, 0.16, std("#d63a2e", 0.6), -0.3, 0.75, 0.05);
  box(table, 0.5, 0.07, 0.36, std("#2f62c9", 0.85), 0.28, 0.7, -0.05, 0.4);
  // TV di dinding kanan bawah jendela? rak TV kiri jauh
  box(g, 1.7, 0.5, 0.45, std("#6e4a2c", 0.88), 4.6, FLOOR_Y + 0.25, 3.55);
  box(g, 1.55, 0.92, 0.08, std("#171c22", 0.4), 4.6, FLOOR_Y + 1.05, 3.6);
  plane(g, 1.42, 0.8, new THREE.MeshBasicMaterial({ color: "#3d9ec4", toneMapped: false }), 4.6, FLOOR_Y + 1.05, 3.55, Math.PI);
  const plant = new THREE.Group(); plant.position.set(-4.55, FLOOR_Y, 1.5); g.add(plant);
  cyl(plant, 0.3, 0.23, 0.5, std("#b85a32", 0.9), 0, 0.25, 0);
  cyl(plant, 0.035, 0.05, 0.8, std("#5d4630", 0.92), 0, 0.85, 0);
  for (let i = 0; i < 5; i++) ball(plant, 0.34, std(i % 2 ? "#2a9e4e" : "#1f7a3d", 0.85), (i - 2) * 0.26, 1.35 + (i === 2 ? 0.3 : 0), (i % 2) * 0.18 - 0.09, 0.82);
  // kipas angin berdiri
  const fan = new THREE.Group(); fan.position.set(4.7, FLOOR_Y, 0.9); g.add(fan);
  cyl(fan, 0.24, 0.28, 0.08, std("#37414c", 0.7), 0, 0.04, 0);
  cyl(fan, 0.035, 0.035, 1.35, std("#5d6a72", 0.6, 0.4), 0, 0.72, 0);
  const fanHead = new THREE.Group(); fanHead.position.set(0, 1.5, 0); fan.add(fanHead);
  const ring = mesh(fanHead, new THREE.TorusGeometry(0.42, 0.035, 10, 28), std("#8a949c", 0.5, 0.5), 0, 0, 0);
  ring.castShadow = false;
  for (let i = 0; i < 3; i++) {
    const blade = ball(fanHead, 0.2, std("#c8d4dc", 0.5), Math.cos(i * 2.1) * 0.19, Math.sin(i * 2.1) * 0.19, 0, 0.6);
    blade.scale.x = 1.5; blade.rotation.z = i * 2.1;
  }
  ball(fanHead, 0.09, std("#37414c", 0.6), 0, 0, -0.05);
  // kucing di sofa
  const cat = new THREE.Group(); cat.position.set(-3.55, FLOOR_Y + 0.78, 3.1); g.add(cat);
  const catBody = ball(cat, 0.24, std("#e8862e", 0.9), 0, 0.1, 0, 0.72); catBody.scale.x = 1.5;
  ball(cat, 0.17, std("#f09a42", 0.9), 0.34, 0.22, 0);
  for (const sgn of [-1, 1]) mesh(cat, new THREE.ConeGeometry(0.07, 0.16, 8), std("#e8862e", 0.9), 0.34 + sgn * 0.09, 0.4, 0);
  tube(cat, new THREE.Vector3(-0.34, 0.12, 0), new THREE.Vector3(-0.62, 0.34, 0.1), 0.04, 0.025, std("#e8862e", 0.9));
  // ---- panah tekanan (muncul shot 4-7) ----
  const arrows: THREE.Group[] = [];
  const mkArrow = (x: number, z: number, ry: number, col: string) => {
    const a = new THREE.Group(); a.position.set(x, FLOOR_Y + 0.32, z); a.rotation.y = ry; g.add(a);
    const shaft = cyl(a, 0.055, 0.055, 0.62, new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), 0, 0, 0, 0, Math.PI / 2);
    shaft.rotation.z = Math.PI / 2; shaft.castShadow = false;
    const head = mesh(a, new THREE.ConeGeometry(0.16, 0.34, 12), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), 0.46, 0, 0, 0, 0, -Math.PI / 2);
    head.castShadow = false;
    a.visible = false; arrows.push(a); return a;
  };
  mkArrow(-2.5, 1.17, 0, "#e07a1e"); mkArrow(2.5, 1.17, Math.PI, "#e07a1e");
  mkArrow(-2.5, 0.35, 0.25, "#c22418"); mkArrow(2.5, 0.35, Math.PI - 0.25, "#c22418");
  mkArrow(0, 3.3, -Math.PI / 2, "#e07a1e");
  // gelombang panas dari jendela
  const heat: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffb04a", transparent: true, opacity: 0, depthWrite: false }));
    g.add(sp); heat.push(sp);
  }
  // debu pop keramik
  const dust: Dyn["dust"] = [];
  const mkDust = (at: number, ox: number, oy: number, oz: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#d8c8a8", transparent: true, opacity: 0, depthWrite: false }));
      sp.position.set(ox, oy, oz); g.add(sp);
      dust.push({ sp, at: at + Math.floor(rnd(i + at) * 5), ox, oy, oz,
        vx: (rnd(i * 3 + at) - 0.5) * 0.09, vy: 0.05 * (0.55 + rnd(i * 5 + at) * 0.8), vz: (rnd(i * 7 + at) - 0.35) * 0.06 });
    }
  };
  mkDust(50, 0, FLOOR_Y + 0.18, 1.17, 26);
  mkDust(356, 0, FLOOR_Y + 0.3, 1.17, 22);
  mkDust(452, 0, FLOOR_Y + 0.34, 1.17, 16);
  // papan klaim
  const boards = BOARDS.map((bd) => {
    const bg2 = new THREE.Group(); bg2.position.set(...bd.pos); g.add(bg2);
    const w = Math.min(bd.w ?? 1.95, 1.3 + bd.text.length * 0.064);
    plane(bg2, w, w * 0.257, new THREE.MeshBasicMaterial({ map: boardTex(bd.text, bd.bg),
      transparent: true, toneMapped: false, side: THREE.DoubleSide }), 0, 0, 0, Math.PI);
    bg2.visible = false;
    return bg2;
  });
  contactShadow(g, -1.4, FLOOR_Y + 0.05, 1.3, 0.55, 0.42, 0.4);
  return { group: g, dyn: { tentL, tentR, loose, arrows, heat, dust, boards, sunPatch, gapTiles, crack, plant, clockHand, fan: fanHead, cat } };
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
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.1; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#f6e8d2");
    scene.fog = new THREE.Fog("#f6e8d2", 20, 60);
    const L = mountLights(scene, gl);
    scene.add(new THREE.HemisphereLight("#fff4e0", "#8a6a4a", 0.55));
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
  scene.background = new THREE.Color("#f6e8d2");
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set("#ffe4b8"); W.L.light.sun.intensity = 2.6;
  W.L.light.sun.shadow.radius = 3.4;
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.8;
  scene.environmentIntensity = 0.5;
  scene.fog = new THREE.Fog("#f6e8d2", 20, 60);
  W.L.light.fit(cam, 14, 8); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  const d = W.dyn;
  const shot = shotAt(F);
  // tenda keramik: pop kecil f=50, naik lagi shot 6, puncak shot 8
  const tent = 0.16 * seg(F, 48, 62) + 0.3 * seg(F, 338, 392) + 0.14 * seg(F, 446, 486);
  const wob = F > 50 && F < 90 ? 0.02 * Math.sin((F - 50) * 0.7) * Math.exp(-(F - 50) / 16) : 0;
  d.tentL.rotation.z = tent + wob;
  d.tentR.rotation.z = -tent - wob;
  d.loose.rotation.z = 0.1 * seg(F, 50, 70) + 0.16 * seg(F, 350, 396);
  d.loose.position.y = 0.67 + 0.1 * seg(F, 350, 396) + 0.04 * seg(F, 446, 486);
  d.crack.visible = F >= 300;
  // celah menyempit: keramik samping bergeser ke tengah shot 5
  const squeeze = seg(F, 272, 330);
  d.gapTiles.forEach((t, i) => { t.position.x = (i === 0 ? -2.04 : 2.04) + (i === 0 ? 0.13 : -0.13) * squeeze; });
  // panah tekanan memuai shot 4, mendorong shot 6-7
  d.arrows.forEach((a, i) => {
    const on = (shot === 4 && i < 2) || shot === 6 || shot === 7;
    a.visible = on;
    if (on) {
      const pulse = 0.5 + 0.5 * Math.sin(F * 0.32 + i * 1.7);
      a.scale.setScalar(0.85 + 0.3 * pulse);
      const dirx = i % 2 === 0 ? 1 : -1;
      if (i < 4) a.position.x = (i % 2 === 0 ? -2.5 : 2.5) + dirx * 0.22 * pulse;
    }
  });
  // panas dari jendela shot 4-5
  d.heat.forEach((sp, i) => {
    if (shot < 4 || shot > 5) { sp.material.opacity = 0; return; }
    const cyc = ((F * 0.014 + i * 0.17) % 1);
    sp.position.set(3.0 - cyc * 2.6 + 0.3 * Math.sin(i * 2.4), 2.9 - cyc * 1.9 + 0.2 * Math.sin(F * 0.2 + i), 3.4 - cyc * 1.6);
    sp.material.opacity = 0.34 * Math.sin(cyc * Math.PI);
    sp.scale.setScalar(0.4 + cyc * 0.7);
  });
  (d.sunPatch.material as THREE.MeshBasicMaterial).opacity = shot >= 4 && shot <= 6 ? 0.5 : 0.3;
  for (const b of d.dust) {
    const age = F - b.at;
    if (age < 0 || age > 26) { b.sp.material.opacity = 0; continue; }
    b.sp.position.set(b.ox + b.vx * age, Math.max(0.68, b.oy + b.vy * age - 0.0032 * age * age), b.oz + b.vz * age);
    b.sp.material.opacity = 0.5 * (1 - age / 26);
    b.sp.scale.setScalar(0.13 + age * 0.016);
  }
  d.plant.rotation.z = 0.02 * Math.sin(F * 0.06);
  d.fan.rotation.z = F * 0.85;
  d.clockHand.rotation.z = -F * 0.012;
  d.cat.position.y = 1.4 + 0.02 * Math.sin(F * 0.09) + (F > 48 && F < 80 ? 0.12 * Math.sin((F - 48) / 32 * Math.PI) : 0);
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

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(0.5, 0.65, -0.5).normalize();
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#4a3420", shadowStrength: 0.22, shadowLength: 0.8, ground: 1.28 };
  const charList = [
    { cast: OWNER, pose: ownerPose(F), squash: squashOf(F, 1) },
    { cast: WIFE, pose: wifePose(F), squash: squashOf(F, 2) },
    { cast: KID, pose: kidPose(F), squash: squashOf(F, 3) },
  ];
  useLayoutEffect(() => {
    const gs = charList.map((c) => addCharacter(W.chars, c.cast, c.pose, env, c.squash, 0.05 * Math.sin(F * 0.3)));
    applySiteLight(W.chars, { color: "#fff2dc", ambient: "#f2e2c8", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const KeramikTerangkat: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#f6e8d2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 54, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill style={{ background:
      "linear-gradient(180deg, rgba(255,200,120,0.10) 0%, rgba(0,0,0,0) 36%, rgba(255,170,80,0.06) 80%, rgba(70,44,20,0.14) 100%)",
      pointerEvents: "none" }} />
    <AbsoluteFill style={{ background:
      "radial-gradient(ellipse 88% 78% at 50% 46%, rgba(0,0,0,0) 62%, rgba(60,38,18,0.30) 100%)",
      pointerEvents: "none" }} />
  </AbsoluteFill>
);
export { FRAMES };
