// Jalan Beton · Gen3D Bagian 1 — arsitektur Heimaey diterapkan ke three.js:
// 1) SATU dunia persisten (jalan kampung) + set CUT (potongan jalan di muka
//    depan dunia yang sama), kamera menjelajah di dalamnya, bukan set baru
//    per bagian. 2) world(stage): keadaan dunia digerakkan satu parameter
//    stage (layout.stageAt) — di Remotion dunia dibangun sekali lalu
//    applyStage(stage) mengubahnya per frame (adaptasi dari build per stage
//    Blender). 3) Timing per kata (timing.ts) + slot shot (layout.SLOTS):
//    papan/glow menyala tepat pada frame kata klaim.
// Tanpa subtitle/watermark/CTA. Kit tidak diubah.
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
import { BOARDS, FRAMES, HEIGHT, SUN_DIR, WIDTH, cinemaCam, clampRange, lerp, nightAt, seg, slotAt, stageAt } from "./layout";
import { cue } from "./timing";
import { KID, TUKANG, WARGA, kidPose, squashOf, tukangPose, wargaPose, type CastMember } from "./acting";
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
const concreteTex = (base: string) => canvasTex(512, 512, (x) => {
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    const v = 120 + (i * 37) % 90;
    x.fillStyle = `rgba(${v},${v - 4},${v - 14},.5)`;
    x.beginPath(); x.ellipse((i * 173) % 512, (i * 269) % 512, 5 + (i % 4) * 4, 3 + (i % 3) * 2, i, 0, 7); x.fill();
  }
  for (let i = 0; i < 26; i++) { // kerikil
    x.fillStyle = i % 2 ? "rgba(90,84,76,.8)" : "rgba(225,218,205,.8)";
    x.beginPath(); x.arc((i * 211) % 512, (i * 157) % 512, 2.5 + (i % 3), 0, 7); x.fill();
  }
});
const soilTex = () => { const t = canvasTex(1024, 256, (x) => {
  x.fillStyle = "#57402a"; x.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 1600; i++) {
    x.fillStyle = `rgba(${76 + (i * 37) % 44},${56 + (i * 53) % 32},${36 + (i * 29) % 20},.4)`;
    x.beginPath(); x.ellipse((i * 173) % 1024, (i * 269) % 256, 12 + (i % 5) * 6, 4 + (i % 3) * 3, i, 0, 7); x.fill();
  }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t;
};
const grassTex = () => {
  const t = canvasTex(512, 512, (x) => {
    x.fillStyle = "#4a9e4e"; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      x.strokeStyle = `rgba(${40 + (i * 29) % 50},${130 + (i * 41) % 70},60,.7)`;
      x.lineWidth = 2; const px = (i * 173) % 512, py = (i * 269) % 512;
      x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3 - (i % 5), py - 9 - (i % 4) * 3); x.stroke();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(8, 3); return t;
};

type Dyn = {
  slabs: THREE.Mesh[]; tentL: THREE.Group; tentR: THREE.Group;
  celahGlow: THREE.Mesh[]; celahDark: THREE.Mesh[];
  arrows: THREE.Group[]; heat: THREE.Sprite[];
  dust: { sp: THREE.Sprite; at: number; vx: number; vy: number; vz: number; ox: number; oy: number; oz: number }[];
  boards: THREE.Group[]; crack: THREE.Group; sun: THREE.Group; moon: THREE.Group;
  clouds: THREE.Group[]; trees: THREE.Group[]; motor: THREE.Group; wheels: THREE.Mesh[];
  lampGlow: THREE.Sprite[]; cutGlow: THREE.Mesh;
};
const ROAD_Y = 0.62;

function buildWorld(logoTex: THREE.Texture): { group: THREE.Group; dyn: Dyn } {
  const g = new THREE.Group();
  // ===== set CUT: muka potongan jalan (beton/pasir/tanah) di depan dunia =====
  const soil = box(g, 16, 7.2, 3.4, new THREE.MeshStandardMaterial({ map: soilTex(), roughness: 0.95 }), 0, -3.6, 1.15);
  soil.castShadow = false;
  box(g, 16, 0.34, 3.4, std("#d8bd8a", 0.95), 0, 0.17, 1.15).castShadow = false;   // pasir urug
  box(g, 16, 0.28, 3.4, std("#8f959a", 0.9), 0, 0.48, 1.15).castShadow = false;    // badan beton
  const layerLabel = (text: string, y: number, bg: string) => {
    plane(g, 1.15, 0.22, new THREE.MeshBasicMaterial({ map: boardTex(text, bg), transparent: true, toneMapped: false }), -2.6, y, -0.57, Math.PI);
  };
  layerLabel("BETON", 0.48, "#5d6a72"); layerLabel("PASIR", 0.17, "#a87f3e");
  layerLabel("TANAH", -0.55, "#6e4f2e");
  // detail muka tanah CUT: batu, akar, pipa air — tanah tidak kosong
  for (let i = 0; i < 30; i++) {
    const st = ball(g, 0.09 + rnd(i * 3) * 0.13, std(i % 2 ? "#8a7a66" : "#6e5c48", 0.95),
      -7 + rnd(i * 7) * 14, -0.5 - rnd(i * 11) * 2.6, -0.56, 0.75);
    st.castShadow = false;
  }
  for (let i = 0; i < 6; i++) {
    const rx = -6 + i * 2.4;
    tube(g, new THREE.Vector3(rx, -0.05, -0.57), new THREE.Vector3(rx + 0.35, -0.85, -0.57), 0.035, 0.018, std("#4a3420", 0.95));
    tube(g, new THREE.Vector3(rx + 0.35, -0.85, -0.57), new THREE.Vector3(rx + 0.75, -1.35, -0.57), 0.018, 0.008, std("#4a3420", 0.95));
    tube(g, new THREE.Vector3(rx + 0.35, -0.85, -0.57), new THREE.Vector3(rx - 0.05, -1.3, -0.57), 0.016, 0.008, std("#4a3420", 0.95));
  }
  const pipa = cyl(g, 0.14, 0.14, 15.6, std("#2f7ab8", 0.55), 0, -1.75, -0.58);
  pipa.rotation.z = Math.PI / 2; pipa.castShadow = false;
  for (const px of [-5.2, -1.75, 1.75, 5.2]) {
    const joint = cyl(g, 0.18, 0.18, 0.22, std("#1f5a8a", 0.55), px, -1.75, -0.58);
    joint.rotation.z = Math.PI / 2; joint.castShadow = false;
  }
  // celah vertikal di muka CUT (menyala emas saat ruang napas)
  const cutGlow = box(g, 0.09, 0.62, 0.05,
    new THREE.MeshBasicMaterial({ color: "#ffc23d", transparent: true, opacity: 0, toneMapped: false }), 0, 0.34, -0.57);
  cutGlow.castShadow = false;
  // ===== slab beton kotak-kotak: 8 kolom x 2 baris, celah di antaranya =====
  const slabMatA = new THREE.MeshStandardMaterial({ map: concreteTex("#b9b4aa"), roughness: 0.92 });
  const slabMatB = new THREE.MeshStandardMaterial({ map: concreteTex("#a8a299"), roughness: 0.92 });
  const slabs: THREE.Mesh[] = [];
  const celahGlow: THREE.Mesh[] = [], celahDark: THREE.Mesh[] = [];
  const COLW = 1.78;
  for (let ix = -4; ix < 4; ix++) for (let iz = 0; iz < 2; iz++) {
    const x = (ix + 0.5) * COLW, z = 0.32 + iz * 1.5;
    if (iz === 0 && (ix === -1 || ix === 0)) continue; // zona tenda tengah
    const s = box(g, COLW - 0.09, 0.09, 1.41, (ix + iz) % 2 ? slabMatA : slabMatB, x, ROAD_Y, z);
    s.castShadow = false; slabs.push(s);
  }
  // dua slab tengah jadi tenda saat stage=1
  const tentL = new THREE.Group(); tentL.position.set(-COLW, ROAD_Y, 0.32); g.add(tentL);
  box(tentL, COLW - 0.09, 0.09, 1.41, slabMatA, COLW / 2, 0, 0);
  const tentR = new THREE.Group(); tentR.position.set(COLW, ROAD_Y, 0.32); g.add(tentR);
  box(tentR, COLW - 0.09, 0.09, 1.41, slabMatB, -COLW / 2, 0, 0);
  // garis celah: gelap selalu, emas menyala pada kata klaim
  for (let ix = -3; ix <= 3; ix++) {
    const dark = box(g, 0.075, 0.02, 2.95, std("#26221c", 1), ix * COLW, ROAD_Y + 0.045, 1.07);
    dark.castShadow = false; celahDark.push(dark);
    const glow = box(g, 0.06, 0.02, 2.95,
      new THREE.MeshBasicMaterial({ color: "#ffc23d", transparent: true, opacity: 0, toneMapped: false }),
      ix * COLW, ROAD_Y + 0.055, 1.07);
    glow.castShadow = false; celahGlow.push(glow);
  }
  const midDark = box(g, 14.2, 0.02, 0.075, std("#26221c", 1), 0, ROAD_Y + 0.045, 1.07);
  midDark.castShadow = false; celahDark.push(midDark);
  // bahu jalan rumput + trotoar belakang
  const grass = plane(g, 16, 2.2, new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 0.95 }), 0, ROAD_Y + 0.01, 3.6, 0, -Math.PI / 2);
  grass.receiveShadow = true;
  box(g, 16, 0.14, 0.7, std("#c9c2b2", 0.92), 0, ROAD_Y + 0.05, 2.85).castShadow = false;
  // retak zigzag (stage >= 0,9)
  const crack = new THREE.Group(); g.add(crack);
  let cx = -2.6, cz = 0.35;
  for (let i = 0; i < 10; i++) {
    const nx = cx + 0.55, nz = cz + (i % 2 ? 0.3 : -0.24);
    tube(crack, new THREE.Vector3(cx, ROAD_Y + 0.06, cz), new THREE.Vector3(nx, ROAD_Y + 0.06, nz), 0.022, 0.022, std("#1c1712", 1));
    cx = nx; cz = nz;
  }
  crack.visible = false;
  // ===== kampung persisten: rumah, warung, pohon, tiang, gunung =====
  const houseCols = ["#f2d8a8", "#a8d8e8", "#f2b8c6", "#b8e0b0", "#f6e3c2"];
  const roofCols = ["#b84a32", "#7a4a8f", "#c96a2e", "#8f3a3a", "#a85a32"];
  const trees: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const hx = -6.4 + i * 3.2, hz = 5.6 + (i % 2) * 0.7;
    const house = new THREE.Group(); house.position.set(hx, ROAD_Y, hz); g.add(house);
    box(house, 2.3, 1.9, 1.8, std(houseCols[i], 0.92), 0, 0.95, 0);
    const roof = mesh(house, new THREE.ConeGeometry(1.95, 1.05, 4), std(roofCols[i], 0.9), 0, 2.42, 0, 0, Math.PI / 4);
    roof.scale.set(1, 1, 0.78);
    box(house, 0.62, 1.25, 0.08, std("#6e4a2c", 0.88), -0.45, 0.63, -0.93);
    for (const wx of [0.45, -0.95]) {
      box(house, 0.55, 0.62, 0.07, std("#fff3c0", 0.5), wx + 0.25, 1.25, -0.93);
      box(house, 0.6, 0.08, 0.09, std("#5d4630", 0.88), wx + 0.25, 1.6, -0.93);
    }
    if (i === 2) { // warung tengah + plakat Gen
      box(house, 2.5, 0.09, 1.1, std("#2f7a8f", 0.9), 0, 1.58, -1.3);
      const plaque = genPlaque(logoTex, 0.55); plaque.position.set(-0.95, 1.3, -0.98); house.add(plaque);
      box(house, 1.5, 0.42, 0.06, std("#c22418", 0.85), -0.2, 2.12, -0.95);
      plane(house, 1.42, 0.36, new THREE.MeshBasicMaterial({ map: boardTex("WARUNG GEN", "#c22418"), transparent: true, toneMapped: false }), -0.2, 2.12, -1.05, Math.PI);
    }
    // pohon di antara rumah
    const tree = new THREE.Group(); tree.position.set(hx + 1.65, ROAD_Y, 4.15); g.add(tree);
    cyl(tree, 0.07, 0.11, 1.15, std("#5d4630", 0.92), 0, 0.57, 0);
    for (let j = 0; j < 4; j++)
      ball(tree, 0.52 - j * 0.06, std(j % 2 ? "#2a9e4e" : "#1f7a3d", 0.88), (j - 1.5) * 0.3, 1.45 + (j === 1 || j === 2 ? 0.34 : 0), (j % 2) * 0.22 - 0.11, 0.85);
    trees.push(tree);
  }
  // tiang listrik + kabel
  const lampGlow: THREE.Sprite[] = [];
  for (const px of [-5.2, 0, 5.2]) {
    cyl(g, 0.055, 0.075, 3.6, std("#4a4238", 0.92), px, ROAD_Y + 1.8, 3.35);
    box(g, 1.15, 0.08, 0.08, std("#4a4238", 0.92), px, ROAD_Y + 3.35, 3.35);
    const lamp = ball(g, 0.11, new THREE.MeshBasicMaterial({ color: "#ffe9b0", toneMapped: false }), px, ROAD_Y + 3.05, 3.15);
    lamp.castShadow = false;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca6a", transparent: true, opacity: 0, depthWrite: false }));
    sp.position.set(px, ROAD_Y + 3.05, 3.05); sp.scale.setScalar(1.15); g.add(sp); lampGlow.push(sp);
  }
  for (const [a, b] of [[-5.2, 0], [0, 5.2]] as const)
    tube(g, new THREE.Vector3(a, ROAD_Y + 3.38, 3.35), new THREE.Vector3((a + b) / 2, ROAD_Y + 3.05, 3.35), 0.014, 0.014, std("#26221c", 1)),
    tube(g, new THREE.Vector3((a + b) / 2, ROAD_Y + 3.05, 3.35), new THREE.Vector3(b, ROAD_Y + 3.38, 3.35), 0.014, 0.014, std("#26221c", 1));
  // gunung + awan latar
  for (const [mx, mz, mr, mh, col] of [[-9, 15, 6, 5.2, "#5a8a6e"], [0.5, 17, 7.5, 6.4, "#4a7a8f"], [9.5, 15, 6, 4.8, "#5a8a6e"]] as const)
    mesh(g, new THREE.ConeGeometry(mr, mh, 24), std(col, 0.95), mx, mh / 2 - 0.4, mz).castShadow = false;
  const clouds: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const cl = new THREE.Group(); cl.position.set(-8 + i * 5.2, 6.4 + (i % 2) * 0.9, 10.5); g.add(cl);
    for (let j = 0; j < 3; j++) ball(cl, 0.62 - j * 0.1, std("#ffffff", 0.95), (j - 1) * 0.62, j === 1 ? 0.22 : 0, 0, 0.62).castShadow = false;
    clouds.push(cl);
  }
  // matahari + bulan (glow target slot 3/4)
  const sun = new THREE.Group(); g.add(sun);
  ball(sun, 0.55, new THREE.MeshBasicMaterial({ color: "#ffd23d", toneMapped: false }), 0, 0, 0).castShadow = false;
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffb04a", transparent: true, opacity: 0.85, depthWrite: false }));
  sunHalo.scale.setScalar(3.4); sun.add(sunHalo);
  const moon = new THREE.Group(); g.add(moon);
  ball(moon, 0.42, new THREE.MeshBasicMaterial({ color: "#f2f0dc", toneMapped: false }), 0, 0, 0).castShadow = false;
  ball(moon, 0.36, new THREE.MeshBasicMaterial({ color: "#31497c", toneMapped: false }), 0.17, 0.1, -0.16).castShadow = false;
  // panah tekanan di CUT
  const arrows: THREE.Group[] = [];
  const mkArrow = (x: number, y: number, ry: number, col: string) => {
    const a = new THREE.Group(); a.position.set(x, y, -0.72); a.rotation.y = ry; g.add(a);
    const shaft = cyl(a, 0.05, 0.05, 0.58, new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), 0, 0, 0);
    shaft.rotation.z = Math.PI / 2; shaft.castShadow = false;
    const head = mesh(a, new THREE.ConeGeometry(0.15, 0.32, 12), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), 0.43, 0, 0, 0, 0, -Math.PI / 2);
    head.castShadow = false;
    a.visible = false; arrows.push(a); return a;
  };
  mkArrow(-1.7, 0.5, 0, "#e07a1e"); mkArrow(1.7, 0.5, Math.PI, "#e07a1e");
  mkArrow(-1.7, 0.08, 0, "#c22418"); mkArrow(1.7, 0.08, Math.PI, "#c22418");
  // gelombang panas naik dari beton (slot 3)
  const heat: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffb04a", transparent: true, opacity: 0, depthWrite: false }));
    g.add(sp); heat.push(sp);
  }
  // debu retak/terangkat
  const dust: Dyn["dust"] = [];
  const mkDust = (at: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#c8bca4", transparent: true, opacity: 0, depthWrite: false }));
      g.add(sp);
      dust.push({ sp, at: at + Math.floor(rnd(i + at) * 5), ox: (rnd(i * 3 + at) - 0.5) * 2.4, oy: ROAD_Y + 0.15, oz: 0.35 + rnd(i * 7 + at) * 0.7,
        vx: (rnd(i * 5 + at) - 0.5) * 0.08, vy: 0.05 * (0.55 + rnd(i * 11 + at) * 0.8), vz: (rnd(i * 13 + at) - 0.4) * 0.05 });
    }
  };
  mkDust(cue("retak") + 6, 22); mkDust(cue("terangkat") + 12, 26);
  // motor lewat slot 8
  const motor = new THREE.Group(); g.add(motor);
  const wheels: THREE.Mesh[] = [];
  for (const wx of [-0.52, 0.52]) {
    const w = mesh(motor, new THREE.TorusGeometry(0.27, 0.075, 10, 24), std("#26221c", 0.8), wx, 0.27, 0);
    wheels.push(w);
    cyl(motor, 0.05, 0.05, 0.1, std("#8a949c", 0.5, 0.5), wx, 0.27, 0, 0, Math.PI / 2);
  }
  box(motor, 1.05, 0.3, 0.3, std("#c22418", 0.45), -0.02, 0.55, 0);
  box(motor, 0.62, 0.14, 0.34, std("#26221c", 0.8), -0.22, 0.76, 0);
  tube(motor, new THREE.Vector3(0.42, 0.62, 0), new THREE.Vector3(0.58, 1.02, 0), 0.04, 0.04, std("#5d6a72", 0.5, 0.5));
  box(motor, 0.08, 0.08, 0.52, std("#26221c", 0.8), 0.58, 1.04, 0);
  ball(motor, 0.1, new THREE.MeshBasicMaterial({ color: "#fff3c0", toneMapped: false }), 0.56, 0.82, 0).castShadow = false;
  // pengendara sederhana: badan + helm
  const rider = new THREE.Group(); rider.position.set(-0.18, 0.82, 0); motor.add(rider);
  const torso = cyl(rider, 0.17, 0.21, 0.62, std("#2f62c9", 0.85), 0, 0.34, 0, 0.28);
  torso.rotation.z = 0.28;
  ball(rider, 0.21, std("#f2b92e", 0.4), 0.16, 0.82, 0);
  tube(rider, new THREE.Vector3(0.08, 0.55, 0.12), new THREE.Vector3(0.72, 0.24, 0.2), 0.05, 0.045, std("#2f62c9", 0.85));
  tube(rider, new THREE.Vector3(0.08, 0.55, -0.12), new THREE.Vector3(0.72, 0.24, -0.2), 0.05, 0.045, std("#2f62c9", 0.85));
  tube(rider, new THREE.Vector3(0, 0.05, 0.14), new THREE.Vector3(0.3, -0.32, 0.2), 0.065, 0.055, std("#26303a", 0.88));
  tube(rider, new THREE.Vector3(0, 0.05, -0.14), new THREE.Vector3(0.3, -0.32, -0.2), 0.065, 0.055, std("#26303a", 0.88));
  motor.visible = false;
  // papan klaim per kata
  const boards = BOARDS.map((bd) => {
    const bg2 = new THREE.Group(); bg2.position.set(...bd.pos); g.add(bg2);
    const w = Math.min(bd.w ?? 2.2, 1.3 + bd.text.length * 0.082);
    plane(bg2, w, w * 0.257, new THREE.MeshBasicMaterial({ map: boardTex(bd.text, bd.bg),
      transparent: true, toneMapped: false, side: THREE.DoubleSide }), 0, 0, 0, Math.PI);
    bg2.visible = false;
    return bg2;
  });
  return { group: g, dyn: { slabs, tentL, tentR, celahGlow, celahDark, arrows, heat, dust, boards,
    crack, sun, moon, clouds, trees, motor, wheels, lampGlow, cutGlow } };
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

// applyStage: adaptasi world(stage) Heimaey ke Remotion — satu parameter
// stage mengubah seluruh dunia persisten per frame.
function applyStage(d: Dyn, F: number, camPos: THREE.Vector3) {
  const stage = stageAt(F);
  const night = nightAt(F);
  const slot = slotAt(F);
  // memuai: slab mengembang, celah menyempit (stage 0,05 longgar -> 0,45 sempit)
  const expand = clampRange((stage - 0.05) / 0.4, 0, 1);
  d.slabs.forEach((s) => { s.scale.x = 1 + 0.038 * expand; s.scale.z = 1 + 0.03 * expand; });
  // tanpa celah (slot 6-7): garis celah hilang lalu kembali slot 8
  const noGap = seg(F, cue("tanpa"), cue("celah2") + 10) * (1 - seg(F, cue("bukan"), cue("penyelamat")));
  d.celahDark.forEach((m) => { m.visible = noGap < 0.6; m.scale.x = 1 - 0.7 * noGap; });
  // glow celah tepat pada kata klaim slot 1/5/8
  const glowOn = slot.glow === "celah" ? 0.72 + 0.26 * Math.sin(F * 0.3) : 0;
  d.celahGlow.forEach((m) => {
    (m.material as THREE.MeshBasicMaterial).opacity = glowOn * (1 - noGap);
    m.scale.x = 1.25 - 0.75 * expand; // celah menyempit saat memuai
  });
  (d.cutGlow.material as THREE.MeshBasicMaterial).opacity =
    (slot.id === 5 ? 0.9 : slot.id === 3 ? 0.45 : 0) * (1 - noGap);
  d.cutGlow.scale.x = 1.3 - 0.8 * expand;
  // tenda slab: stage 0,9 retak -> 1,0 terangkat, turun lagi slot 8
  const lift = clampRange((stage - 0.88) / 0.12, 0, 1);
  const wob = F > cue("terangkat") && F < cue("terangkat") + 44
    ? 0.018 * Math.sin((F - cue("terangkat")) * 0.7) * Math.exp(-(F - cue("terangkat")) / 16) : 0;
  d.tentL.rotation.z = 0.34 * lift + wob;
  d.tentR.rotation.z = -0.34 * lift - wob;
  d.tentL.scale.x = 1 + 0.038 * expand; d.tentR.scale.x = 1 + 0.038 * expand;
  d.crack.visible = stage > 0.86;
  // matahari arc siang, bulan malam
  const dayU = clampRange(F / cue("malam"), 0, 1);
  d.sun.position.set(lerp(-6.5, 6.5, dayU), 3.2 + 3.4 * Math.sin(dayU * Math.PI) - night * 5.5, 9.5);
  d.sun.visible = night < 0.85;
  const moonU = seg(F, cue("malam"), cue("celah"));
  d.moon.position.set(lerp(-5.5, 4.5, moonU), 5.6 - night * 0.6, 9.5);
  d.moon.visible = night > 0.15;
  d.lampGlow.forEach((sp, i) => { sp.material.opacity = night * (0.65 + 0.2 * Math.sin(F * 0.2 + i * 2)); });
  // panah tekanan CUT slot 3 (memuai) dan 6 (mendorong)
  d.arrows.forEach((a, i) => {
    const on = (slot.id === 3 && i < 2) || slot.id === 6;
    a.visible = on;
    if (on) {
      const pulse = 0.5 + 0.5 * Math.sin(F * 0.32 + i * 1.7);
      a.scale.setScalar(0.85 + 0.3 * pulse);
      const dirx = i % 2 === 0 ? 1 : -1;
      a.position.x = (i % 2 === 0 ? -1.7 : 1.7) + dirx * 0.2 * pulse;
    }
  });
  // gelombang panas slot 3
  d.heat.forEach((sp, i) => {
    if (slot.id !== 3) { sp.material.opacity = 0; return; }
    const cyc = (F * 0.016 + i * 0.17) % 1;
    sp.position.set(-3.4 + (i % 8) * 0.95 + 0.16 * Math.sin(F * 0.24 + i), ROAD_Y + 0.25 + cyc * 1.5, 0.5 + Math.floor(i / 8) * 1.1);
    sp.material.opacity = 0.3 * Math.sin(cyc * Math.PI);
    sp.scale.setScalar(0.35 + cyc * 0.55);
  });
  for (const b of d.dust) {
    const age = F - b.at;
    if (age < 0 || age > 28) { b.sp.material.opacity = 0; continue; }
    b.sp.position.set(b.ox + b.vx * age, Math.max(ROAD_Y + 0.08, b.oy + b.vy * age - 0.0032 * age * age), b.oz + b.vz * age);
    b.sp.material.opacity = 0.5 * (1 - age / 28);
    b.sp.scale.setScalar(0.14 + age * 0.017);
  }
  d.clouds.forEach((cl, i) => { cl.position.x += 0; cl.position.x = -8 + i * 5.2 + 0.5 * Math.sin(F * 0.008 + i * 1.7); });
  d.trees.forEach((t, i) => { t.rotation.z = 0.016 * Math.sin(F * 0.06 + i * 1.3); });
  // motor lewat mulus slot 8 pada kata penyelamat
  const rideU = clampRange((F - (cue("penyelamat") - 14)) / Math.max(1, FRAMES - 6 - (cue("penyelamat") - 14)), 0, 1);
  const ride = rideU * rideU * (3 - 2 * rideU) * 0.25 + rideU * 0.75;
  d.motor.visible = slot.id === 8;
  if (d.motor.visible) {
    d.motor.position.set(lerp(-6.2, 4.4, ride), ROAD_Y + 0.06 + 0.018 * Math.sin(F * 0.9), 0.32);
    d.wheels.forEach((w) => { w.rotation.z = -ride * 46; });
  }
  d.boards.forEach((bg2, i) => {
    const bd = BOARDS[i];
    const sc = popScale(F, bd.a, bd.b);
    bg2.visible = sc > 0;
    if (sc > 0) {
      bg2.scale.setScalar(sc);
      bg2.rotation.y = Math.atan2(camPos.x - bd.pos[0], camPos.z - bd.pos[2]) + Math.PI;
      bg2.position.y = bd.pos[1] + 0.05 * Math.sin(F * 0.12 + i);
    }
  });
  return { stage, night };
}

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.08; gl.localClippingEnabled = true;
    const L = mountLights(scene, gl);
    scene.add(new THREE.HemisphereLight("#eaf4ff", "#6a7a4a", 0.5));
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
  const { night } = applyStage(W.dyn, F, cam.position);
  // langit/cahaya siang <-> malam slot 4
  W.L.blend("afternoon", "night", night);
  const skyDay = new THREE.Color("#bfe0f2"), skyNight = new THREE.Color("#22365e");
  scene.background = skyDay.clone().lerp(skyNight, night);
  scene.fog = new THREE.Fog(scene.background.clone(), 22, 70);
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set(night > 0.5 ? "#9ab8ff" : "#ffe4b8");
  W.L.light.sun.intensity = lerp(2.7, 1.15, night);
  W.L.light.sun.shadow.radius = 3.4;
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = lerp(0.85, 0.4, night);
  scene.environmentIntensity = lerp(0.5, 0.28, night);
  W.L.light.fit(cam, 15, 9); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(0.5, 0.65, -0.5).normalize();
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#2e3a2a", shadowStrength: 0.22, shadowLength: 0.8, ground: 1.28 };
  const charList = [
    { cast: TUKANG, pose: tukangPose(F), squash: squashOf(F, 1) },
    { cast: WARGA, pose: wargaPose(F), squash: squashOf(F, 2) },
    { cast: KID, pose: kidPose(F), squash: squashOf(F, 3) },
  ];
  useLayoutEffect(() => {
    const gs = charList.map((c) => addCharacter(W.chars, c.cast, c.pose, env, c.squash, 0.05 * Math.sin(F * 0.3)));
    applySiteLight(W.chars, { color: night > 0.5 ? "#c6d2f6" : "#fff2dc", ambient: night > 0.5 ? "#7284c0" : "#e8f0e0", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const JalanBeton: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#bfe0f2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 54, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill style={{ background:
      "linear-gradient(180deg, rgba(255,214,140,0.08) 0%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 80%, rgba(40,50,30,0.14) 100%)",
      pointerEvents: "none" }} />
    <AbsoluteFill style={{ background:
      "radial-gradient(ellipse 88% 78% at 50% 46%, rgba(0,0,0,0) 62%, rgba(30,44,26,0.28) 100%)",
      pointerEvents: "none" }} />
  </AbsoluteFill>
);
export { FRAMES };
