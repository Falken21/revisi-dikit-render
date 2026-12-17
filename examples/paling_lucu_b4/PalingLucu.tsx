// Stok Terbatas, Padahal Gudang Penuh · Bagian 1 + storyboard 20 frasa.
// Card characters (upright, centred faces, NO shirt sleeves) in a realistic
// UMKM shop: photo PBR CC0, warm window sun + cool fill, soft long shadows,
// real shadow-map silhouettes, dense props. No subtitles; pop boards one at
// a time only when named. Gudang in Bagian 1 is only a crack of light.
//   npx remotion still examples/stok_terbatas/index.ts PalingLucuB1 out/s.png --frame=90 --scale=0.5 --gl=swangle
//   npx remotion still examples/stok_terbatas/index.ts PalingLucuStory out/s.png --frame=10 --scale=0.5 --gl=swangle
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { applySiteLight } from "../../kit/character/paint";
import { roundedBox, texBase, texturesReady, pbrSet, type PBRSet } from "../../kit/materials";
import { mountLights, skyUrls, haloTex } from "../pirate_ship/lights";
import { contactShadow } from "../../kit/light";
import { BOARD_POS, BOARD_W, BOARDS, BOX_HOME, D_SCALE, HEIGHT, SHELF, SUN_DIR, WIDTH,
  SPEECH, boardStateB1, cinemaCam, clampRange, doorOpenB1, popScale } from "./layout";
import { genPlaque, loadGenLogo } from "../gen_logo";
import { CAST, phoneState4, rakaHairLag4, rakaPose4, rakaSquash4,
  type CastMember } from "./acting";
import type { Pose3 } from "../../kit/character/skeleton";

const std = (color: string, rough = 0.82, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
const pbr = (set: PBRSet, rx: number, ry: number, tint = "#ffffff", roughMul = 1, env = 0.55, clear = 0) => {
  const clone = (t: THREE.Texture) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); c.anisotropy = 16; return c; };
  return new THREE.MeshPhysicalMaterial({ map: clone(set.col), normalMap: clone(set.nor),
    normalScale: new THREE.Vector2(0.78, 0.78), roughnessMap: clone(set.rough), color: tint,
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
  mesh(g, roundedBox(w, h, d, Math.min(0.04, Math.min(w, h, d) * 0.3)), mat, x, y, z, 0, ry, rz);
const cyl = (g: THREE.Group, r0: number, r1: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, rz = 0, rx = 0) =>
  mesh(g, new THREE.CylinderGeometry(r0, r1, h, 18), mat, x, y, z, rx, 0, rz);
const ball = (g: THREE.Group, r: number, mat: THREE.Material, x: number, y: number, z: number, sy = 1) => {
  const m = mesh(g, new THREE.SphereGeometry(r, 18, 12), mat, x, y, z); m.scale.y = sy; return m;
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

// ---------- canvas textures ----------
const boardTex = (l1: string, l2: string, bg: string) => canvasTex(1024, 340, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(14, 14, 996, 312, 46); x.fill();
  x.lineWidth = 16; x.strokeStyle = "#241a16"; x.stroke();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  const fit = (t: string, y: number, s: number) => {
    let size = s; x.font = `900 ${size}px Arial, sans-serif`;
    while (x.measureText(t).width > 920 && size > 40) { size -= 6; x.font = `900 ${size}px Arial, sans-serif`; }
    x.fillText(t, 512, y);
  };
  fit(l1, 112, 124); fit(l2, 240, 104);
});
const speechTex = (l1: string, l2: string) => canvasTex(1024, 560, (x) => {
  x.clearRect(0, 0, 1024, 560);
  // ekor balon di bawah-kiri, menunjuk ke Tio
  x.fillStyle = "#ffffff"; x.strokeStyle = "#241a16"; x.lineWidth = 16; x.lineJoin = "round";
  x.beginPath(); x.moveTo(215, 392); x.lineTo(385, 392); x.lineTo(238, 542); x.closePath();
  x.fill(); x.stroke();
  x.beginPath(); x.roundRect(18, 18, 988, 392, 96); x.fill(); x.stroke();
  x.fillStyle = "#ffffff"; x.fillRect(228, 372, 142, 30); // tutup garis ekor di dalam balon
  x.fillStyle = "#241a16"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 148px Arial, sans-serif"; x.fillText(l1, 512, 138);
  x.font = "900 132px Arial, sans-serif"; x.fillText(l2, 512, 292);
});
const signTex = () => canvasTex(1024, 360, (x) => {
  x.fillStyle = "#d63a2e"; x.beginPath(); x.roundRect(10, 10, 1004, 340, 40); x.fill();
  x.lineWidth = 14; x.strokeStyle = "#fff3d0"; x.stroke();
  x.fillStyle = "#ffe23a"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 168px Arial, sans-serif"; x.fillText("KOPI SENJA", 512, 150);
  x.fillStyle = "#ffffff"; x.font = "900 62px Arial, sans-serif";
  x.fillText("TONGKRONGAN · BUKA MALAM", 512, 282);
});
const productTex = (label: string, bg: string, fg: string) => canvasTex(384, 384, (x) => {
  x.fillStyle = bg; x.fillRect(0, 0, 384, 384);
  x.fillStyle = "rgba(255,255,255,.9)"; x.beginPath(); x.arc(192, 150, 92, 0, 7); x.fill();
  x.fillStyle = fg; x.textAlign = "center"; x.font = `900 ${label.length > 4 ? 52 : 66}px Arial`; x.fillText(label, 192, 172);
  x.fillStyle = "#ffffff"; x.font = "900 44px Arial"; x.fillText("PROMO", 192, 292);
  x.fillStyle = "rgba(255,255,255,.75)"; x.fillRect(52, 322, 280, 16);
});
const cardboardTex = () => canvasTex(512, 512, (x) => {
  x.fillStyle = "#b98d5c"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(${120 + (i * 37) % 70},${84 + (i * 53) % 46},40,.25)`;
    x.fillRect((i * 173) % 512, (i * 269) % 512, 9, 3); }
  x.strokeStyle = "rgba(90,60,30,.55)"; x.lineWidth = 8; x.strokeRect(20, 20, 472, 472);
  x.fillStyle = "rgba(70,45,20,.8)"; x.font = "900 54px Arial"; x.textAlign = "center";
  x.fillText("GUDANG", 256, 240); x.font = "700 38px Arial"; x.fillText("↑↑ JANGAN DIBANTING", 256, 306);
});
const posterTex = (title: string, sub: string, bg: string) => canvasTex(440, 600, (x) => {
  const gr = x.createLinearGradient(0, 0, 0, 600);
  gr.addColorStop(0, bg); gr.addColorStop(1, "#123a4d");
  x.fillStyle = gr; x.fillRect(0, 0, 440, 600);
  x.strokeStyle = "#d9b36a"; x.lineWidth = 8; x.strokeRect(24, 24, 392, 552);
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = "900 118px Arial"; x.fillText(title, 220, 230);
  x.font = "700 42px Arial"; x.fillStyle = "#ffe9b0"; x.fillText(sub, 220, 350);
  x.font = "400 34px Arial"; x.fillStyle = "#ffffff"; x.fillText("kafe tongkrongan", 220, 460);
});
const priceTex = (txt: string) => canvasTex(256, 128, (x) => {
  x.fillStyle = "#fff8dc"; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = "#d63a2e"; x.lineWidth = 8; x.strokeRect(6, 6, 244, 116);
  x.fillStyle = "#d63a2e"; x.font = "900 52px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(txt, 128, 66);
});
const calendarTex = () => canvasTex(512, 640, (x) => {
  x.fillStyle = "#fdf8ec"; x.fillRect(0, 0, 512, 640);
  x.fillStyle = "#d63a2e"; x.fillRect(0, 0, 512, 104);
  x.fillStyle = "#fff"; x.font = "900 56px Arial"; x.textAlign = "center"; x.fillText("KALENDER", 256, 70);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
    const n = r * 7 + c + 1;
    x.fillStyle = n % 7 === 0 ? "#f6d8d2" : "#eef3f9";
    x.beginPath(); x.roundRect(22 + c * 68, 128 + r * 92, 58, 78, 10); x.fill();
    x.fillStyle = "#26355e"; x.font = "900 36px Arial"; x.fillText(String(n), 51 + c * 68, 176 + r * 92);
  }
  x.fillStyle = "#f2b92e"; x.beginPath(); x.arc(438, 560, 34, 0, 7); x.fill();
  x.fillStyle = "#fdf8ec"; x.beginPath(); x.arc(456, 548, 30, 0, 7); x.fill();
});
const phoneTex = () => canvasTex(384, 640, (x) => {
  x.fillStyle = "#101826"; x.fillRect(0, 0, 384, 640);
  x.fillStyle = "#d63a2e"; x.beginPath(); x.roundRect(18, 22, 348, 190, 24); x.fill();
  x.fillStyle = "#fff"; x.textAlign = "left";
  x.font = "900 44px Arial"; x.fillText("TAGIHAN", 42, 88);
  x.font = "900 58px Arial"; x.fillText("Rp1.250.000", 42, 156);
  x.font = "700 34px Arial"; x.fillText("Jatuh tempo besok", 42, 196);
  x.fillStyle = "#e8f4ff"; x.beginPath(); x.roundRect(18, 244, 348, 250, 24); x.fill();
  x.fillStyle = "#0e7a6e"; x.font = "900 40px Arial"; x.fillText("IBU", 42, 304);
  x.fillStyle = "#26355e"; x.font = "700 39px Arial";
  x.fillText("Nak, di rumah", 42, 368); x.fillText("lagi butuh...", 42, 422);
  x.fillText("kamu sehat?", 42, 476);
  x.fillStyle = "#f2b92e"; x.beginPath(); x.arc(330, 272, 17, 0, 7); x.fill();
  x.fillStyle = "#8aa0b8"; x.font = "700 30px Arial"; x.fillText("baru saja", 42, 560);
});

const messageTex = () => canvasTex(512, 960, (x) => {
  x.fillStyle = "#0b141a"; x.fillRect(0, 0, 512, 960);
  x.fillStyle = "#1f2c34"; x.fillRect(0, 0, 512, 118);
  x.fillStyle = "#25d366"; x.beginPath(); x.arc(62, 59, 34, 0, 7); x.fill();
  x.fillStyle = "#0b141a"; x.font = "900 40px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText("T", 62, 62);
  x.fillStyle = "#e9edef"; x.textAlign = "left"; x.font = "800 44px Arial";
  x.fillText("Teman", 118, 48);
  x.fillStyle = "#8696a0"; x.font = "600 30px Arial"; x.fillText("online", 118, 92);
  x.fillStyle = "#182229"; x.beginPath(); x.roundRect(196, 152, 120, 46, 23); x.fill();
  x.fillStyle = "#8696a0"; x.textAlign = "center"; x.font = "700 28px Arial"; x.fillText("HARI INI", 256, 176);
  // gelembung pesan masuk: teks besar utuh terbaca saat zoom POV
  x.fillStyle = "#202c33"; x.beginPath(); x.roundRect(28, 218, 436, 318, 30); x.fill();
  x.beginPath(); x.moveTo(28, 290); x.lineTo(4, 262); x.lineTo(28, 330); x.closePath(); x.fill();
  x.fillStyle = "#e9edef"; x.textAlign = "left"; x.font = "700 63px Arial";
  x.fillText("Rak, kamu", 58, 302);
  x.fillText("apa kabar?", 58, 382);
  x.font = "700 63px Arial"; x.fillText("Serius nanya.", 58, 482);
  x.fillStyle = "#8696a0"; x.textAlign = "right"; x.font = "600 30px Arial";
  x.fillText("23.47", 434, 512);
  x.fillStyle = "#1f2c34"; x.beginPath(); x.roundRect(28, 852, 380, 72, 36); x.fill();
  x.fillStyle = "#8696a0"; x.textAlign = "left"; x.font = "600 34px Arial";
  x.fillText("Ketik pesan", 58, 890);
  x.fillStyle = "#25d366"; x.beginPath(); x.arc(462, 888, 36, 0, 7); x.fill();
  x.fillStyle = "#0b141a"; x.beginPath(); x.moveTo(448, 870); x.lineTo(482, 888); x.lineTo(448, 906); x.closePath(); x.fill();
});
const windowTex = () => canvasTex(768, 960, (x) => {
  const sky = x.createLinearGradient(0, 0, 0, 960);
  sky.addColorStop(0, "#9db8cc"); sky.addColorStop(0.55, "#d8e2e2"); sky.addColorStop(1, "#efdcba");
  x.fillStyle = sky; x.fillRect(0, 0, 768, 960);
  const sun = x.createRadialGradient(560, 190, 10, 560, 190, 240);
  sun.addColorStop(0, "rgba(255,240,200,.95)"); sun.addColorStop(1, "rgba(255,240,200,0)");
  x.fillStyle = sun; x.fillRect(0, 0, 768, 960);
  x.fillStyle = "rgba(255,255,255,.9)";
  for (const [cx, cy, s] of [[170, 150, 1.2], [480, 110, 0.85], [640, 290, 1]] as const)
    for (const [dx, dy, r] of [[0, 0, 62], [58, 10, 46], [-60, 12, 44]] as const) {
      x.beginPath(); x.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.42 * s, 0, 0, 7); x.fill(); }
  x.fillStyle = "#7c8b96";
  for (const [bx, by, bw] of [[-20, 540, 180], [150, 470, 150], [300, 580, 200], [500, 510, 160], [640, 570, 180]] as const)
    x.fillRect(bx, by, bw, 960 - by);
  x.fillStyle = "#54684e";
  for (let i = 0; i < 10; i++) { x.beginPath(); x.ellipse(40 + i * 80, 930, 66, 40, 0, 0, 7); x.fill(); }
});
const nightTex = () => canvasTex(768, 960, (x) => {
  const sky = x.createLinearGradient(0, 0, 0, 960);
  sky.addColorStop(0, "#0d1830"); sky.addColorStop(0.7, "#1b2c4a"); sky.addColorStop(1, "#2c3d5c");
  x.fillStyle = sky; x.fillRect(0, 0, 768, 960);
  for (let i = 0; i < 130; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.13})`;
    x.beginPath(); x.arc((i * 173) % 768, (i * 269) % 700, 1.6 + (i % 3), 0, 7); x.fill(); }
  x.fillStyle = "#f4ead0"; x.beginPath(); x.arc(560, 200, 74, 0, 7); x.fill();
  x.fillStyle = "#16263f"; x.beginPath(); x.arc(596, 178, 64, 0, 7); x.fill();
  x.fillStyle = "#0a1220";
  for (const [bx, by, bw] of [[-20, 620, 180], [150, 540, 150], [300, 650, 200], [500, 580, 160], [640, 640, 180]] as const)
    x.fillRect(bx, by, bw, 960 - by);
  x.fillStyle = "#ffd98f";
  for (let i = 0; i < 26; i++) x.fillRect(30 + (i * 137) % 700, 600 + (i * 89) % 300, 14, 18);
});
const clockTex = () => canvasTex(512, 512, (x) => {
  x.fillStyle = "#f7f1e2"; x.beginPath(); x.arc(256, 256, 240, 0, 7); x.fill();
  x.lineWidth = 22; x.strokeStyle = "#3a2c20"; x.stroke();
  x.fillStyle = "#26355e"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 64px Arial";
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2;
    x.fillText(String(i), 256 + Math.sin(a) * 178, 256 - Math.cos(a) * 178); }
  x.strokeStyle = "#241a16"; x.lineCap = "round";
  x.lineWidth = 26; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 - 62, 256 - 118); x.stroke();
  x.lineWidth = 17; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + 26, 256 - 176); x.stroke();
  x.fillStyle = "#d63a2e"; x.beginPath(); x.arc(256, 256, 20, 0, 7); x.fill();
});
const rugTex = () => canvasTex(1024, 640, (x) => {
  x.fillStyle = "#6e3b2e"; x.fillRect(0, 0, 1024, 640);
  for (let i = 0; i < 3200; i++) { x.fillStyle = `rgba(${110 + (i * 37) % 60},${58 + (i * 53) % 36},40,.18)`;
    x.fillRect((i * 173) % 1024, (i * 269) % 640, 8, 3); }
  x.strokeStyle = "#d9b36a"; x.lineWidth = 12; x.strokeRect(30, 30, 964, 580);
  x.strokeStyle = "rgba(217,179,106,.45)"; x.lineWidth = 5; x.strokeRect(66, 66, 892, 508);
  x.fillStyle = "rgba(255,255,255,.08)";
  for (let i = 0; i < 14; i++) for (let j = 0; j < 9; j++)
    if ((i + j) % 2 === 0) { x.save(); x.translate(110 + i * 62, 95 + j * 56); x.rotate(Math.PI / 4); x.fillRect(-15, -15, 30, 30); x.restore(); }
});
const shaftTex = () => canvasTex(256, 512, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.55, "rgba(255,255,255,.38)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  const side = x.createLinearGradient(0, 0, 256, 0);
  side.addColorStop(0, "rgba(0,0,0,1)"); side.addColorStop(0.22, "rgba(0,0,0,0)");
  side.addColorStop(0.78, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,1)");
  x.globalCompositeOperation = "destination-out"; x.fillStyle = side; x.fillRect(0, 0, 256, 512);
  x.fillStyle = "rgba(0,0,0,.3)";
  for (let i = 0; i < 9; i++) x.fillRect(0, 26 + i * 52, 256, 14);
});

// ---------- world pieces ----------
const PROD_COLS = ["#d63a2e", "#2f62c9", "#d9a441", "#0e7a6e", "#8f2c5f", "#d96c2c", "#37415c", "#5d7a3a", "#c2337b", "#e8e2d4"];
function productRow(g: THREE.Group, y: number, z: number, x0: number, x1: number, seed: number, skip?: [number, number]) {
  let x = x0, i = seed;
  while (x < x1 - 0.12) {
    const w = 0.13 + ((i * 7) % 4) * 0.035, h = 0.26 + ((i * 5) % 3) * 0.09;
    if (!skip || x + w < skip[0] || x > skip[1]) {
      if (i % 5 === 4) { cyl(g, 0.055, 0.055, h, std(PROD_COLS[i % 10], 0.42, 0.35), x + w / 2, y + h / 2, z);
        cyl(g, 0.058, 0.058, 0.03, std("#c8ccd4", 0.3, 0.8), x + w / 2, y + h + 0.015, z); }
      else if (i % 7 === 6) { cyl(g, 0.05, 0.065, h * 0.8, std(PROD_COLS[i % 10], 0.25), x + w / 2, y + h * 0.4, z);
        cyl(g, 0.02, 0.035, h * 0.3, std(PROD_COLS[(i + 3) % 10], 0.3), x + w / 2, y + h * 0.92, z); }
      else { box(g, w, h, 0.2, std(PROD_COLS[i % 10], 0.78), x + w / 2, y + h / 2, z, ((i % 3) - 1) * 0.03);
        box(g, w * 0.82, h * 0.3, 0.012, std("#f7f1e2", 0.85), x + w / 2, y + h * 0.62, z - 0.105); }
    }
    x += w + 0.028; i++;
  }
}
function shelfUnit(g: THREE.Group, x: number, z: number, ry: number, hero: boolean, wood: THREE.Material) {
  const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
  const W = hero ? SHELF.w : 1.5, H = hero ? 2.32 : 2.05;
  for (const dx of [-W / 2, W / 2]) box(s, 0.07, H, 0.46, wood, dx, H / 2, 0);
  box(s, W + 0.14, 0.09, 0.54, wood, 0, H + 0.045, 0);
  box(s, W, H, 0.04, std("#8a6844", 0.88), 0, H / 2, 0.23); // back panel
  const levels = hero ? [0.16, 0.66, SHELF.heroY, 1.72] : [0.16, 0.68, 1.2, 1.66];
  levels.forEach((y, li) => {
    box(s, W, 0.05, 0.48, wood, 0, y, 0);
    box(s, W, 0.07, 0.03, std("#5d4630", 0.8), 0, y - 0.01, -0.25); // price rail
    const isHero = hero && y === SHELF.heroY;
    productRow(s, y + 0.025, -0.02, -W / 2 + 0.08, W / 2 - 0.08, li * 13 + (hero ? 3 : 29), undefined);
    // hero promo shelf dominantly EMPTY: hero level only the 2 dynamic boxes,
    // other levels only sparse ends — the "cuma 2" claim reads instantly
    for (let p = 0; p < 4; p++)
      plane(s, 0.2, 0.1, new THREE.MeshStandardMaterial({ map: priceTex(["Rp12rb", "Rp8rb", "PROMO", "Rp15rb"][p]), roughness: 0.85 }),
        -W / 2 + 0.3 + p * (W - 0.6) / 3, y - 0.01, -0.27, Math.PI);
  });
  return s;
}
function productBox(label: string, bg: string, fg: string): THREE.Group {
  const g = new THREE.Group();
  box(g, 0.42, 0.42, 0.34, std(bg, 0.72), 0, 0, 0);
  plane(g, 0.4, 0.4, new THREE.MeshStandardMaterial({ map: productTex(label, bg, fg), roughness: 0.6 }), 0, 0, -0.176, Math.PI);
  box(g, 0.43, 0.05, 0.35, std("#f2e3c2", 0.85), 0, 0.19, 0); // tape lid
  box(g, 0.1, 0.42, 0.35, std("rgba(255,255,255,1)", 0.85), 0, 0, 0).material =
    new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.22, roughness: 0.6 });
  return g;
}
function cardboardStack(g: THREE.Group, x: number, z: number, n: number, s = 1, ry = 0) {
  const tex = cardboardTex();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.94 });
  for (let i = 0; i < n; i++) {
    const w = (0.62 - (i % 2) * 0.07) * s, h = 0.44 * s;
    const b = box(g, w, h, 0.52 * s, mat, x + ((i % 3) - 1) * 0.03, h / 2 + i * (h + 0.012), z, ry + ((i % 2) ? 0.06 : -0.05));
    box(g, w + 0.01, 0.035, 0.14 * s, std("#8f7550", 0.9), b.position.x, h + i * (h + 0.012), z, b.rotation.y);
  }
}
function plant(g: THREE.Group, x: number, z: number, s = 1) {
  cyl(g, 0.2 * s, 0.26 * s, 0.42 * s, new THREE.MeshPhysicalMaterial({ color: "#9c5a44", roughness: 0.55, clearcoat: 0.35 }), x, 0.21 * s, z);
  cyl(g, 0.03 * s, 0.045 * s, 0.8 * s, std("#5d4a33", 0.9), x, 0.78 * s, z);
  const mats = ["#2c5c38", "#386b42", "#244f30", "#42754a"].map((c) => std(c, 0.68));
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 + (i % 5) * 0.3, r = (0.12 + (i % 5) * 0.07) * s;
    const leaf = mesh(g, new THREE.SphereGeometry(0.15 * s, 10, 8), mats[i % 4],
      x + Math.cos(a) * r, (1.15 + (i % 6) * 0.12) * s, z + Math.sin(a) * r);
    leaf.scale.set(0.34, 1.6, 0.11); leaf.rotation.set(Math.sin(a) * 0.7, a, Math.cos(a) * 0.7);
  }
}

type Dyn = {
  boards: Record<string, THREE.Group>; storyBoard: THREE.Group;
  storyBoardMats: THREE.MeshBasicMaterial[]; boxes: THREE.Group[];
  doorPivot: THREE.Group; stacks: THREE.Group; shop: THREE.Group; home: THREE.Group;
  brain: THREE.Group; calendar: THREE.Group; phone: THREE.Group; money: THREE.Group;
  signMat: THREE.MeshStandardMaterial; dust: THREE.Points; shaftMat: THREE.MeshBasicMaterial;
  pendants: THREE.Group[]; signGroup: THREE.Group; pennantMats: THREE.MeshStandardMaterial[];
  speech: THREE.Group; phoneScreenMat: THREE.MeshBasicMaterial;
  pennants: THREE.Mesh[]; bag: THREE.Group; cafe: THREE.Group; stringLights: THREE.Group;
  cafeChairs: THREE.Group[]; doorFrame: THREE.Object3D; gudangSign: THREE.Object3D;
  poster: THREE.Group; homeSign: THREE.Object3D; gudangInterior: THREE.Group;
  tears: THREE.Group; tearMats: THREE.MeshBasicMaterial[]; phoneGlow: THREE.Sprite; phoneLight: THREE.PointLight;
};

function buildWorld(logoTex: THREE.Texture): { group: THREE.Group; dyn: Dyn } {
  const g = new THREE.Group();
  const floorSet = pbrSet("wood_floor", "2k"), wallSet = pbrSet("beige_wall_001", "2k"),
    deskSet = pbrSet("oak_veneer_01", "2k"), carpetSet = pbrSet("dirty_carpet", "2k");
  const wood = pbr(deskSet, 1.2, 0.8, "#c8a878", 0.7, 0.7, 0.2);
  const darkWood = pbr(deskSet, 1.4, 0.9, "#9a744c", 0.78, 0.55);

  // floor + aisle rug
  const floor = plane(g, 17, 15, pbr(floorSet, 3.1, 2.8, "#d9bfa0", 0.46, 1.05, 0.55), 0, 0, 1.4, 0, -Math.PI / 2);
  floor.receiveShadow = true;
  const carpetNor = carpetSet.nor.clone(); carpetNor.needsUpdate = true; carpetNor.repeat.set(7, 4.5);
  const rug = plane(g, 4.6, 3.0, new THREE.MeshPhysicalMaterial({ map: rugTex(), normalMap: carpetNor,
    normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.99, envMapIntensity: 0.22 }), 0, 0.014, 0.35, 0, -Math.PI / 2);
  rug.receiveShadow = true;

  // back wall around the left window opening (sun really enters there);
  // architecture does not cast (film cheat, kantor_realistis) so character
  // silhouettes form toward camera. Gudang doorway right is a dark recess.
  const seg = (w: number, h: number, x: number, y: number) =>
    box(g, w, h, 0.18, pbr(wallSet, Math.max(0.7, w * 0.42), Math.max(0.7, h * 0.42), "#f6ecd9", 0.94, 0.4), x, y, 3.05);
  seg(11, 1.35, 0, 0.675); seg(11, 2.5, 0, 5.35);
  seg(2.5, 2.75, -4.25, 2.725); seg(4.35, 2.75, -0.05, 2.725); seg(1.55, 2.75, 4.72, 2.725);
  seg(0.87, 2.75, 3.52, 2.725); seg(1.5, 1.38, 2.5, 3.41); // tutup celah langit di sekitar pintu
  // window left: view, mullions, blinds, sill
  plane(g, 1.75, 2.6, new THREE.MeshBasicMaterial({ map: windowTex(), color: "#e8e2d4" }), -2.15, 2.72, 3.12, Math.PI);
  box(g, 1.95, 2.8, 0.1, std("#5d4630", 0.7), -2.15, 2.72, 3.0).castShadow = false;
  plane(g, 1.72, 2.58, new THREE.MeshBasicMaterial({ map: windowTex(), color: "#f2ead8" }), -2.15, 2.72, 2.94, Math.PI);
  for (const dx of [-0.43, 0, 0.43]) box(g, 0.045, 2.58, 0.05, std("#3a332c", 0.42, 0.55), -2.15 + dx, 2.72, 2.92);
  box(g, 1.72, 0.045, 0.05, std("#3a332c", 0.42, 0.55), -2.15, 2.72, 2.92);
  box(g, 2.0, 0.07, 0.24, darkWood, -2.15, 1.38, 2.88);
  for (let i = 0; i < 7; i++) {
    const slat = box(g, 1.66, 0.055, 0.012, new THREE.MeshStandardMaterial({ color: "#efe4cc", roughness: 0.8,
      emissive: "#ffdfae", emissiveIntensity: 0.18 }), -2.15, 3.9 - i * 0.115, 2.9);
    slat.rotation.x = 0.55;
  }
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#f0e3cb", 0.94, 0.4), -3.85, 3.3, 0.3).castShadow = false;
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#ecdec4", 0.94, 0.4), 4.0, 3.3, 0.3).castShadow = false;
  box(g, 11, 0.14, 9, std("#f6efdd", 0.95), 0, 4.82, 0.3).castShadow = false;
  for (const bz of [-1.4, 0.6, 2.6]) box(g, 11, 0.2, 0.24, darkWood, 0, 4.66, bz).castShadow = false;
  // wainscot + trim + Gen plaque (in-world logo, modest size) + posters
  box(g, 11, 0.85, 0.06, darkWood, 0, 0.425, 2.94);
  box(g, 11, 0.08, 0.09, std("#c9a35c", 0.32, 0.85), 0, 0.88, 2.92);
  // REAL round Gen logo plaque (Falken: logo, bukan tulisan) — modest size
  const plaque = genPlaque(logoTex, 0.62); plaque.position.set(1.08, 3.0, 2.9); g.add(plaque);
  const poster = new THREE.Group(); g.add(poster);
  box(poster, 0.6, 0.82, 0.05, std("#5d4630", 0.65), 0.05, 3.1, 2.92);
  plane(poster, 0.5, 0.72, new THREE.MeshStandardMaterial({ map: posterTex("KOPI", "MALAM INI", "#c2337b"), roughness: 0.58 }), 0.05, 3.1, 2.89, Math.PI);

  const shop = new THREE.Group(); g.add(shop);
  // hero shelf + side shelves (dense world, hero level nearly empty)
  shelfUnit(shop, SHELF.x, SHELF.z, 0, true, wood);
  shelfUnit(shop, -2.95, 1.05, 0.62, false, darkWood);
  shelfUnit(shop, 3.05, 0.95, -0.58, false, darkWood);
  // small shelf-edge tag "SISA 2 LAGI!" (the tulisan kecil) — the ONE big
  // whole board in frame is the pop board; no second cropped sign behind it
  const signGroup = new THREE.Group();
  signGroup.position.set(SHELF.x, 2.62, SHELF.z - 0.3); shop.add(signGroup);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex(), emissive: "#ffffff",
    emissiveMap: signTex(), emissiveIntensity: 0.25, roughness: 0.55 });
  box(signGroup, 0.78, 0.3, 0.04, std("#7e1f16", 0.7), 0, 0, 0.025);
  plane(signGroup, 0.74, 0.27, signMat, 0, 0, 0, Math.PI);
  for (const dx of [-0.3, 0.3]) cyl(signGroup, 0.008, 0.008, 0.16, std("#454b58", 0.35, 0.8), dx, 0.22, 0);
  // kasir left: counter, register, scale, jar, bags
  const kasir = new THREE.Group(); kasir.position.set(-1.92, 0, 1.02); shop.add(kasir);
  box(kasir, 1.5, 0.92, 0.62, wood, 0, 0.46, 0);
  box(kasir, 1.58, 0.06, 0.7, darkWood, 0, 0.95, 0);
  box(kasir, 1.3, 0.5, 0.03, pbr(deskSet, 1.2, 0.5, "#a67c52", 0.8, 0.5), 0, 0.45, -0.32);
  box(kasir, 0.46, 0.34, 0.4, std("#2c3038", 0.45, 0.3), -0.38, 1.15, 0.05);
  plane(kasir, 0.36, 0.2, new THREE.MeshStandardMaterial({ emissive: "#7dffb0", emissiveIntensity: 0.5, color: "#123a2a", roughness: 0.4 }),
    -0.38, 1.24, -0.16, Math.PI);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++)
    box(kasir, 0.055, 0.02, 0.055, std(PROD_COLS[(r * 5 + c) % 10], 0.55), -0.55 + c * 0.085, 1.0, -0.12 + r * 0.085);
  cyl(kasir, 0.16, 0.19, 0.1, std("#9aa3b0", 0.3, 0.85), 0.42, 1.03, 0); // scale pan base
  cyl(kasir, 0.2, 0.13, 0.07, std("#c8ccd4", 0.25, 0.9), 0.42, 1.16, 0);
  ball(kasir, 0.075, std("#d96c2c", 0.55), 0.36, 1.24, 0.02); ball(kasir, 0.07, std("#e8a13a", 0.55), 0.5, 1.23, -0.05);
  cyl(kasir, 0.11, 0.11, 0.3, new THREE.MeshPhysicalMaterial({ color: "#bcd9e8", roughness: 0.12, transparent: true, opacity: 0.55, clearcoat: 0.6 }), 0.68, 1.13, 0.12);
  for (let i = 0; i < 6; i++) ball(kasir, 0.035, std(PROD_COLS[i % 10], 0.4), 0.68 + ((i % 3) - 1) * 0.05, 1.05 + Math.floor(i / 3) * 0.07, 0.12);
  for (let i = 0; i < 4; i++) box(kasir, 0.3, 0.4, 0.02, std("#f2e3c2", 0.9), -0.95 + i * 0.015, 0.62, -0.2, 0.1 * i); // paper bags
  // crates, sacks, bottles foreground edges (never over faces/boards)
  cardboardStack(shop, -2.6, -0.85, 2, 0.95, 0.3);
  cardboardStack(shop, 2.75, -1.0, 3, 0.9, -0.25);
  for (const [sx, sz, col] of [[-2.15, -1.25, "#cbb894"], [2.25, -1.45, "#b7a37e"]] as const) {
    const sack = ball(shop, 0.34, pbr(pbrSet("rough_linen", "2k"), 2.4, 2.4, col, 0.97, 0.3), sx, 0.3, sz, 0.95);
    sack.scale.x = 0.9; cyl(shop, 0.13, 0.17, 0.16, std(col, 0.95), sx, 0.62, sz);
  }
  plant(shop, -3.15, 1.95, 1.05); plant(shop, 3.35, 1.75, 0.9); plant(shop, -3.3, -1.7, 1.25);
  // hanging promo pennants across the top (lived-in UMKM)
  const pennantMats: THREE.MeshStandardMaterial[] = []; const pennants: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const px = -2.6 + i * 0.52, py = 3.95 - Math.sin((i / 10) * Math.PI) * 0.28;
    const fm = std(PROD_COLS[i % 10], 0.85); fm.transparent = true; pennantMats.push(fm);
    const flag = mesh(shop, new THREE.ConeGeometry(0.15, 0.34, 3), fm, px, py, 1.15, Math.PI, 0, 0);
    flag.scale.z = 0.18; pennants.push(flag);
  }

  // gudang: dark recess + faint interior stacks + hinged door + sign
  const gudang = new THREE.Group(); g.add(gudang);
  box(gudang, 1.3, 2.75, 0.1, std("#171310", 1), 2.5, 1.375, 3.55).castShadow = false;
  box(gudang, 0.1, 2.75, 0.7, std("#241c16", 1), 1.88, 1.375, 3.2).castShadow = false;
  box(gudang, 0.1, 2.75, 0.7, std("#241c16", 1), 3.12, 1.375, 3.2).castShadow = false;
  const gudangInterior = new THREE.Group(); gudang.add(gudangInterior);
  cardboardStack(gudangInterior, 2.72, 3.28, 5, 0.92, 0.1); // faint inside kafe; hilang di rumah
  cardboardStack(gudangInterior, 2.18, 3.38, 3, 0.85, -0.15);
  const doorFrame = box(gudang, 1.42, 2.9, 0.14, std("#5d4630", 0.75), 2.5, 1.45, 2.96); // slab kafe; disembunyikan saat pintu rumah terbuka
  doorFrame.castShadow = false;
  const doorPivot = new THREE.Group(); doorPivot.position.set(1.92, 0, 2.9); gudang.add(doorPivot);
  box(doorPivot, 1.16, 2.72, 0.08, pbr(deskSet, 0.9, 2.0, "#8a6844", 0.82, 0.45), 0.58, 1.36, 0);
  box(doorPivot, 0.86, 1.05, 0.03, std("#6e4f30", 0.85), 0.58, 1.95, -0.055);
  box(doorPivot, 0.86, 0.85, 0.03, std("#6e4f30", 0.85), 0.58, 0.62, -0.055);
  ball(doorPivot, 0.05, std("#d9b36a", 0.3, 0.85), 1.02, 1.32, -0.09);
  const gudangSign = plane(gudang, 0.92, 0.3, new THREE.MeshStandardMaterial({ map: canvasTex(640, 210, (x) => {
    x.fillStyle = "#37415c"; x.beginPath(); x.roundRect(6, 6, 628, 198, 28); x.fill();
    x.fillStyle = "#fff"; x.font = "900 96px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("KOPI", 320, 108); }), roughness: 0.6 }), 2.5, 3.08, 2.88, Math.PI);
  // towering stacks (storyboard reveal; hidden/scaled in Bagian 1)
  const stacks = new THREE.Group(); g.add(stacks);
  cardboardStack(stacks, 2.55, 2.15, 7, 1.05, 0.12);
  cardboardStack(stacks, 1.85, 2.5, 6, 0.95, -0.1);
  cardboardStack(stacks, 3.25, 2.45, 8, 1.0, 0.05);
  cardboardStack(stacks, 2.5, 1.45, 4, 0.9, 0.3);

  // home set: SOFA tengah tempat Raka duduk (bukan kursi), meja samping,
  // lampu lantai, pintu rumah kanan-belakang. Proporsi mengikuti karakter:
  // bantalan sofa top 0.40 = pinggul Raka duduk (hipsY 0.80 D x 0.5).
  const home = new THREE.Group(); home.visible = false; g.add(home);
  const sofaMat = pbr(pbrSet("leather_white", "2k"), 2.2, 2.2, "#4d6a7d", 0.8, 0.6, 0.18);
  const cushionMat = pbr(pbrSet("rough_linen", "2k"), 2.6, 2.6, "#7d97a8", 0.95, 0.35);
  box(home, 2.05, 0.3, 0.68, sofaMat, 0, 0.19, 1.04);                    // base sofa
  for (const dx of [-0.48, 0.48]) box(home, 0.9, 0.14, 0.6, cushionMat, dx, 0.33, 1.0); // bantalan duduk top 0.40
  box(home, 2.05, 0.62, 0.22, sofaMat, 0, 0.65, 1.42);                   // sandaran punggung
  for (const dx of [-0.48, 0.48]) box(home, 0.88, 0.5, 0.14, cushionMat, dx, 0.66, 1.3); // bantalan sandaran
  for (const dx of [-1.08, 1.08]) box(home, 0.24, 0.42, 0.72, sofaMat, dx, 0.42, 1.05); // sandaran tangan
  for (const dx of [-0.92, 0.92]) for (const dz of [0.78, 1.3])
    cyl(home, 0.035, 0.045, 0.09, darkWood, dx, 0.045, dz);              // kaki sofa
  box(home, 0.52, 0.34, 0.12, std("#c9a35c", 0.9), -0.72, 0.52, 1.22).rotation.z = 0.16; // bantal kecil
  box(home, 0.46, 0.3, 0.11, std("#8f2c5f", 0.9), 0.78, 0.5, 1.24).rotation.z = -0.13;
  // meja kecil depan-kanan sofa (tidak menghalangi kaki/jalur masuk)
  box(home, 0.95, 0.06, 0.52, wood, 1.02, 0.34, 0.12);
  for (const dx of [-0.4, 0.4]) for (const dz of [-0.2, 0.2])
    cyl(home, 0.028, 0.028, 0.32, darkWood, 1.02 + dx, 0.16, 0.12 + dz);
  cyl(home, 0.05, 0.04, 0.11, std("#d63a2e", 0.4), 0.82, 0.43, 0.02);
  cyl(home, 0.025, 0.025, 1.35, std("#2c3038", 0.45, 0.5), -1.62, 0.68, 1.42);
  cyl(home, 0.15, 0.22, 0.32, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 0.85, roughness: 0.7 }), -1.62, 1.48, 1.42);
  const lampGlow = new THREE.PointLight("#ffc98a", 0.7, 5.5, 1.8); lampGlow.position.set(-1.62, 1.42, 1.3); home.add(lampGlow);
  plant(home, -2.55, -0.55, 1.05);
  box(home, 15, 7.5, 0.18, std("#141a26", 1), 0, 3.2, -6.4).castShadow = false; // dinding jauh gelap (anti langit di POV)
  // label pintu rumah di atas pintu masuk
  const homeSign = plane(home, 0.92, 0.3, new THREE.MeshStandardMaterial({ map: canvasTex(640, 210, (x) => {
    x.fillStyle = "#26355e"; x.beginPath(); x.roundRect(6, 6, 628, 198, 28); x.fill();
    x.fillStyle = "#fff"; x.font = "900 92px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("RUMAH", 320, 108); }), roughness: 0.6 }), 2.5, 3.08, 2.88, Math.PI);
  // kamar gelap: jendela malam bulan, jam dinding, kasur, buku
  plane(home, 1.72, 2.58, new THREE.MeshBasicMaterial({ map: nightTex(), color: "#b9c8e2" }), -2.15, 2.72, 2.9, Math.PI);
  cyl(home, 0.34, 0.34, 0.06, std("#3a2c20", 0.6), -0.85, 3.05, 2.9, 0, Math.PI / 2);
  plane(home, 0.64, 0.64, new THREE.MeshStandardMaterial({ map: clockTex(), transparent: true, roughness: 0.6 }), -0.85, 3.05, 2.86, Math.PI);
  const bed = new THREE.Group(); bed.position.set(-2.6, 0, 1.15); bed.rotation.y = 0.5; home.add(bed);
  box(bed, 1.7, 0.3, 0.95, darkWood, 0, 0.22, 0);
  box(bed, 1.62, 0.22, 0.88, std("#dfe6ee", 0.95), 0, 0.46, 0);
  box(bed, 1.05, 0.14, 0.9, std("#37506e", 0.95), 0.26, 0.56, 0);
  box(bed, 0.5, 0.16, 0.62, std("#f7f1e2", 0.95), -0.52, 0.6, 0);
  box(bed, 0.09, 0.85, 0.95, darkWood, -0.88, 0.55, 0);
  for (let i = 0; i < 4; i++) box(home, 0.3, 0.05 + i * 0.008, 0.22, std(PROD_COLS[i * 2 + 1], 0.8), 1.18, 0.4 + i * 0.055, 0.18, i * 0.22);
  // plakat Gen kafe tetap satu-satunya logo (hindari dobel di kamar)

  // brain thought (frasa 14), calendar (12/15/19), phone (19), money (7)
  const brain = new THREE.Group(); brain.visible = false; g.add(brain);
  const brainMat = new THREE.MeshPhysicalMaterial({ color: "#e88bb0", roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.35 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ball(brain, 0.13 + (i % 3) * 0.035, brainMat, Math.cos(a) * 0.3, Math.sin(a) * 0.2 + ((i % 2) ? 0.06 : -0.02), Math.sin(a * 2) * 0.12);
  }
  ball(brain, 0.3, brainMat, 0, 0, 0, 0.82);
  for (let i = 0; i < 3; i++) ball(brain, 0.05 - i * 0.012, std("#ffffff", 0.6), -0.28 - i * 0.16, -0.42 - i * 0.15, 0);
  const calendar = new THREE.Group(); calendar.visible = false; g.add(calendar);
  box(calendar, 0.72, 0.92, 0.04, std("#5d4630", 0.7), 0, 0, 0.03);
  plane(calendar, 0.66, 0.85, new THREE.MeshStandardMaterial({ map: calendarTex(), roughness: 0.65 }), 0, 0, 0, Math.PI);
  cyl(calendar, 0.025, 0.025, 1.15, darkWood, 0, -1.0, 0.05);
  const phone = new THREE.Group(); phone.visible = false; g.add(phone);
  box(phone, 0.2, 0.4, 0.022, std("#171a20", 0.35, 0.3), 0, 0, 0);
  const phoneScreenMat = new THREE.MeshBasicMaterial({ map: messageTex(), toneMapped: false, transparent: true, opacity: 0 });
  plane(phone, 0.182, 0.375, phoneScreenMat, 0, 0, -0.013, Math.PI);
  const money = new THREE.Group(); money.visible = false; g.add(money);
  for (let i = 0; i < 7; i++)
    box(money, 0.3, 0.012, 0.15, std(i % 2 ? "#9ad67f" : "#7fc46a", 0.85), (i - 3) * 0.045, i * 0.014, (i % 3) * 0.03, (i - 3) * 0.16);
  for (let i = 0; i < 8; i++) cyl(money, 0.035, 0.035, 0.012, std("#d9b36a", 0.3, 0.9), 0.3 + (i % 4) * 0.08, 0.01 + Math.floor(i / 4) * 0.014, 0.12);

  // light shafts + dust from the window
  const shaftMat = new THREE.MeshBasicMaterial({ color: "#ffd98f", map: shaftTex(), transparent: true, opacity: 0.15,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (const ry of [0.34, -0.28]) {
    const shaft = plane(g, 1.8, 4.9, shaftMat, -1.45, 1.72, 1.25, ry, 0);
    shaft.rotation.x = 0.66; shaft.rotation.z = 0.3; shaft.renderOrder = 5;
  }
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(320 * 3);
  for (let i = 0; i < 320; i++) {
    const t = ((i * 167) % 100) / 100;
    dustPos[i * 3] = -2.15 + t * 1.7 + (((i * 137) % 120) - 60) / 100;
    dustPos[i * 3 + 1] = 3.6 - t * 3.2 + (((i * 211) % 70) - 35) / 100;
    dustPos[i * 3 + 2] = 2.7 - t * 2.9 + (((i * 89) % 80) - 40) / 100;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: "#ffedb8", size: 0.021,
    transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.renderOrder = 6; g.add(dust);
  // pendant lamps
  const pendants: THREE.Group[] = [];
  for (const lx of [-1.35, 0.75]) {
    const p = new THREE.Group(); p.position.set(lx, 4.72, 0.75); g.add(p); pendants.push(p);
    cyl(p, 0.014, 0.014, 1.0, std("#2c3038", 0.5, 0.4), 0, -0.5, 0);
    mesh(p, new THREE.ConeGeometry(0.36, 0.32, 26, 1, true),
      new THREE.MeshStandardMaterial({ color: "#2c4f57", roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide }), 0, -1.08, 0);
    const bulb = ball(p, 0.085, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 2.4 }), 0, -1.22, 0);
    bulb.castShadow = false;
    const pl = new THREE.PointLight("#ffc98a", 0.85, 6.5, 1.8); pl.position.set(0, -1.28, 0); p.add(pl);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca7a",
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.38 }));
    halo.scale.setScalar(1.1); halo.position.set(0, -1.23, 0); p.add(halo);
  }
  for (const [ax, az, ar] of [[SHELF.x, 1.55, 1.15], [-1.92, 1.0, 1.0], [-2.85, 0.55, 0.95], [2.95, 0.35, 0.95], [2.5, 2.2, 0.9]] as const)
    contactShadow(g, ax, 0.025, az, ar, ar * 0.7, 0.4);

  // Raka's shopping bag: hangs from his left hand, pendulum follow-through
  const bag = new THREE.Group(); g.add(bag);
  const bagMat = new THREE.MeshPhysicalMaterial({ color: "#0e7a6e", roughness: 0.62, clearcoat: 0.3 });
  box(bag, 0.3, 0.36, 0.15, bagMat, 0, -0.32, 0);
  box(bag, 0.32, 0.06, 0.17, std("#0b5f56", 0.7), 0, -0.16, 0);
  ball(bag, 0.055, std("#f2e3c2", 0.6), 0, -0.32, -0.08, 1);
  for (const dx of [-0.11, 0.11])
    tube(bag, new THREE.Vector3(dx, -0.14, 0), new THREE.Vector3(dx * 0.4, 0.02, 0), 0.014, 0.014, std("#083f39", 0.7));
  ball(bag, 0.055, std("#d96c2c", 0.55), -0.07, -0.12, 0); ball(bag, 0.05, std("#e8a13a", 0.55), 0.06, -0.13, 0.02);
  const cafe = new THREE.Group(); g.add(cafe);
  // cafe tongkrongan: round tables, stools, cups in front of the circle
  for (const [tx, tz, tr] of [[0, -0.25, 0.62], [-1.75, -0.75, 0.48], [1.8, -0.7, 0.48]] as const) {
    cyl(cafe, tr, tr, 0.06, wood, tx, 0.6, tz);
    cyl(cafe, 0.05, 0.07, 0.58, darkWood, tx, 0.3, tz);
    cyl(cafe, 0.3, 0.34, 0.05, darkWood, tx, 0.03, tz);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + tx;
      cyl(cafe, 0.055, 0.045, 0.1, std(PROD_COLS[(i + 2) % 10], 0.4), tx + Math.cos(a) * tr * 0.55, 0.68, tz + Math.sin(a) * tr * 0.55);
      cyl(cafe, 0.09, 0.09, 0.02, std("#f7f1e2", 0.7), tx + Math.cos(a) * tr * 0.55, 0.635, tz + Math.sin(a) * tr * 0.55);
    }
    ball(cafe, 0.09, std("#d96c2c", 0.55), tx + 0.12, 0.7, tz - 0.08);
    ball(cafe, 0.08, std("#e8a13a", 0.55), tx - 0.14, 0.69, tz + 0.1);
  }
  for (const [sx, sz] of [[-0.75, -0.35], [0.78, -0.3], [-1.35, 0.75], [1.4, 0.8], [-0.35, 1.05], [0.42, 1.08]] as const) {
    cyl(cafe, 0.24, 0.24, 0.07, darkWood, sx, 0.34, sz);
    for (let i = 0; i < 3; i++) { const a = i * 2.1;
      cyl(cafe, 0.025, 0.025, 0.34, std("#2c3038", 0.45, 0.5), sx + Math.cos(a) * 0.16, 0.17, sz + Math.sin(a) * 0.16); }
  }
  const stringLights = new THREE.Group(); g.add(stringLights);
  // string lights across the cafe
  for (let i = 0; i < 13; i++) {
    const lx = -3 + i * 0.5, ly = 3.55 - Math.sin((i / 12) * Math.PI) * 0.35;
    const bulb = ball(stringLights, 0.045, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 2.2 }), lx, ly, 0.2);
    bulb.castShadow = false;
  }
  // KURSI ber-sandaran: semua duduk menempel ergonomis (seat 0.52, kaki lantai)
  const chairAt = (cx: number, cz: number, col: string, parent: THREE.Group = g) => {
    const ch = new THREE.Group(); ch.position.set(cx, 0, cz); parent.add(ch);
    box(ch, 0.58, 0.07, 0.5, std(col, 0.72), 0, 0.34, 0);                  // seat top 0.375 = hips hem
    box(ch, 0.56, 0.62, 0.07, std(col, 0.72), 0, 0.72, 0.27);              // backrest behind body
    box(ch, 0.5, 0.1, 0.05, darkWood, 0, 1.06, 0.27);
    for (const dx of [-0.24, 0.24]) for (const dz of [-0.22, 0.22])
      cyl(ch, 0.028, 0.028, 0.34, darkWood, dx, 0.17, dz);
    for (const dx of [-0.24, 0.24]) cyl(ch, 0.026, 0.026, 0.72, darkWood, dx, 0.68, 0.27);
    box(ch, 0.52, 0.04, 0.04, darkWood, 0, 0.12, -0.22);                   // foot bar
    return ch;
  };
  const cafeChairs = [chairAt(0, 0.58, "#0e7a6e"),
    chairAt(-1.18, 0.35, "#e07b1e"), chairAt(1.18, 0.39, "#c2337b"),
    chairAt(-0.82, 1.31, "#2f62c9"), chairAt(0.88, 1.35, "#d9a441")];
  // Raka duduk di sofa home (bukan kursi kamar lagi)
  // dynamic product boxes (2 hero + extras for storyboard shelf6/held4)
  const boxDefs: [string, string][] = [["KOPI", "#0e7a6e"], ["SABUN", "#c2337b"], ["TEH", "#d9a441"],
    ["SUSU", "#2f62c9"], ["MIE", "#d96c2c"], ["GULA", "#8f2c5f"]];
  const boxes = boxDefs.map(([label, col]) => { const b = productBox(label, col, col); g.add(b); return b; });

  // pop boards Bagian 1 + one storyboard board (texture per phrase)
  const mkBoard = (mat: THREE.Material) => {
    const b = new THREE.Group(); b.position.set(...BOARD_POS); b.visible = false; g.add(b);
    plane(b, BOARD_W, BOARD_W * 340 / 1024, mat, 0, 0, 0, Math.PI);
    return b;
  };
  const boards: Record<string, THREE.Group> = {};
  for (const [name, def] of Object.entries(BOARDS))
    boards[name] = mkBoard(new THREE.MeshBasicMaterial({ map: boardTex(def.lines[0], def.lines[1], def.bg), transparent: true, toneMapped: false }));
  const storyBoardMats = [new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false })];
  const storyBoard = mkBoard(storyBoardMats[0]);
  // balon kata Tio: putih berekor, bukan papan merah
  const speech = new THREE.Group(); speech.position.set(...SPEECH.pos); speech.visible = false; g.add(speech);
  plane(speech, SPEECH.w, SPEECH.w * 560 / 1024,
    new THREE.MeshBasicMaterial({ map: speechTex(SPEECH.lines[0], SPEECH.lines[1]), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);


  // mata berkaca realistis (revisi Falken: nangis kurang realistis):
  // BUKAN tetes biru kartun — garis air (meniscus) tipis menggenang di
  // kelopak bawah, kelopak basah kemerahan samar, titik kilau kecil di
  // mata, manik mungil di sudut dalam, dan satu jejak air sangat tipis
  // yang turun pelan di pipi lalu memudar.
  const tears = new THREE.Group(); tears.visible = false; g.add(tears);
  const tearMats: THREE.MeshBasicMaterial[] = [];
  const tearPart = (color: string, base: number, r: number,
    sx: number, sy: number, x: number, y: number, z = 0, order = 20) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, depthTest: false });
    m.userData.base = base; tearMats.push(m);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m);
    mesh.scale.set(sx, sy, 0.22); mesh.position.set(x, y, z); mesh.renderOrder = order; tears.add(mesh);
    return mesh;
  };
  for (const dx of [-0.075, 0.075]) {
    const inner = dx < 0 ? 1 : -1; // arah hidung
    // genangan tipis di garis kelopak bawah (paling terbaca sebagai berkaca)
    tearPart("#eaf6fc", 0.68, 0.014, 2.05, 0.34, dx, -0.018, -0.002);
    // tepi gelap tipis di bawah genangan supaya garis air terbaca di kulit pucat
    tearPart("#7fa8bc", 0.34, 0.013, 1.9, 0.20, dx, -0.027, -0.001);
    // kelopak bawah basah: sheen kulit kemerahan sangat samar di bawahnya
    tearPart("#eec3ae", 0.28, 0.013, 1.75, 0.24, dx, -0.029, 0.001);
    // titik kilau mungil di permukaan mata
    tearPart("#ffffff", 0.9, 0.005, 1, 1, dx + 0.017, -0.005, -0.012, 21);
    // manik air mungil di sudut dalam mata, belum jatuh
    tearPart("#e8f4fb", 0.72, 0.007, 0.95, 0.72, dx + inner * 0.030, -0.021, -0.004, 21);
  }
  // satu jejak tipis turun pelan (bukan tetes): lebar ~1/3 versi lama,
  // hampir bening, memudar sebelum mencapai mulut
  const slide = tearPart("#e4f1f9", 0.38, 0.009, 0.34, 2.5, 0.066, -0.038, 0.002);
  slide.name = "slide";
  // cahaya layar HP menyala di sofa (glow + light, layar sendiri tengkurap)
  const phoneGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#bfe0ff",
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  phoneGlow.scale.setScalar(0.85); g.add(phoneGlow);
  const phoneLight = new THREE.PointLight("#a8ccff", 0, 2.6, 1.8); g.add(phoneLight);
  // architecture must not shadow the characters (silhouette cheat, as kantor)
  g.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  g.traverse((o) => {
    const mm = o as THREE.Mesh;
    if (!mm.isMesh) return;
    mm.getWorldPosition(wp);
    if (wp.z > 2.55) mm.castShadow = false;
  });
  return { group: g, dyn: { boards, storyBoard, storyBoardMats, boxes, doorPivot, stacks,
    shop, home, brain, calendar, phone, money, signMat, dust, shaftMat, pendants, signGroup, pennantMats, pennants, bag, speech, phoneScreenMat, cafe, stringLights, cafeChairs, doorFrame, gudangSign, poster, homeSign, gudangInterior, tears, tearMats, phoneGlow, phoneLight } };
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
  const contact = contactShadow(g, fx, 0.04, fz - 0.04, 0.44, 0.34, 0.6);
  contact.renderOrder = 2;
  // trousers + shoes only — NO shirt sleeves (Falken 17 Dec)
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
  // volume-preserving squash & stretch about the feet (kucing pattern):
  // squashed = wider, stretched = narrower; soles stay planted
  const sq = clampRange(squash, 0.84, 1.14);
  g.scale.set(1 + (1 - sq) * 0.38, sq, 1 + (1 - sq) * 0.22);
  // dynamic hair tuft: crown locks trail the travel (follow-through)
  const hairCol = (cast.style.hair as { color?: string } | undefined)?.color ?? "#26221f";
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
  chars.add(g);
  return g;
}

const Inner: React.FC<{ mode: "b4" | "story" }> = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.18; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#3a2c20");
    scene.fog = new THREE.Fog("#3a2c20", 11, 23);
    const L = mountLights(scene, gl);
    const cool = new THREE.DirectionalLight("#bcd4f2", 0.22); // cool fill vs warm sun
    cool.position.set(-4, 3.2, -6); scene.add(cool, cool.target);
    scene.add(new THREE.HemisphereLight("#fff1d8", "#6e5236", 0.27)); // shadows soft, detail kept
    const logo = loadGenLogo(staticFile("logo-gen.png"));
    const world = buildWorld(logo.tex); scene.add(world.group);
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); scene.add(chars);
    return { L, chars, dyn: world.dyn,
      load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); await logo.ready; } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and PBR textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const spec = null as null | { cam: ReturnType<typeof cinemaCam>; home?: boolean; stacks: number; door: number; signGlow?: boolean; board: unknown; shelfBoxes: number; held: number; chars: { id: string }[]; brain?: boolean; calendar?: boolean; phone?: boolean; money?: boolean };
  const s = spec ? spec.cam : cinemaCam(F);
  cam.position.set(s.pos[0] + (spec ? 0.03 * Math.sin(F * 1.7) : 0), s.pos[1], s.pos[2]);
  cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.rotation.z += THREE.MathUtils.degToRad(s.roll);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  W.L.blend("afternoon", "afternoon", 0);
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set("#ffb37a"); W.L.light.sun.intensity = 4.6;
  W.L.light.sun.shadow.radius = 2.2; // soft edge, silhouette still readable
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.58; // fill lifts shadows: detail not swallowed
  scene.environmentIntensity = 0.34;
  W.L.light.fit(cam, 11, 5.5); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  const d = W.dyn;
  // ---- dynamic state per mode ----
  let charList: { cast: CastMember; pose: Pose3; squash?: number; hairLag?: number; opacity?: number }[] = [];
  if (spec) {
    charList = [];
  } else {
    // Bagian 4: kontinuitas kamar gelap + sofa biru akhir Bagian 3 v5.
    // Kafe/teman tidak ada; pintu rumah tertutup; lampu lantai + bulan.
    d.shop.visible = false; d.home.visible = true; d.stacks.visible = false;
    d.cafe.visible = false; d.stringLights.visible = false;
    d.cafeChairs.forEach((ch) => { ch.visible = false; });
    d.pendants.forEach((pd) => { pd.visible = false; });
    d.poster.visible = false; d.gudangSign.visible = false;
    d.doorFrame.visible = false; d.gudangInterior.visible = false;
    d.doorPivot.rotation.y = 0;
    d.signGroup.visible = false; d.storyBoard.visible = false; d.speech.visible = false;
    d.brain.visible = d.calendar.visible = d.money.visible = false;
    d.boxes.forEach((b) => { b.visible = false; });
    d.bag.visible = false;
    for (const b of Object.values(d.boards)) b.visible = false; // tanpa papan/CTA menutupi wajah akhir
    gl.toneMappingExposure = 0.66;
    (d.dust.material as THREE.PointsMaterial).opacity = 0.07;
    W.L.light.sun.intensity = 0.28; W.L.light.sky.intensity = 0.14;
    scene.background = new THREE.Color("#0d1420");
    if (scene.fog) scene.fog.color.set("#0d1420");
    // HP: tengkurap gelap di sofa -> menyala (glow) -> diambil -> layar
    // tampil hanya saat kamera orbit menyoroti HP (POV) -> pangkuan
    const ph = phoneState4(F);
    d.phone.visible = true;
    d.phone.position.set(...ph.pos);
    d.phone.rotation.set(...ph.rot);
    d.phone.scale.setScalar(1);
    d.phoneScreenMat.opacity = ph.screen;
    d.phoneGlow.position.set(ph.pos[0], ph.pos[1] + 0.05, ph.pos[2]);
    (d.phoneGlow.material as THREE.SpriteMaterial).opacity = 0.55 * ph.glow;
    d.phoneLight.position.set(ph.pos[0], ph.pos[1] + 0.22, ph.pos[2] - 0.1);
    d.phoneLight.intensity = 1.5 * ph.glow + 0.55 * ph.screen;
    // mata berkaca realistis: genangan kelopak menguat perlahan di
    // close-up akhir; jejak tipis turun sangat pelan lalu memudar
    const segL = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (F - a) / (b - a))); return t * t * (3 - 2 * t); };
    const tearK = segL(262, 308); // hanya saat kamera kembali ke depan: menempel wajah, tidak melayang di POV
    d.tears.visible = tearK > 0.01;
    d.tears.position.set(0.008 * Math.sin(F * 0.06), 1.12 + 0.006 * Math.sin(F * 0.09), 0.62);
    // getar halus permukaan air (menahan tangis), bukan goyangan kartun
    d.tears.scale.set(1, 1 + 0.035 * Math.sin(F * 0.55) * tearK, 1);
    const last = d.tearMats.length - 1;
    d.tearMats.forEach((m, i) => {
      const base = (m.userData.base as number) ?? 0.4;
      // jejak pipi: muncul lambat, memudar di akhir (tidak sampai mulut)
      m.opacity = i === last
        ? tearK * base * segL(292, 322) * (1 - 0.65 * segL(338, 359))
        : tearK * base;
    });
    const slide = d.tears.getObjectByName("slide");
    if (slide) slide.position.y = -0.038 - 0.034 * segL(292, 352);
    charList = [{ cast: CAST.raka, pose: rakaPose4(F), squash: rakaSquash4(F), hairLag: rakaHairLag4(F) }];
  }
  // rack-focus cue: as focus pulls near (shelf -> Raka), foreground
  // pennants soften (opacity) — no true DOF in this renderer, honest cue
  const rackK = clampRange((6.0 - (s.focus ?? 6)) / 1.0, 0, 1);
  d.pennantMats.forEach((m) => { m.opacity = 1 - 0.45 * rackK; });
  d.dust.position.y = 0.05 * Math.sin(F * 0.021); d.dust.position.x = 0.06 * Math.sin(F * 0.013 + 2);
  d.shaftMat.opacity = 0.03 + 0.008 * Math.sin(F * 0.045); // berkas bulan tipis kamar
  d.pendants.forEach((p, i) => { p.rotation.z = 0.012 * Math.sin(F * 0.05 + i * 2.1); });
  d.signGroup.rotation.z = 0.035 * Math.sin(F * 0.14) + 0.02 * Math.sin(F * 0.047 + 1);
  d.signGroup.rotation.x = 0.02 * Math.sin(F * 0.11 + 2);
  d.pennants.forEach((flag, i) => { flag.rotation.z = 0.09 * Math.sin(F * 0.09 + i * 0.7);
    flag.rotation.x = Math.PI + 0.07 * Math.sin(F * 0.073 + i); });

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(-0.45, 0.55, -0.7).normalize();
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#120d08", shadowStrength: 0.28, shadowLength: 1, ground: 0.034 };
  useLayoutEffect(() => {
    const gs = charList.map((c) => {
      const grp = addCharacter(W.chars, c.cast, c.pose, env, c.squash ?? 1, c.hairLag ?? 0);
      if (c.opacity !== undefined && c.opacity < 1) grp.traverse((o) => {
        const mm = o as THREE.Mesh; if (!mm.isMesh) return;
        const mats = Array.isArray(mm.material) ? mm.material : [mm.material];
        mats.forEach((m) => { m.transparent = true; m.opacity = c.opacity ?? 1; m.depthWrite = (c.opacity ?? 1) > 0.6; });
        mm.castShadow = false;
      });
      return grp;
    });
    applySiteLight(W.chars, { color: "#fff3e0", ambient: "#e2d4c2", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

const Grade: React.FC<{ cta?: boolean }> = ({ cta }) => (
  <>
    <AbsoluteFill style={{ background:
      "linear-gradient(180deg, rgba(255,186,102,0.11) 0%, rgba(0,0,0,0) 36%, rgba(24,58,84,0.15) 100%)",
      pointerEvents: "none" }} />
    <AbsoluteFill style={{ background:
      "radial-gradient(ellipse 86% 76% at 50% 46%, rgba(0,0,0,0) 60%, rgba(34,20,8,0.34) 100%)",
      pointerEvents: "none" }} />
    {cta && (
      // CTA pill on Falken's safe line: ~20% from bottom, above Reels avatar/name
      <div style={{ position: "absolute", left: "50%", bottom: "20%", transform: "translateX(-50%)",
        display: "flex", gap: 18, alignItems: "center", fontFamily: "Arial, sans-serif" }}>
        <div style={{ background: "rgba(10,10,14,0.88)", color: "#fff", borderRadius: 999,
          padding: "22px 38px", fontSize: 44, fontWeight: 900, whiteSpace: "nowrap" }}>
          👍 Tulis di komentar
        </div>
        <div style={{ background: "#1877f2", color: "#fff", borderRadius: 999,
          padding: "22px 42px", fontSize: 44, fontWeight: 900 }}>Ikuti</div>
      </div>
    )}
  </>
);

export const PalingLucuB4: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#e9dcc2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 54, near: 0.05, far: 2500 }}>
      <Inner mode="b4" />
    </ThreeCanvas>
    <Grade />
  </AbsoluteFill>
);
export const PalingLucuStory: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#e9dcc2" }}>
      <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 54, near: 0.05, far: 2500 }}>
        <Inner mode="b4" />
      </ThreeCanvas>
      <Grade />
    </AbsoluteFill>
  );
};
