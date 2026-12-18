// Kantor Ep.4 B2 Gen3D (prompt Falken 18 Des 2026): 5 shot ruang kerja
// Kantor Gen sore->malam. Basis dunia B1 (PBR CC0, bayangan fisik
// matahari/lampu tidak menembus dinding), tanpa eksterior/lobi.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { applySiteLight } from "../../kit/character/paint";
import { roundedBox, texBase, texturesReady, pbrSet, type PBRSet } from "../../kit/materials";
import { RAKA, BAPAK, PEREMPUAN, rakaPose, bapakPose, perempuanPose, perempuanBag, rakaPhone, rakaSquash, rakaHairLag, workerSquash, type CastMember } from "./acting";
import type { Pose3 } from "../../kit/character/skeleton";
import { genPlaque, loadGenLogo } from "../gen_logo";
import { mountLights, skyUrls, haloTex } from "../pirate_ship/lights";
import { contactShadow } from "../../kit/light";
import { BEATS, BOARD, BOARD2, D_SCALE, WIDTH, HEIGHT, popScale, clockMinutes, nightT, cinemaCam, fadeOutOpacity, SUN_DIR, seg, clampRange } from "./layout";

// ---------- materials ----------
const std = (color: string, rough = 0.82, metal = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
/** photo PBR material from a CC0 set, cloned maps so each surface repeats its own way */
const pbr = (set: PBRSet, rx: number, ry: number, tint = "#ffffff", roughMul = 1, env = 0.55, clear = 0) => {
  const clone = (t: THREE.Texture) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); c.anisotropy = 16; return c; };
  return new THREE.MeshPhysicalMaterial({ map: clone(set.col), normalMap: clone(set.nor),
    normalScale: new THREE.Vector2(0.78, 0.78), roughnessMap: clone(set.rough), color: tint,
    roughness: roughMul, metalness: 0, envMapIntensity: env,
    clearcoat: clear, clearcoatRoughness: 0.32 });
};
const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ---------- primitive helpers (metres, y=0 floor, camera at -z) ----------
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
const ball = (g: THREE.Group, r: number, mat: THREE.Material, x: number, y: number, z: number, sy = 1) => {
  const m = mesh(g, new THREE.SphereGeometry(r, 20, 14), mat, x, y, z); m.scale.y = sy; return m;
};
const plane = (g: THREE.Group, w: number, h: number, mat: THREE.Material,
  x: number, y: number, z: number, ry = 0, rx = 0) => {
  const m = mesh(g, new THREE.PlaneGeometry(w, h), mat, x, y, z, rx, ry, 0);
  m; return m;
};

// ---------- canvas-painted detail textures ----------
const boardTex = (l1: string, l2: string, bg: string) => canvasTex(1024, 340, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(14, 14, 996, 312, 46); x.fill();
  x.lineWidth = 16; x.strokeStyle = "#241a16"; x.stroke();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  const fit = (t: string, y: number, sz: number) => {
    let size = sz; x.font = `900 ${size}px Arial, sans-serif`;
    while (x.measureText(t).width > 920 && size > 40) { size -= 6; x.font = `900 ${size}px Arial, sans-serif`; }
    x.fillText(t, 512, y);
  };
  fit(l1, 112, 124); fit(l2, 240, 104);
});
const speechTex = (l1: string, l2: string) => canvasTex(1024, 560, (x) => {
  x.clearRect(0, 0, 1024, 560);
  // ekor balon di tengah bawah, menunjuk lurus ke bawah tepat di atas
  // kepala pembicara (bos, x dunia 1.6 = pusat balon di layout SPEECH)
  x.fillStyle = "#ffffff"; x.strokeStyle = "#241a16"; x.lineWidth = 16; x.lineJoin = "round";
  x.beginPath(); x.moveTo(427, 392); x.lineTo(597, 392); x.lineTo(512, 542); x.closePath();
  x.fill(); x.stroke();
  x.beginPath(); x.roundRect(18, 18, 988, 392, 96); x.fill(); x.stroke();
  x.fillStyle = "#ffffff"; x.fillRect(442, 372, 140, 30);
  x.fillStyle = "#241a16"; x.textAlign = "center"; x.textBaseline = "middle";
  const fit = (t: string, y: number, sz: number) => {
    let size = sz; x.font = `900 ${size}px Arial, sans-serif`;
    while (x.measureText(t).width > 920 && size > 40) { size -= 6; x.font = `900 ${size}px Arial, sans-serif`; }
    x.fillText(t, 512, y);
  };
  fit(l1, 138, 138); fit(l2, 292, 138);
});
const screenTex = (title: string, accent: string, rows: number) => canvasTex(640, 400, (x) => {
  x.fillStyle = "#eef3f9"; x.fillRect(0, 0, 640, 400);
  x.fillStyle = accent; x.fillRect(0, 0, 640, 56);
  x.fillStyle = "#fff"; x.font = "bold 30px Arial"; x.fillText(title, 24, 39);
  x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.arc(596, 28, 11, 0, 7); x.fill();
  for (let i = 0; i < rows; i++) {
    x.fillStyle = i % 2 ? "#d7e2ef" : "#ffffff"; x.fillRect(18, 72 + i * 40, 604, 34);
    x.fillStyle = "#9fb4cc"; x.fillRect(30, 82 + i * 40, 150 + ((i * 53) % 90), 13);
    x.fillStyle = accent; x.globalAlpha = 0.55; x.fillRect(430, 82 + i * 40, 60 + ((i * 37) % 110), 13); x.globalAlpha = 1;
  }
  x.strokeStyle = "#c3d2e4"; for (const gx of [250, 410, 530]) { x.beginPath(); x.moveTo(gx, 66); x.lineTo(gx, 392); x.stroke(); }
});
const keyboardTex = () => canvasTex(640, 220, (x) => {
  x.fillStyle = "#2b2f38"; x.fillRect(0, 0, 640, 220);
  for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) {
    x.fillStyle = (r * 15 + c) % 17 === 0 ? "#0e9a8b" : "#454c5c";
    x.beginPath(); x.roundRect(14 + c * 41, 14 + r * 40, 34, 32, 6); x.fill();
  }
  x.fillStyle = "#454c5c"; x.beginPath(); x.roundRect(190, 188, 260, 24, 7); x.fill();
});
const clockTex = () => canvasTex(640, 640, (x) => {
  const gr = x.createRadialGradient(250, 230, 60, 320, 320, 330);
  gr.addColorStop(0, "#fffdf6"); gr.addColorStop(1, "#efe6d2");
  x.fillStyle = gr; x.beginPath(); x.arc(320, 320, 306, 0, 7); x.fill();
  x.lineWidth = 26; x.strokeStyle = "#26355e"; x.stroke();
  for (let n = 0; n < 60; n++) { const a = (n / 60) * Math.PI * 2, big = n % 5 === 0;
    x.strokeStyle = "#26355e"; x.lineWidth = big ? 10 : 4; x.beginPath();
    x.moveTo(320 + Math.sin(a) * (big ? 252 : 268), 320 - Math.cos(a) * (big ? 252 : 268));
    x.lineTo(320 + Math.sin(a) * 284, 320 - Math.cos(a) * 284); x.stroke(); }
  x.fillStyle = "#26355e"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 76px Arial";
  for (let n = 1; n <= 12; n++) { const a = (n / 12) * Math.PI * 2;
    x.fillText(String(n), 320 + Math.sin(a) * 208, 320 - Math.cos(a) * 208); }
  x.font = "700 34px Arial"; x.fillStyle = "#0e9a8b"; x.fillText("Gen", 320, 420);
});
const windowViewTex = (warm: boolean) => canvasTex(1024, 1216, (x) => { x.scale(1.6, 1.6);
  const sky = x.createLinearGradient(0, 0, 0, 760);
  sky.addColorStop(0, warm ? "#9db8cc" : "#aebfca"); sky.addColorStop(0.55, "#d8e2e2"); sky.addColorStop(1, "#efdcba");
  x.fillStyle = sky; x.fillRect(0, 0, 640, 760);
  const sun = x.createRadialGradient(470, 150, 10, 470, 150, 190);
  sun.addColorStop(0, "rgba(255,240,200,.95)"); sun.addColorStop(1, "rgba(255,240,200,0)");
  x.fillStyle = sun; x.fillRect(0, 0, 640, 760);
  x.fillStyle = "rgba(255,255,255,.9)";
  for (const [cx, cy, s] of [[140, 120, 1], [400, 90, 0.7], [540, 230, 0.85]] as const)
    for (const [dx, dy, r] of [[0, 0, 52], [48, 8, 38], [-50, 10, 36]] as const) {
      x.beginPath(); x.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.42 * s, 0, 0, 7); x.fill(); }
  // distant city blocks with lit windows
  // far hazy skyline first (atmospheric perspective), then nearer blocks
  x.fillStyle = "rgba(148,168,182,.55)";
  for (const [bx, by, bw] of [[-30, 360, 130], [90, 310, 90], [190, 380, 150], [350, 330, 110], [470, 370, 170]] as const)
    x.fillRect(bx, by, bw, 760 - by);
  const blocks: [number, number, number, string][] = [[-20, 430, 150, "#7c8b96"], [120, 380, 120, "#8b98a0"],
    [235, 470, 170, "#6e7f8c"], [400, 410, 130, "#828f98"], [520, 460, 150, "#75848f"]];
  for (const [bx, by, bw, col] of blocks) {
    x.fillStyle = col; x.fillRect(bx, by, bw, 760 - by);
    x.fillStyle = "rgba(238,230,205,.55)";
    for (let wy = by + 26; wy < 720; wy += 42) for (let wx = bx + 16; wx < bx + bw - 18; wx += 34)
      if ((wx * 7 + wy * 13) % 5 !== 0) x.fillRect(wx, wy, 17, 22);
  }
  x.fillStyle = "#54684e";
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse(30 + i * 74, 742, 58, 34, 0, 0, 7); x.fill(); }
});
const rugTex = () => canvasTex(1024, 640, (x) => { x.scale(1024 / 768, 640 / 512);
  x.fillStyle = "#33565e"; x.fillRect(0, 0, 768, 512);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${38 + (i * 37) % 42},${78 + (i * 53) % 42},${82 + (i * 29) % 36},.15)`;
    x.fillRect((i * 173) % 768, (i * 269) % 512, 7, 3); }
  x.strokeStyle = "#a98f5f"; x.lineWidth = 10; x.strokeRect(26, 26, 716, 460);
  x.strokeStyle = "rgba(169,143,95,.45)"; x.lineWidth = 4; x.strokeRect(58, 58, 652, 396);
  x.fillStyle = "rgba(255,255,255,.07)";
  for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++)
    if ((i + j) % 2 === 0) { x.save(); x.translate(96 + i * 52, 84 + j * 48); x.rotate(Math.PI / 4); x.fillRect(-13, -13, 26, 26); x.restore(); }
});
const corkTex = () => canvasTex(640, 440, (x) => {
  x.fillStyle = "#b98a5a"; x.fillRect(0, 0, 640, 440);
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${90 + (i * 37) % 80},${58 + (i * 53) % 50},30,.35)`;
    x.fillRect((i * 173) % 640, (i * 269) % 440, 5, 3); }
  const notes: [number, number, string, string][] = [[50, 46, "#ffe98a", "DEADLINE"], [220, 70, "#ffd3e4", "RAPAT 09.00"],
    [400, 40, "#c9f2d8", "TARGET"], [90, 230, "#d3e6ff", "REVISI?"], [300, 250, "#ffe3c2", "KOPI!"], [470, 225, "#ffffff", "Gen"]];
  for (const [nx, ny, col, txt] of notes) {
    x.save(); x.translate(nx + 65, ny + 55); x.rotate(((nx + ny) % 9 - 4) * 0.02);
    x.fillStyle = "rgba(0,0,0,.18)"; x.fillRect(-62, -48, 132, 112);
    x.fillStyle = col; x.fillRect(-66, -54, 132, 112);
    x.fillStyle = "#d63a2e"; x.beginPath(); x.arc(0, -42, 8, 0, 7); x.fill();
    x.fillStyle = "#333"; x.font = "900 25px Arial"; x.textAlign = "center"; x.fillText(txt, 0, 2);
    x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(-46, 18, 92, 7); x.fillRect(-46, 34, 66, 7);
    x.restore();
  }
});
const posterTex = () => canvasTex(440, 600, (x) => {
  const gr = x.createLinearGradient(0, 0, 0, 600);
  gr.addColorStop(0, "#123a4d"); gr.addColorStop(1, "#0e9a8b");
  x.fillStyle = gr; x.fillRect(0, 0, 440, 600);
  x.strokeStyle = "#d9b36a"; x.lineWidth = 8; x.strokeRect(24, 24, 392, 552);
  x.fillStyle = "#ffffff"; x.textAlign = "center";
  x.font = "900 150px Arial"; x.fillText("Gen", 220, 240);
  x.font = "700 44px Arial"; x.fillText("KISAH KANTOR", 220, 340);
  x.font = "400 34px Arial"; x.fillStyle = "#ffe9b0"; x.fillText("yang lain bisa,", 220, 430);
  x.fillText("masa kamu tidak?", 220, 480);
});

/** soft-edged alpha gradient for volumetric-feel light shafts */
const shaftTex = () => canvasTex(256, 512, (x) => {
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.55, "rgba(255,255,255,.38)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 256, 512);
  const side = x.createLinearGradient(0, 0, 256, 0);
  side.addColorStop(0, "rgba(0,0,0,1)"); side.addColorStop(0.22, "rgba(0,0,0,0)");
  side.addColorStop(0.78, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,1)");
  x.globalCompositeOperation = "destination-out"; x.fillStyle = side; x.fillRect(0, 0, 256, 512);
  // venetian-blind banding inside the shaft
  x.globalCompositeOperation = "destination-out"; x.fillStyle = "rgba(0,0,0,.34)";
  for (let i = 0; i < 9; i++) x.fillRect(0, 26 + i * 52, 256, 15);
});
/** window-pane light patch thrown on the floor */
const patchTex = () => canvasTex(512, 512, (x) => {
  x.fillStyle = "rgba(255,255,255,.85)"; x.fillRect(0, 0, 512, 512);
  x.globalCompositeOperation = "destination-out";
  const fade = x.createRadialGradient(256, 256, 90, 256, 256, 360);
  fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "rgba(0,0,0,1)");
  x.fillStyle = fade; x.fillRect(0, 0, 512, 512);
  x.fillStyle = "rgba(0,0,0,.88)";
  for (const gx of [118, 246, 374]) x.fillRect(gx, 0, 17, 512);   // mullion shadows
  x.fillRect(0, 246, 512, 17);
  x.fillStyle = "rgba(0,0,0,.4)";
  for (let i = 0; i < 6; i++) x.fillRect(0, 18 + i * 42, 512, 11); // blind stripes
});

// ---------- furniture ----------
/** tapered tube between two points (cables, limbs, rails) */
const tube = (g: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, mat: THREE.Material) => {
  const d = b.clone().sub(a), len = Math.max(0.001, d.length());
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 14), mat);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
type Mats = { deskWood: THREE.Material; darkMetal: THREE.Material; black: THREE.Material; leather: PBRSet; linen: PBRSet };
const monitor = (g: THREE.Group, x: number, y: number, z: number, title: string, accent: string,
  s = 1, screenToCam = false) => {
  const gloss = new THREE.MeshPhysicalMaterial({ color: "#1b1e26", roughness: 0.24, metalness: 0.25,
    clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 1.25 });
  box(g, 0.36 * s, 0.035, 0.25, gloss, x, y + 0.02, z + 0.06);
  box(g, 0.3 * s, 0.018, 0.19, std("#2c3038", 0.5), x, y + 0.045, z + 0.06); // foot pad
  box(g, 0.07, 0.34 * s, 0.045, std("#9aa3b0", 0.28, 0.9), x, y + 0.19 * s, z + 0.1);
  cyl(g, 0.035, 0.035, 0.16, std("#6e7684", 0.3, 0.85), x, y + 0.36 * s, z + 0.1, Math.PI / 2); // hinge barrel
  box(g, 0.78 * s, 0.5 * s, 0.04, gloss, x, y + 0.46 * s, z + 0.08);
  // power cable drooping from the back of the panel to the desk
  const c0 = new THREE.Vector3(x + 0.16 * s, y + 0.34 * s, z + 0.11);
  tube(g, c0, new THREE.Vector3(x + 0.2 * s, y + 0.14 * s, z + 0.16), 0.011, 0.011, std("#1c1f26", 0.6));
  tube(g, new THREE.Vector3(x + 0.2 * s, y + 0.14 * s, z + 0.16), new THREE.Vector3(x + 0.3 * s, y + 0.015, z + 0.2), 0.011, 0.011, std("#1c1f26", 0.6));
  const st = screenTex(title, accent, 7);
  plane(g, 0.71 * s, 0.43 * s,
    new THREE.MeshStandardMaterial({ map: st, emissive: "#ffffff", emissiveMap: st, emissiveIntensity: 0.5, roughness: 0.32 }),
    x, y + 0.46 * s, z + (screenToCam ? 0.055 : 0.105), screenToCam ? Math.PI : 0);
  // glass reflection streak across the screen
  const streak = plane(g, 0.3 * s, 0.43 * s, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true,
    opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }),
    x - 0.14 * s, y + 0.46 * s, z + (screenToCam ? 0.052 : 0.108), screenToCam ? Math.PI : 0);
  streak.rotation.z = 0.42; streak.renderOrder = 2;
  ball(g, 0.012, new THREE.MeshBasicMaterial({ color: "#7dffb0", toneMapped: false }), x + 0.33 * s, y + 0.24 * s, z + 0.055);
};
const deskUnit = (g: THREE.Group, M: Mats, x: number, z: number, title: string, accent: string,
  monDx: number | null, screenToCam: boolean, w = 1.42, monScale = 1, kb = true) => {
  box(g, w, 0.055, 0.78, M.deskWood, x, 0.765, z);                       // worn-wood top
  box(g, w - 0.04, 0.02, 0.72, std("#8a6844", 0.7), x, 0.728, z);         // edge band shadow line
  box(g, w - 0.1, 0.05, 0.66, std("#6e4a2c", 0.8), x, 0.71, z);
  box(g, w - 0.24, 0.42, 0.035, pbr(pbrSet("oak_veneer_01", "2k"), 1.2, 0.5, "#c8a878", 0.82, 0.45), x, 0.47, z - 0.32); // modesty panel (sisi depan)
  box(g, w - 0.5, 0.07, 0.16, std("#3a3f4a", 0.55, 0.4), x, 0.66, z - 0.24); // cable tray
  tube(g, new THREE.Vector3(x - 0.2, 0.63, z - 0.24), new THREE.Vector3(x - 0.24, 0.06, z - 0.2), 0.013, 0.013, std("#1c1f26", 0.6));
  ball(g, 0.035, std("#f4efe2", 0.6), x - 0.24, 0.05, z - 0.2, 0.6);     // floor power brick
  // drawer pedestal with handles
  box(g, 0.42, 0.66, 0.62, std("#e8e2d4", 0.7), x + w / 2 - 0.27, 0.37, z);
  for (let i = 0; i < 3; i++) {
    box(g, 0.36, 0.17, 0.02, std("#f4efe2", 0.65), x + w / 2 - 0.27, 0.58 - i * 0.21, z - 0.32);
    cyl(g, 0.014, 0.014, 0.2, M.darkMetal, x + w / 2 - 0.27, 0.58 - i * 0.21, z - 0.345, Math.PI / 2);
  }
  for (const dx of [-(w / 2 - 0.07)]) for (const dz of [-0.3, 0.3]) {
    cyl(g, 0.028, 0.028, 0.74, std("#b9c1cf", 0.22, 0.95), x + dx, 0.37, z + dz); // chrome leg
    cyl(g, 0.05, 0.055, 0.025, std("#2c3038", 0.55), x + dx, 0.014, z + dz);     // foot pad
  }
  box(g, 0.05, 0.05, 0.62, M.darkMetal, x - (w / 2 - 0.07), 0.68, z);     // side stretcher
  if (monDx !== null) monitor(g, x + monDx, 0.79, z - 0.26, title, accent, monScale, screenToCam); // monitor lurus menghadap karakter duduk
  // keyboard with real key texture, mouse, mug, papers, pen cup, sticky notes
  if (kb) {
    const kbm = box(g, 0.56, 0.028, 0.2, std("#2b2f38", 0.6), x - (monDx ?? 0) * 0.3, 0.81, z + 0.17, 0.02);
    plane(g, 0.53, 0.175, new THREE.MeshStandardMaterial({ map: keyboardTex(), roughness: 0.62 }),
      kbm.position.x, 0.826, z + 0.17, 0, -Math.PI / 2);
  }
  const mouse = ball(g, 0.045, std("#24272f", 0.35), x - (monDx ?? 0) * 0.3 + 0.42, 0.815, z + 0.18, 0.55);
  mouse.scale.x = 0.75; mouse.scale.z = 1.25;
  cyl(g, 0.047, 0.04, 0.11, std(accent, 0.4), x - w / 2 + 0.16, 0.85, z + 0.22);
  cyl(g, 0.04, 0.04, 0.012, std("#4a2c17", 0.25), x - w / 2 + 0.16, 0.9, z + 0.22);
  for (let i = 0; i < 3; i++)
    box(g, 0.3, 0.008, 0.42, std("#ffffff", 0.9), x - w / 2 + 0.24 + i * 0.012, 0.8 + i * 0.009, z + 0.08, 0.18 - i * 0.07);
  cyl(g, 0.045, 0.04, 0.12, std("#37415c", 0.5), x + w / 2 - 0.14, 0.855, z - 0.24);
  for (let i = 0; i < 4; i++)
    cyl(g, 0.008, 0.008, 0.2, std(["#d63a2e", "#2f62c9", "#f2b92e", "#0e9a8b"][i], 0.5),
      x + w / 2 - 0.16 + i * 0.02, 0.95, z - 0.24, (i - 1.5) * 0.14);
  box(g, 0.11, 0.11, 0.006, std("#ffe98a", 0.9), x + 0.34, 0.86, z - 0.12, 0.2);
};
const chairUnit = (g: THREE.Group, M: Mats, x: number, z: number, color: string, ry = 0) => {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  const fabric = pbr(M.leather, 1.6, 1.6, color, 0.82, 0.7, 0.22);
  box(c, 0.56, 0.05, 0.54, std("#2c3038", 0.55), 0, 0.445, 0);            // seat shell under cushion
  box(c, 0.54, 0.1, 0.52, fabric, 0, 0.5, 0);
  const seam = mesh(c, new THREE.TorusGeometry(0.27, 0.012, 8, 36), std("#20242e", 0.7), 0, 0.545, 0, Math.PI / 2);
  seam.scale.set(1, 0.96, 1);
  const backFrame = box(c, 0.56, 0.78, 0.045, std("#2c3038", 0.5, 0.3), 0, 0.95, 0.335);
  backFrame.rotation.x = 0.1;
  const back = box(c, 0.5, 0.7, 0.07, pbr(M.linen, 3.2, 3.2, color, 0.96, 0.35), 0, 0.94, 0.3);
  back.rotation.x = 0.1;
  for (let i = 0; i < 3; i++) {                                            // lumbar ribs
    const rib = box(c, 0.42, 0.035, 0.02, std("#20242e", 0.75), 0, 0.74 + i * 0.16, 0.258 - i * 0.016);
    rib.rotation.x = 0.1;
  }
  tube(c, new THREE.Vector3(0, 1.28, 0.36), new THREE.Vector3(0, 1.4, 0.38), 0.022, 0.022, std("#9aa3b0", 0.3, 0.9));
  box(c, 0.34, 0.17, 0.07, fabric, 0, 1.42, 0.37);
  for (const s of [-1, 1]) {
    cyl(c, 0.025, 0.025, 0.24, std("#2c3038", 0.4, 0.4), s * 0.31, 0.6, 0.02);
    box(c, 0.09, 0.04, 0.34, fabric, s * 0.31, 0.74, 0.02);
  }
  cyl(c, 0.035, 0.035, 0.42, std("#c7cedb", 0.18, 1), 0, 0.25, 0);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2;
    box(c, 0.36, 0.035, 0.055, std("#2c3038", 0.4, 0.4), Math.sin(a) * 0.18, 0.055, Math.cos(a) * 0.18, -a);
    ball(c, 0.042, std("#171a20", 0.5), Math.sin(a) * 0.35, 0.042, Math.cos(a) * 0.35); }
  return c;
};
const plant = (g: THREE.Group, x: number, z: number, s = 1) => {
  cyl(g, 0.3 * s, 0.34 * s, 0.045 * s, std("#8a7a68", 0.8), x, 0.023 * s, z); // saucer
  cyl(g, 0.21 * s, 0.27 * s, 0.44 * s, new THREE.MeshPhysicalMaterial({ color: "#9c5a44", roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.4 }), x, 0.25 * s, z);
  cyl(g, 0.23 * s, 0.23 * s, 0.05 * s, std("#7e4a36", 0.7), x, 0.48 * s, z);
  cyl(g, 0.2 * s, 0.2 * s, 0.03 * s, std("#2e2118", 1), x, 0.5 * s, z); // soil
  cyl(g, 0.03 * s, 0.045 * s, 0.85 * s, std("#5d4a33", 0.9), x, 0.85 * s, z);
  const leafMats = ["#2c5c38", "#386b42", "#244f30", "#42754a"].map((c) => std(c, 0.68));
  for (let i = 0; i < 38; i++) {
    const a = (i / 38) * Math.PI * 2 + (i % 5) * 0.3, r = (0.13 + (i % 5) * 0.075) * s;
    const leaf = mesh(g, new THREE.SphereGeometry(0.16 * s, 10, 8), leafMats[i % 4],
      x + Math.cos(a) * r, (1.25 + (i % 6) * 0.13) * s, z + Math.sin(a) * r);
    leaf.scale.set(0.34, 1.65, 0.11); leaf.rotation.set(Math.sin(a) * 0.7, a, Math.cos(a) * 0.7);
  }
};
const shelfUnit = (g: THREE.Group, M: Mats, x: number, z: number, ry = 0) => {
  const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
  for (const dx of [-0.62, 0.62]) box(s, 0.05, 2.1, 0.36, M.deskWood, dx, 1.05, 0);
  const cols = ["#b03a2e", "#2f62c9", "#d9a441", "#0e7a6e", "#8f2c5f", "#d96c2c", "#37415c", "#5d7a3a"];
  for (let sh = 0; sh < 4; sh++) {
    box(s, 1.3, 0.045, 0.36, M.deskWood, 0, 0.18 + sh * 0.52, 0);
    let bx = -0.56;
    for (let i = 0; i < 9 && bx < 0.5; i++) {
      const bw = 0.07 + ((i * 7 + sh * 3) % 4) * 0.02, bh = 0.34 + ((i + sh) % 3) * 0.05;
      if ((i + sh) % 6 === 5) { box(s, 0.3, 0.22, 0.28, std("#cbb894", 0.9), bx + 0.15, 0.32 + sh * 0.52, 0); bx += 0.34; continue; }
      box(s, bw, bh, 0.26, std(cols[(i + sh * 2) % 8], 0.8), bx + bw / 2, 0.2 + sh * 0.52 + bh / 2, 0, 0, i === 8 ? -0.13 : 0);
      bx += bw + 0.012;
    }
  }
};

type Dyn = { board: THREE.Group; board2: THREE.Group;
  hourHand: THREE.Group; minHand: THREE.Group; secHand: THREE.Group; bag: THREE.Group;
  phone: THREE.Group; phoneScreen: THREE.Texture; phoneThumb: THREE.Mesh;
  thumbUp: THREE.Group; sticky: THREE.Group; screen: THREE.Mesh;
  screenCheck: THREE.Texture; screenEmptyA: THREE.Texture; screenEmptyB: THREE.Texture;
  nightWindows: THREE.MeshBasicMaterial[];
  dust: THREE.Points; shaftMat: THREE.MeshBasicMaterial; pendants: THREE.Group[];
  pendantLights: { point: THREE.PointLight; spot: THREE.SpotLight;
    bulb: THREE.MeshStandardMaterial; halo: THREE.SpriteMaterial }[] };

const buildOffice = (logoTex: THREE.Texture): { group: THREE.Group; dyn: Dyn } => {
  const g = new THREE.Group();
  const floorSet = pbrSet("wood_floor", "2k"), wallSet = pbrSet("beige_wall_001", "2k"),
    deskSet = pbrSet("oak_veneer_01", "2k"), carpetSet = pbrSet("dirty_carpet", "2k");
  const M: Mats = { deskWood: pbr(deskSet, 1.3, 0.85, "#d3b28c", 0.62, 0.85, 0.34),
    darkMetal: std("#454b58", 0.32, 0.7), black: std("#22252e", 0.5),
    leather: pbrSet("leather_white", "2k"), linen: pbrSet("rough_linen", "2k") };

  // ---- floor: photo wood planks with sheen + patterned rug ----
  const floor = plane(g, 8.8, 7.6, pbr(floorSet, 2.2, 2.0, "#d9bfa0", 0.46, 1.05, 0.55), 0, 0, 0.25, 0, -Math.PI / 2);
  floor.receiveShadow = true;
  // smaller carpet so the wood + sun patches stay visible in the foreground
  const carpetNor = carpetSet.nor.clone(); carpetNor.needsUpdate = true; carpetNor.repeat.set(7, 4.5);
  const rug = plane(g, 4.35, 2.75, new THREE.MeshPhysicalMaterial({ map: rugTex(), normalMap: carpetNor,
    normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.99, envMapIntensity: 0.22 }), 0, 0.014, 0.28, 0, -Math.PI / 2);
  rug.receiveShadow = true;

  // ---- walls: plaster PBR, wood wainscot panels, baseboard, crown ----
  const wallMat = pbr(wallSet, 3.2, 2, "#f6ecd9", 0.94, 0.4);
  // back wall built AROUND the two window openings (x -3.28..-1.43 and
  // 1.48..3.33, y 1.47..3.97) and casting shadows: the sun really enters
  // through the windows, throwing pane patches + blind stripes inside.
  const seg = (w: number, h: number, x: number, y: number) =>
    box(g, w, h, 0.18, pbr(wallSet, Math.max(0.7, w * 0.42), Math.max(0.7, h * 0.42), "#f6ecd9", 0.94, 0.4), x, y, 3.05);
  seg(11, 1.47, 0, 0.735); seg(11, 2.63, 0, 5.285);
  seg(2.22, 2.5, -4.39, 2.72); seg(2.9, 2.5, 0.025, 2.72); seg(2.17, 2.5, 4.415, 2.72);
  void wallMat;
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#f0e3cb", 0.94, 0.4), -3.75, 3.3, 0.3);
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#ecdec4", 0.94, 0.4), 3.9, 3.3, 0.3);
  // modern oak slat panel behind the clock (accent + shadow stripes)
  box(g, 1.98, 3.6, 0.03, std("#3d2c1e", 0.92), 0.12, 2.78, 2.945); // dark reveal behind slats
  for (let i = 0; i < 15; i++)
    box(g, 0.068, 3.55, 0.05, pbr(deskSet, 0.35, 2.2, i % 3 ? "#a67c52" : "#96714a", 0.74, 0.55),
      -0.72 + i * 0.122, 2.78, 2.915);
  const wains = pbr(deskSet, 6, 0.7, "#a37c50", 0.8, 0.5);
  box(g, 11, 0.92, 0.06, wains, 0, 0.46, 2.94);
  for (let i = -4; i <= 4; i++) box(g, 0.07, 0.92, 0.075, std("#6e4f30", 0.8), i * 1.15, 0.46, 2.93);
  box(g, 11, 0.09, 0.09, std("#c9a35c", 0.32, 0.85), 0, 0.95, 2.92);
  box(g, 11, 0.14, 0.1, std("#fff6e6", 0.8), 0, 4.62, 2.93);
  box(g, 11, 0.16, 0.07, std("#4c3a28", 0.8), 0, 0.08, 2.93);

  // ---- ceiling beams + panels (visible in crane-up closing) ----
  box(g, 11, 0.14, 9, std("#f6efdd", 0.95), 0, 4.78, 0.3);
  for (const bz of [-1.6, 0.5, 2.6]) box(g, 11, 0.2, 0.24, pbr(deskSet, 5, 0.4, "#b98d5c", 0.8, 0.5), 0, 4.62, bz);
  for (const bx of [-2.4, 0, 2.4]) box(g, 1.7, 0.05, 0.7, new THREE.MeshStandardMaterial({
    color: "#fff3d0", emissive: "#ffdf9e", emissiveIntensity: 0.55, roughness: 0.6 }), bx, 4.7, 0.5);

  // ---- windows: city view, mullions, half blinds, warm light shafts ----
  const nightWindows: THREE.MeshBasicMaterial[] = [];
  const shaftMat = new THREE.MeshBasicMaterial({ color: "#ffd98f", map: shaftTex(), transparent: true, opacity: 0.17,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const patchMat = new THREE.MeshBasicMaterial({ color: "#ffca7a", map: patchTex(), transparent: true, opacity: 0.13,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (const wx of [-2.35, 2.4]) {
    box(g, 1.85, 2.5, 0.1, std("#5d4630", 0.7), wx, 2.72, 2.93).castShadow = false; // bingkai visual saja; matahari lewat bukaan, terhalang dinding/mullion/blind
    plane(g, 1.68, 2.33, new THREE.MeshBasicMaterial({ map: windowViewTex(wx > 0), color: "#e8e2d4" }), wx, 2.72, 2.875, Math.PI);
    const nightMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, map: canvasTex(512, 712, (x) => {
      const gr = x.createLinearGradient(0, 0, 0, 712);
      gr.addColorStop(0, "#0d1b33"); gr.addColorStop(0.6, "#1b3355"); gr.addColorStop(1, "#2c4a6e");
      x.fillStyle = gr; x.fillRect(0, 0, 512, 712);
      x.fillStyle = "#f4ecd2"; x.beginPath(); x.arc(408, 96, 34, 0, 7); x.fill();
      x.fillStyle = "#1b3355"; x.beginPath(); x.arc(428, 84, 30, 0, 7); x.fill();
      for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(255,255,255,${0.35 + (i % 5) * 0.13})`;
        x.fillRect((i * 173) % 512, (i * 269) % 330, 3, 3); }
      for (const [bx, by, bw] of [[-10, 380, 130], [110, 330, 100], [205, 420, 150], [345, 360, 110], [445, 410, 110]] as const) {
        x.fillStyle = "#101c2c"; x.fillRect(bx, by, bw, 712 - by);
        for (let wy = by + 24; wy < 680; wy += 38) for (let wx2 = bx + 14; wx2 < bx + bw - 16; wx2 += 30)
          if ((wx2 * 7 + wy * 13) % 3 !== 0) { x.fillStyle = (wx2 + wy) % 4 ? "#ffd98f" : "#bcd9e8"; x.fillRect(wx2, wy, 15, 20); }
      }
    }) });
    nightWindows.push(nightMat);
    plane(g, 1.68, 2.33, nightMat, wx, 2.72, 2.868, Math.PI);
    for (const dx of [-0.42, 0, 0.42]) box(g, 0.045, 2.33, 0.05, std("#3a332c", 0.42, 0.55), wx + dx, 2.72, 2.86);
    box(g, 1.68, 0.045, 0.05, std("#3a332c", 0.42, 0.55), wx, 2.72, 2.86);
    box(g, 1.95, 0.07, 0.22, pbr(deskSet, 1.4, 0.3, "#a97e52"), wx, 1.43, 2.85); // sill
    for (let i = 0; i < 7; i++) { // venetian blinds, upper half, tilted slats
      const slat = box(g, 1.62, 0.055, 0.012, new THREE.MeshStandardMaterial({ color: "#efe4cc", roughness: 0.8, emissive: "#ffdfae", emissiveIntensity: 0.18 }), wx, 3.82 - i * 0.115, 2.82);
      slat.rotation.x = 0.55;
    }
    cyl(g, 0.008, 0.008, 1.5, std("#8a7a5f", 0.9), wx + 0.72, 3.1, 2.8);
    plant(g, wx - 0.55, 2.78, 0.34); // sill plant (small, on the floor line behind desks)
    // glass reflection streaks
    for (const [gx, gw] of [[-0.42, 0.34], [0.28, 0.16]] as const) {
      const gs = plane(g, gw, 2.3, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.1,
        blending: THREE.AdditiveBlending, depthWrite: false }), wx + gx, 2.72, 2.84, Math.PI);
      gs.rotation.z = 0.38; gs.renderOrder = 3;
    }
    // volumetric-feel shafts slanting with the sun (right-down-front), crossed pair
    for (const ry of [0.34, -0.28]) {
      const shaft = plane(g, 1.75, 4.9, shaftMat, wx + 0.62, 1.72, 1.28, ry, 0);
      shaft.rotation.x = 0.66; shaft.rotation.z = -0.34; shaft.renderOrder = 5;
    }
    // tidak ada patch lantai palsu: bercak cahaya jendela kini asli dari
    // shadow map matahari yang terhalang dinding (patchMat tidak dipakai)
    void patchMat;
  }
  // dust motes drifting in the shafts
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(220 * 3);
  for (let i = 0; i < 220; i++) {
    const wx = i % 2 ? 2.4 : -2.35, t = ((i * 167) % 100) / 100; // along the shaft
    dustPos[i * 3] = wx + t * 1.5 + (((i * 137) % 120) - 60) / 100;
    dustPos[i * 3 + 1] = 3.5 - t * 3.1 + (((i * 211) % 70) - 35) / 100;
    dustPos[i * 3 + 2] = 2.7 - t * 2.9 + (((i * 89) % 80) - 40) / 100;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: "#ffedb8", size: 0.045,
    map: haloTex(), transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false }));
  dust.renderOrder = 6; g.add(dust);

  // ---- back-wall dressing: whiteboard, corkboard, Gen poster, shelf, cabinets ----
  box(g, 1.4, 0.98, 0.06, std("#c8ccd4", 0.4, 0.5), 1.22, 2.02, 2.9);
  plane(g, 1.28, 0.86, new THREE.MeshStandardMaterial({ roughness: 0.42, map: canvasTex(640, 440, (x) => {
    x.fillStyle = "#fdfdfa"; x.fillRect(0, 0, 640, 440);
    x.strokeStyle = "#d5dde8"; x.lineWidth = 3;
    for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(56, i * 68); x.lineTo(604, i * 68); x.stroke(); }
    x.strokeStyle = "#d63a2e"; x.lineWidth = 12; x.beginPath(); x.moveTo(60, 372);
    x.lineTo(190, 285); x.lineTo(300, 322); x.lineTo(440, 170); x.lineTo(585, 84); x.stroke();
    x.strokeStyle = "#2f62c9"; x.lineWidth = 8; x.beginPath(); x.moveTo(60, 330);
    x.lineTo(220, 300); x.lineTo(390, 240); x.lineTo(585, 196); x.stroke();
    x.fillStyle = "#26355e"; x.font = "900 48px Arial"; x.fillText("TARGET BULAN INI", 52, 62);
    x.font = "700 34px Arial"; x.fillStyle = "#0e9a8b"; x.fillText("tugas dibagi rata ✓", 52, 416);
  }) }), 1.22, 2.02, 2.865, Math.PI);
  box(g, 1.25, 0.88, 0.05, std("#6e4f30", 0.8), -1.05, 1.85, 2.9);
  plane(g, 1.14, 0.77, new THREE.MeshStandardMaterial({ map: corkTex(), roughness: 0.94 }), -1.05, 1.85, 2.87, Math.PI);
  box(g, 0.72, 0.98, 0.05, std("#26355e", 0.6), 3.28, 2.5, 2.9);
  plane(g, 0.62, 0.88, new THREE.MeshStandardMaterial({ map: posterTex(), roughness: 0.58 }), 3.28, 2.5, 2.87, Math.PI);
  shelfUnit(g, M, -3.15, 2.62, 0.12);
  // filing cabinets with drawer lines + box files on top
  for (const cx of [3.15, 3.15]) void cx;
  box(g, 0.85, 1.5, 0.55, std("#9aa3b0", 0.45, 0.45), 3.2, 0.75, 1.55, -0.35);
  for (let i = 0; i < 4; i++) {
    box(g, 0.72, 0.3, 0.02, std("#aeb7c4", 0.45, 0.45), 3.2 - Math.sin(-0.35) * 0.29, 0.28 + i * 0.36, 1.55 - Math.cos(-0.35) * 0.29, -0.35);
  }
  box(g, 0.5, 0.34, 0.4, std("#cbb894", 0.9), 3.15, 1.68, 1.5, 0.2);
  box(g, 0.44, 0.28, 0.36, std("#b7a37e", 0.9), 3.2, 1.99, 1.52, -0.12);

  // ---- door with KELUAR sign (camera-right in world, Sinta's exit) ----
  const door = new THREE.Group(); door.position.set(-3.62, 0, 1.15); door.rotation.y = Math.PI / 2 - 0.18; g.add(door);
  box(door, 1.05, 2.4, 0.12, std("#5d4630", 0.75), 0, 1.2, 0);
  box(door, 0.9, 2.24, 0.09, pbr(deskSet, 0.8, 1.8, "#a97e52"), 0, 1.12, -0.03);
  box(door, 0.62, 0.85, 0.03, std("#8a6844", 0.8), 0, 1.62, -0.09);
  box(door, 0.62, 0.7, 0.03, std("#8a6844", 0.8), 0, 0.55, -0.09);
  ball(door, 0.045, std("#d9b36a", 0.3, 0.85), 0.34, 1.05, -0.12);
  plane(door, 0.66, 0.21, new THREE.MeshStandardMaterial({ emissive: "#0e9a8b", emissiveIntensity: 0.35, roughness: 0.5, map: canvasTex(512, 160, (x) => {
    x.fillStyle = "#0e9a8b"; x.beginPath(); x.roundRect(6, 6, 500, 148, 30); x.fill();
    x.fillStyle = "#fff"; x.font = "900 84px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("KELUAR →", 256, 84); }) }), 0, 2.18, -0.1, Math.PI);

  // ---- desks: deretan lurus, monitor menghadap karakter duduk ----
  deskUnit(g, M, 1.6, 0.75, "LAPORAN", "#26355e", 0.3, false, 1.3, 0.85);        // Bapak (kiri layar)
  deskUnit(g, M, 0, 0.75, "TUGAS RAKA", "#0e9a8b", 0.34, false, 1.3, 0.9, true);      // Raka (monitor dinamis di atasnya)
  deskUnit(g, M, -1.6, 0.75, "JADWAL", "#c2337b", -0.3, false, 1.3, 0.85);        // Perempuan (kanan layar)
  deskUnit(g, M, -2.15, 2.28, "ARSIP", "#2f62c9", 0.25, false, 1.25, 0.8);   // baris latar (kedalaman)
  deskUnit(g, M, 2.3, 2.32, "DATA", "#5d7a3a", -0.25, false, 1.25, 0.8);
  chairUnit(g, M, 1.6, 1.5, "#37415c");
  chairUnit(g, M, 0, 1.5, "#2c5f57");
  chairUnit(g, M, -1.6, 1.5, "#7a2c52");
  // spare chair + coat stand + water dispenser (lived-in office)
  chairUnit(g, M, -3.0, -0.55, "#6e4a2c", 0.9);
  cyl(g, 0.03, 0.03, 1.78, std("#5d4630", 0.7), 3.35, 0.89, -0.4);
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2;
    cyl(g, 0.016, 0.016, 0.34, std("#5d4630", 0.7), 3.35 + Math.cos(a) * 0.13, 1.68, -0.4 + Math.sin(a) * 0.13, Math.cos(a) * 0.8); }
  box(g, 0.34, 0.62, 0.16, std("#37415c", 0.9), 3.22, 1.28, -0.52, 0.4); // hanging jacket
  box(g, 0.36, 1.02, 0.36, std("#eef1f4", 0.5), -3.35, 0.51, 2.5);
  cyl(g, 0.14, 0.16, 0.42, new THREE.MeshStandardMaterial({ color: "#7fc4e8", roughness: 0.15, transparent: true, opacity: 0.75 }), -3.35, 1.24, 2.5);
  plant(g, 2.85, 0.55, 1.15); plant(g, -2.95, 1.9, 0.9); plant(g, 3.45, 2.45, 0.8);

  // soft contact AO pools (nothing floats, corners sit down)
  for (const [ax, az, ar] of [[1.6, 0.95, 1.0], [-1.6, 0.97, 1.0], [0, 0.85, 1.0],
    [-2.15, 2.35, 0.9], [2.3, 2.4, 0.9], [2.85, 0.55, 0.5], [-3.0, -0.55, 0.55], [3.2, 1.55, 0.7]] as const)
    contactShadow(g, ax, 0.025, az, ar, ar * 0.72, 0.28);

  // ---- extra lived-in detail: AC, certificates, acoustic panels, ceiling
  // grid, wall-base AO, floor sheen, rug fringe (shape/element density) ----
  const ac = new THREE.Group(); ac.position.set(-2.35, 4.28, 2.86); g.add(ac);
  box(ac, 1.25, 0.34, 0.24, std("#f2f4f6", 0.42), 0, 0, 0);
  box(ac, 1.13, 0.05, 0.02, std("#c9d2dc", 0.5), 0, -0.1, -0.125);
  for (let i = 0; i < 12; i++) box(ac, 0.018, 0.16, 0.015, std("#aeb9c6", 0.55), -0.52 + i * 0.095, 0.045, -0.125);
  ball(ac, 0.014, new THREE.MeshBasicMaterial({ color: "#7dffb0", toneMapped: false }), 0.52, -0.1, -0.13);
  for (const [cx, cy, cw, ch, title] of [[-3.55, 2.9, 0.62, 0.8, "SERTIFIKAT"], [-3.55, 1.85, 0.62, 0.8, "PENGHARGAAN"]] as const) {
    const fr = new THREE.Group(); fr.position.set(cx, cy, 0.4); fr.rotation.y = Math.PI / 2; g.add(fr);
    box(fr, cw, ch, 0.045, std("#5d4630", 0.65), 0, 0, 0);
    plane(fr, cw - 0.1, ch - 0.1, new THREE.MeshStandardMaterial({ roughness: 0.55, map: canvasTex(320, 420, (x) => {
      x.fillStyle = "#fdf8ec"; x.fillRect(0, 0, 320, 420);
      x.strokeStyle = "#c9a35c"; x.lineWidth = 6; x.strokeRect(18, 18, 284, 384);
      x.fillStyle = "#26355e"; x.textAlign = "center"; x.font = "900 34px Arial"; x.fillText(title, 160, 92);
      x.fillStyle = "rgba(38,53,94,.45)";
      for (let i = 0; i < 5; i++) x.fillRect(58, 140 + i * 34, 204 - (i % 3) * 36, 10);
      x.fillStyle = "#d9b36a"; x.beginPath(); x.arc(160, 348, 30, 0, 7); x.fill();
      x.fillStyle = "#8f6f2e"; x.font = "900 30px Arial"; x.fillText("Gen", 160, 359);
    }) }), 0, 0, -0.028, Math.PI);
  }
  for (let i = 0; i < 4; i++) // acoustic felt panels, right wall
    box(g, 0.05, 1.9, 0.62, pbr(M.linen, 2.4, 3.4, ["#2c5f57", "#37415c", "#7a2c52", "#b98d5c"][i], 0.98, 0.25),
      3.78, 2.45, -0.9 + i * 0.72);
  for (let i = -3; i <= 3; i++) { // ceiling grid lines
    box(g, 0.035, 0.02, 8.6, std("#d8cfb8", 0.85), i * 1.35, 4.7, 0.3).castShadow = false;
    box(g, 10.6, 0.02, 0.035, std("#d8cfb8", 0.85), 0, 4.7, -2.4 + (i + 3) * 1.05).castShadow = false;
  }
  const aoTex = canvasTex(64, 256, (x) => {
    const gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(30,18,8,0)"); gr.addColorStop(1, "rgba(30,18,8,.5)");
    x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
  });
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false });
  const aoBack = plane(g, 11, 0.85, aoMat, 0, 0.425, 2.9, Math.PI); aoBack.renderOrder = 1;
  const aoL = plane(g, 8.6, 0.85, aoMat, -3.64, 0.425, 0.3, Math.PI / 2); aoL.renderOrder = 1;
  const aoR = plane(g, 8.6, 0.85, aoMat, 3.79, 0.425, 0.3, -Math.PI / 2); aoR.renderOrder = 1;
  // polished-floor sheen streaks under the windows (fake reflection)
  for (const wx of [-2.35, 2.4]) {
    const sheen = plane(g, 1.7, 3.6, new THREE.MeshBasicMaterial({ color: "#ffe2b0", transparent: true,
      opacity: 0.045, blending: THREE.AdditiveBlending, depthWrite: false }), wx + 0.9, 0.02, -0.5, 0, -Math.PI / 2);
    sheen.rotation.z = 0.42; sheen.renderOrder = 1;
  }
  for (let i = 0; i < 26; i++) { // rug fringe, front edge
    const fx = -2.05 + i * 0.165;
    tube(g, new THREE.Vector3(fx, 0.016, -1.1), new THREE.Vector3(fx + 0.02 * Math.sin(i * 2.7), 0.012, -1.24),
      0.006, 0.004, std("#d9c9a3", 0.95));
  }

  // ---- lived-in props: bins, backpack, bottles, books, floor cable ----
  for (const [bx, bz] of [[-0.35, 0.15], [2.25, 0.45], [-2.05, 0.5]] as const) {
    cyl(g, 0.15, 0.12, 0.34, std("#4a505c", 0.42, 0.55), bx, 0.17, bz);          // mesh-look bin
    cyl(g, 0.145, 0.145, 0.02, std("#2c3038", 0.6), bx, 0.345, bz);
    ball(g, 0.045, std("#f2eee2", 0.95), bx + 0.22, 0.045, bz + 0.14, 0.85);     // crumpled paper
  }
  { // backpack leaning on Sinta's desk leg
    const bp = new THREE.Group(); bp.position.set(-2.02, 0.26, 0.32); bp.rotation.set(-0.16, 0.5, 0.06); g.add(bp);
    box(bp, 0.34, 0.5, 0.2, pbr(M.linen, 2.6, 2.6, "#5d4a6e", 0.95, 0.3), 0, 0, 0);
    box(bp, 0.26, 0.3, 0.07, pbr(M.linen, 2.2, 2.2, "#4c3c5c", 0.95, 0.3), 0, -0.04, -0.13);
    const strap = mesh(bp, new THREE.TorusGeometry(0.11, 0.02, 8, 24, Math.PI), std("#3a2e48", 0.9), 0, 0.25, 0);
    strap.castShadow = true;
  }
  for (const [bx, bz, col] of [[0.52, 0.95, "#7fc4e8"], [-1.08, 0.98, "#e8a13a"], [2.05, 0.55, "#9ad67f"]] as const) {
    cyl(g, 0.035, 0.035, 0.21, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, transparent: true, opacity: 0.72, clearcoat: 0.6 }), bx, 0.9, bz);
    cyl(g, 0.016, 0.02, 0.045, std("#2c3038", 0.5), bx, 1.025, bz);
  }
  for (let i = 0; i < 3; i++) // book stack on Raka's desk corner
    box(g, 0.24 - i * 0.02, 0.035, 0.32, std(["#7a3b2e", "#2e4a6e", "#5d6e3a"][i], 0.82), 2.12, 0.81 + i * 0.037, 0.9, 0.14 - i * 0.1);
  box(g, 0.24, 0.09, 0.13, std("#dfe7ee", 0.85), -1.78, 0.84, 0.62, 0.2);        // tissue box
  ball(g, 0.035, std("#ffffff", 0.95), -1.78, 0.905, 0.62, 0.7);
  { // floor cable + power strip snaking to the front desk row
    const pts = [new THREE.Vector3(2.6, 0.03, 1.9), new THREE.Vector3(2.2, 0.025, 1.2),
      new THREE.Vector3(2.45, 0.025, 0.55), new THREE.Vector3(2.05, 0.03, 0.1)];
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.014, 8), std("#22252e", 0.65));
    cable.castShadow = true; cable.receiveShadow = true; g.add(cable);
    box(g, 0.3, 0.045, 0.1, std("#eef1f4", 0.55), 1.92, 0.035, 0.02, 0.35);
    ball(g, 0.012, new THREE.MeshBasicMaterial({ color: "#ff5c4a", toneMapped: false }), 1.84, 0.062, 0.05);
  }
  box(g, 0.55, 0.42, 0.55, std("#b99a72", 0.92), 3.05, 0.21, -1.15, 0.3);          // cardboard box, fg right
  box(g, 0.57, 0.05, 0.2, std("#a98a64", 0.92), 3.05, 0.44, -1.15, 0.3);
  box(g, 0.06, 0.02, 0.56, std("#8f7550", 0.9), 3.05, 0.43, -1.15, 0.3);

  // ---- pendant lamps (warm pools) ----
  const pendants: THREE.Group[] = [];
  const pendantLights: Dyn["pendantLights"] = [];
  for (const lx of [-1.6, 0.05, 1.75]) {
    const p = new THREE.Group(); p.position.set(lx, 4.7, 0.65); g.add(p); pendants.push(p);
    cyl(p, 0.014, 0.014, 1.05, std("#2c3038", 0.5, 0.4), 0, -0.52, 0);
    cyl(p, 0.07, 0.09, 0.05, std("#2c3038", 0.45, 0.5), 0, -0.02, 0); // ceiling canopy
    const shade = mesh(p, new THREE.ConeGeometry(0.36, 0.32, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: "#14532d", roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.9 }), 0, -1.12, 0);
    shade.castShadow = false; // kap mengarahkan cahaya ke bawah, tidak membayangi kerucut lampunya sendiri
    const bulbMat = new THREE.MeshStandardMaterial({ color: "#ffe9b0",
      emissive: "#ffca66", emissiveIntensity: 2.4, roughness: 0.4 });
    const bulb = ball(p, 0.085, bulbMat, 0, -1.26, 0);
    bulb.castShadow = false;
    const pl = new THREE.PointLight("#ffc98a", 0.9, 6.5, 1.8); pl.position.set(0, -1.32, 0); p.add(pl);
    const spot = new THREE.SpotLight("#ffd9a0", 6.5, 8, 0.66, 0.9, 1.5);
    spot.position.set(0, -1.3, 0); spot.target.position.set(0, -4.7, 0); p.add(spot, spot.target);
    // bayangan lampu ruangan: jatuh ke bawah menjauhi lampu gantung
    spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024);
    spot.shadow.bias = -0.0002; spot.shadow.normalBias = 0.02; spot.shadow.radius = 3;
    spot.shadow.camera.near = 0.3; spot.shadow.camera.far = 8;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca7a",
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 }));
    halo.scale.setScalar(1.15); halo.position.set(0, -1.27, 0); p.add(halo);
    pendantLights.push({ point: pl, spot, bulb: bulbMat, halo: halo.material as THREE.SpriteMaterial });
  }

  // ---- foreground depth: tanaman tepi kanan (tidak menutupi wajah/papan) ----
  plant(g, 3.3, -2.35, 1.35);

  const plaque = genPlaque(logoTex, 0.52); plaque.position.set(-1.02, 3.34, 2.9); g.add(plaque);
  // ---- wall clock: rim, glass highlight, hour/minute/second hands ----
  const clock = new THREE.Group(); clock.position.set(0.12, 3.18, 2.9); g.add(clock);
  cyl(clock, 0.52, 0.52, 0.07, std("#26355e", 0.45, 0.3), 0, 0, 0.02, 0, Math.PI / 2);
  const face = plane(clock, 0.98, 0.98, new THREE.MeshStandardMaterial({ map: clockTex(), transparent: true, roughness: 0.38 }), 0, 0, -0.025, Math.PI);
  face.castShadow = false;
  const hand = (len: number, w: number, color: string, z: number) => {
    const pivot = new THREE.Group(); pivot.position.z = z; clock.add(pivot);
    const m = box(pivot, w, len, 0.014, std(color, 0.5), 0, len / 2 - 0.06, 0);
    m.castShadow = false; return pivot;
  };
  const hourHand = hand(0.27, 0.05, "#26355e", -0.045), minHand = hand(0.4, 0.036, "#26355e", -0.055);
  const secHand = hand(0.44, 0.014, "#d63a2e", -0.065);
  ball(clock, 0.042, std("#d63a2e", 0.4), 0, 0, -0.07);
  const glint = plane(clock, 0.5, 0.98, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true,
    opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false }), -0.22, 0, -0.08, Math.PI);
  glint.rotation.z = 0.5; glint.renderOrder = 3;

  // ---- dynamic props: teks layar, monitor Raka, HP, sticky KOPI, tas ----
  const board = new THREE.Group(); board.position.set(...BOARD.pos); board.visible = false; g.add(board);
  plane(board, BOARD.w, BOARD.w * 340 / 1024,
    new THREE.MeshBasicMaterial({ map: boardTex(BOARD.lines[0], BOARD.lines[1], BOARD.bg), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);
  const board2 = new THREE.Group(); board2.position.set(...BOARD2.pos); board2.visible = false; g.add(board2);
  plane(board2, BOARD2.w, BOARD2.w * 340 / 1024,
    new THREE.MeshBasicMaterial({ map: boardTex(BOARD2.lines[0], BOARD2.lines[1], BOARD2.bg), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);
  // layar monitor Raka dinamis: daftar tugas SELESAI -> dokumen kosong kursor
  const screenCheck = canvasTex(640, 400, (x) => {
    x.fillStyle = "#eef6f1"; x.fillRect(0, 0, 640, 400);
    x.fillStyle = "#0e7a6e"; x.fillRect(0, 0, 640, 62);
    x.fillStyle = "#fff"; x.font = "900 34px Arial"; x.fillText("DAFTAR TUGAS", 26, 42);
    x.font = "900 30px Arial"; x.fillText("SELESAI", 452, 42);
    const tasks = ["Laporan harian", "Email masuk", "Data penjualan", "Revisi berkas", "Jadwal besok"];
    tasks.forEach((t, i) => {
      const y = 92 + i * 60;
      x.fillStyle = "#ffffff"; x.beginPath(); x.roundRect(24, y - 34, 592, 50, 10); x.fill();
      x.fillStyle = "#1faa59"; x.beginPath(); x.roundRect(40, y - 24, 32, 32, 7); x.fill();
      x.strokeStyle = "#fff"; x.lineWidth = 7; x.lineCap = "round"; x.beginPath();
      x.moveTo(47, y - 8); x.lineTo(54, y + 1); x.lineTo(66, y - 17); x.stroke();
      x.fillStyle = "#33414f"; x.font = "700 29px Arial"; x.fillText(t, 92, y + 2);
      x.strokeStyle = "rgba(51,65,79,.55)"; x.lineWidth = 4; x.beginPath();
      x.moveTo(90, y - 8); x.lineTo(90 + x.measureText(t).width + 6, y - 8); x.stroke();
    });
  });
  const emptyDoc = (cursor: boolean) => canvasTex(640, 400, (x) => {
    x.fillStyle = "#dfe6ee"; x.fillRect(0, 0, 640, 400);
    x.fillStyle = "#ffffff"; x.fillRect(150, 26, 340, 360);
    x.fillStyle = "#f4f7fa"; x.fillRect(150, 26, 340, 34);
    if (cursor) { x.fillStyle = "#26355e"; x.fillRect(178, 84, 5, 34); }
  });
  const screenEmptyA = emptyDoc(true), screenEmptyB = emptyDoc(false);
  const screen = plane(g, 0.639, 0.387, new THREE.MeshStandardMaterial({ map: screenCheck,
    emissive: "#ffffff", emissiveMap: screenCheck, emissiveIntensity: 0.55, roughness: 0.32 }),
    0.34, 1.204, 0.602);
  screen.castShadow = false;
  // map terbuka + pulpen di meja Raka (properti pura-pura sibuk)
  box(g, 0.44, 0.016, 0.32, std("#b03a2e", 0.75), -0.42, 0.8, 0.98, 0.16);
  box(g, 0.4, 0.012, 0.29, std("#ffffff", 0.9), -0.42, 0.812, 0.98, 0.1);
  cyl(g, 0.011, 0.011, 0.17, std("#26355e", 0.45), -0.2, 0.825, 1.06, Math.PI / 2);
  // HP Raka (dinamis mengikuti tangan kanan, layar menyala)
  const phone = new THREE.Group(); phone.visible = false; g.add(phone);
  box(phone, 0.128, 0.256, 0.016, std("#171a20", 0.35, 0.3), 0, 0, 0);
  const phoneScreen = canvasTex(220, 440, (x) => {
    x.fillStyle = "#101820"; x.fillRect(0, 0, 220, 440);
    const cols = ["#0e9a8b", "#c2337b", "#2f62c9", "#d9a441", "#5d7a3a", "#8f2c5f"];
    for (let i = 0; i < 6; i++) {
      x.fillStyle = "#1d2a38"; x.beginPath(); x.roundRect(14, 18 + i * 70, 192, 58, 12); x.fill();
      x.fillStyle = cols[i]; x.beginPath(); x.arc(48, 47 + i * 70, 19, 0, 7); x.fill();
      x.fillStyle = "rgba(255,255,255,.75)"; x.fillRect(80, 34 + i * 70, 104, 10);
      x.fillStyle = "rgba(255,255,255,.4)"; x.fillRect(80, 54 + i * 70, 72, 9);
    }
  });
  phoneScreen.wrapS = phoneScreen.wrapT = THREE.RepeatWrapping;
  plane(phone, 0.114, 0.24, new THREE.MeshStandardMaterial({ map: phoneScreen,
    emissive: "#ffffff", emissiveMap: phoneScreen, emissiveIntensity: 1.35, roughness: 0.25 }), 0, 0, 0.01);
  // jempol Raka di atas layar, bergerak menggulir (scroll terbaca penonton)
  const phoneThumb = ball(phone, 0.03, std("#f2c49b", 0.65), 0.028, -0.02, 0.022, 1.7);
  phoneThumb.rotation.z = -0.25; phoneThumb.castShadow = false;
  const phoneGlow = new THREE.PointLight("#cfe6f5", 1.15, 1.7, 1.6);
  phoneGlow.position.set(0, 0.22, -0.3); phone.add(phoneGlow);
  // properti acungan jempol bapak: kepalan + jempol tegak besar, mengikuti tangan kanan
  const thumbUp = new THREE.Group(); thumbUp.visible = false; g.add(thumbUp);
  ball(thumbUp, 0.082, std("#f2c49b", 0.65), 0, 0, 0, 0.9);
  cyl(thumbUp, 0.034, 0.04, 0.17, std("#f2c49b", 0.65), 0.01, 0.13, 0);
  ball(thumbUp, 0.037, std("#f2c49b", 0.65), 0.01, 0.225, 0);
  // sticky note KOPI terpisah di atas papan gabus (bergoyang di shot 5)
  const sticky = new THREE.Group(); sticky.position.set(-1.13, 1.79, 2.852); g.add(sticky);
  const stickyPlane = plane(sticky, 0.21, 0.18, new THREE.MeshStandardMaterial({ roughness: 0.9,
    map: canvasTex(220, 190, (x) => {
      x.fillStyle = "#ffe3c2"; x.fillRect(0, 0, 220, 190);
      x.fillStyle = "#d63a2e"; x.beginPath(); x.arc(110, 24, 11, 0, 7); x.fill();
      x.fillStyle = "#333"; x.font = "900 44px Arial"; x.textAlign = "center"; x.fillText("KOPI", 110, 96);
      x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(38, 122, 144, 10); x.fillRect(38, 146, 100, 10);
    }) }), 0, -0.09, 0, Math.PI);
  stickyPlane.castShadow = false;
  const bag = new THREE.Group(); g.add(bag);
  box(bag, 0.36, 0.44, 0.16, pbr(M.linen, 2.4, 2.4, "#8f1f57", 0.92, 0.3), 0, 0, 0);
  box(bag, 0.38, 0.1, 0.17, std("#d9b36a", 0.4, 0.5), 0, 0.19, 0);
  box(bag, 0.26, 0.24, 0.04, pbr(M.linen, 2, 2, "#6e1743", 0.92, 0.3), 0, -0.04, -0.09);
  const bagHandle = mesh(bag, new THREE.TorusGeometry(0.14, 0.024, 10, 28, Math.PI), std("#5d4630", 0.7), 0, 0.22, 0);
  bagHandle.castShadow = true;


  // dinding depan ruang kerja: bukaan lebar tengah (kamera wide lewat
  // sini), segmen samping + atas menghalangi matahari; backdrop koridor
  // hangat di belakang bukaan supaya shot over-shoulder tidak kosong.
  box(g, 2.4, 4.8, 0.18, pbr(wallSet, 1.2, 2, "#f3e8d2", 0.94, 0.4), -3.2, 2.4, -3.05);
  box(g, 2.4, 4.8, 0.18, pbr(wallSet, 1.2, 2, "#f3e8d2", 0.94, 0.4), 3.2, 2.4, -3.05);
  box(g, 4.0, 1.5, 0.18, pbr(wallSet, 2, 0.8, "#f3e8d2", 0.94, 0.4), 0, 4.05, -3.05);
  box(g, 0.12, 3.3, 0.24, std("#5d4630", 0.7), -2.0, 1.65, -3.05);
  box(g, 0.12, 3.3, 0.24, std("#5d4630", 0.7), 2.0, 1.65, -3.05);
  const corridor = plane(g, 9, 5.2, new THREE.MeshStandardMaterial({ roughness: 0.95,
    map: canvasTex(1024, 600, (x) => {
      const gr = x.createLinearGradient(0, 0, 0, 600);
      gr.addColorStop(0, "#8a6a4a"); gr.addColorStop(0.55, "#6e5236"); gr.addColorStop(1, "#4c3823");
      x.fillStyle = gr; x.fillRect(0, 0, 1024, 600);
      for (const dx of [120, 760]) { // pintu koridor bercahaya
        x.fillStyle = "#3a2a1a"; x.fillRect(dx, 150, 150, 450);
        x.fillStyle = "#f7c873"; x.fillRect(dx + 18, 180, 114, 200);
        x.fillStyle = "#5d4630"; x.fillRect(dx + 18, 400, 114, 180);
      }
      x.fillStyle = "#26355e"; x.beginPath(); x.roundRect(392, 70, 240, 74, 18); x.fill();
      x.fillStyle = "#fff"; x.font = "900 44px Arial"; x.textAlign = "center";
      x.fillText("KELUAR", 512, 120);
      for (const lx of [300, 512, 724]) {
        const glow = x.createRadialGradient(lx, 60, 4, lx, 60, 90);
        glow.addColorStop(0, "rgba(255,220,160,.95)"); glow.addColorStop(1, "rgba(255,220,160,0)");
        x.fillStyle = glow; x.fillRect(lx - 90, 0, 180, 160);
      }
    }) }), 0, 2.4, -5.6);
  corridor.castShadow = false; corridor.receiveShadow = false;
  plant(g, -2.6, -2.55, 0.95); plant(g, 2.6, -2.55, 0.9);

  // Bayangan fisik (perintah Falken 18 Des 2026, berlaku semua bagian):
  // dinding/plafon/fasad MENGHALANGI matahari — matahari hanya masuk lewat
  // bukaan jendela (terhalang mullion + blind), jadi karakter di depan
  // dinding padat tidak punya bayangan matahari menembus dinding; bayangan
  // mereka di dalam ruangan berasal dari lampu gantung di atasnya.
  g.updateMatrixWorld(true);

  return { group: g, dyn: { board, board2, hourHand, minHand, secHand, bag,
    phone, phoneScreen, phoneThumb, thumbUp, sticky, screen, screenCheck, screenEmptyA, screenEmptyB, nightWindows,
    dust, shaftMat, pendants, pendantLights } };
};


function addCharacter(chars: THREE.Group, cast: CastMember, pose: Pose3,
  env: Env, squash = 1, hairLag = 0): THREE.Group {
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
  const contact = contactShadow(g, fx, 0.04, fz - 0.04, 0.44, 0.34, 0.34);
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
  if (cast.glasses) { // kacamata bapak: dua ring + jembatan di depan mata
    const toCam = new THREE.Vector3(env.cam[0], 0, env.cam[2]).sub(
      new THREE.Vector3(jt.head.x, 0, jt.head.z)).normalize();
    const right = new THREE.Vector3(-toCam.z, 0, toCam.x);
    const glassMat = std("#26221f", 0.4, 0.3);
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.02, 10, 28), glassMat);
      ring.position.copy(jt.head).addScaledVector(toCam, 0.44)
        .addScaledVector(right, side * 0.2).add(new THREE.Vector3(0, 0.1, 0));
      ring.lookAt(ring.position.clone().add(toCam));
      ring.castShadow = true; g.add(ring);
      tube(g, ring.position.clone().addScaledVector(right, side * 0.16),
        jt.head.clone().addScaledVector(right, side * 0.48).add(new THREE.Vector3(0, 0.12, 0)),
        0.016, 0.016, glassMat);
    }
    tube(g, jt.head.clone().addScaledVector(toCam, 0.44).addScaledVector(right, -0.05).add(new THREE.Vector3(0, 0.12, 0)),
      jt.head.clone().addScaledVector(toCam, 0.44).addScaledVector(right, 0.05).add(new THREE.Vector3(0, 0.12, 0)),
      0.018, 0.018, glassMat);
  }
  const sq = clampRange(squash, 0.84, 1.14);
  g.scale.set(1 + (1 - sq) * 0.38, sq, 1 + (1 - sq) * 0.22);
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

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.3; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#f2d8ae");
    scene.fog = new THREE.Fog("#eed9b8", 26, 72); // aerial tetap jernih, kedalaman udara lembut
    const L = mountLights(scene, gl);
    // warm sun slanting in from the back windows → long soft shadows toward camera;
    // cool fill from camera-left so card faces stay readable (warm-cold cinematic)
    const cool = new THREE.DirectionalLight("#bcd4f2", 0.32);
    cool.position.set(-4, 3.2, -6); scene.add(cool, cool.target);
    scene.add(new THREE.HemisphereLight("#fff1d8", "#6e5236", 0.3));
    const logo = loadGenLogo(staticFile("logo-gen.png"));
    const office = buildOffice(logo.tex); scene.add(office.group);
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); scene.add(chars);
    return { L, chars, dyn: office.dyn,
      load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); await logo.ready; } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and PBR textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = cinemaCam(F);
  cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.rotation.z += THREE.MathUtils.degToRad(s.roll);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  const nt = nightT(F);
  const l = W.L.blend("afternoon", "afternoon", 0);
  W.L.light.move(new THREE.Vector3(...SUN_DIR)); // matahari sore lewat jendela belakang
  W.L.light.sun.color.set("#ffd9a3").lerp(new THREE.Color("#7d94c8"), nt);
  W.L.light.sun.intensity = 7.4 * (1 - nt) + 0.35 * nt; // malam: matahari mati, lampu meja Raka yang hidup
  scene.background = new THREE.Color("#f2d8ae").lerp(new THREE.Color("#16233a"), nt);
  W.L.light.sun.shadow.radius = 1.15; // crisp silhouette edge, lightly softened
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.55 - 0.34 * nt; // fill cukup: area terhalang dinding tetap terbaca, tidak ditelan gelap
  scene.environmentIntensity = 0.3 - 0.16 * nt;
  W.L.light.fit(cam, 11, 5.5); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  // dynamic props + living effects for this frame
  const d = W.dyn;
  const bk = popScale(F, BEATS.text1);
  d.board.visible = bk > 0.01; d.board.scale.setScalar(Math.max(0.01, bk));
  d.board.position.set(BOARD.pos[0], BOARD.pos[1] + 0.07 * bk + 0.012 * Math.sin(F * 0.16), BOARD.pos[2]);
  d.board.rotation.z = -0.02 * bk;
  const bk2 = popScale(F, BEATS.text2);
  d.board2.visible = bk2 > 0.01; d.board2.scale.setScalar(Math.max(0.01, bk2));
  d.board2.position.set(BOARD2.pos[0], BOARD2.pos[1] + 0.07 * bk2 + 0.012 * Math.sin(F * 0.16 + 1), BOARD2.pos[2]);
  d.board2.rotation.z = 0.015 * bk2;
  const mins = clockMinutes(F);
  d.minHand.rotation.z = ((mins % 60) / 60) * Math.PI * 2;
  d.hourHand.rotation.z = (((mins / 60) % 12) / 12) * Math.PI * 2;
  d.secHand.rotation.z = ((F % 30) / 30) * Math.PI * 2 * (1 - nt * 0.55); // tik-tak melambat malam
  // layar monitor: SELESAI sampai shot 4, lalu dokumen kosong kursor berkedip
  const screenMat = d.screen.material as THREE.MeshStandardMaterial;
  const wantTex = F < 300 ? d.screenCheck : (Math.floor(F / 16) % 2 === 0 ? d.screenEmptyA : d.screenEmptyB);
  if (screenMat.map !== wantTex) { screenMat.map = wantTex; screenMat.emissiveMap = wantTex; screenMat.needsUpdate = true; }
  screenMat.emissiveIntensity = 0.55 + 0.35 * nt;
  const ph = rakaPhone(F);
  d.phone.visible = ph.visible;
  d.phone.position.set(...ph.pos);
  // layar miring ke atas menghadap wajah Raka + terbaca kamera samping (scroll jelas)
  d.phone.rotation.set(0.78, Math.PI + 0.18, 0.05 * Math.sin(F * 0.55));
  d.phoneScreen.offset.y = -((F * 0.012) % 1); // isi layar bergulir terus saat scroll
  d.phoneThumb.position.y = -0.055 + 0.075 * (0.5 + 0.5 * Math.sin(F * 0.55));
  const thT = seg(F, BEATS.thumbsUp[0], BEATS.thumbsUp[0] + 14) *
    (1 - seg(F, BEATS.thumbsUp[1] - 6, BEATS.thumbsUp[1] + 10));
  d.thumbUp.visible = thT > 0.03;
  if (d.thumbUp.visible) {
    const bp = bapakPose(F);
    d.thumbUp.position.set(bp.handR[0] * D_SCALE, bp.handR[1] * D_SCALE + 0.03, bp.handR[2] * D_SCALE);
    d.thumbUp.scale.setScalar(Math.max(0.01, thT * 1.35));
    d.thumbUp.rotation.z = 0.1 * Math.sin(F * 0.8);
  }
  const bagS = perempuanBag(F);
  d.bag.position.set(...bagS.pos); d.bag.rotation.z = bagS.rotZ;
  d.bag.rotation.y = 0.2 * seg(F, 52, 90);
  d.sticky.rotation.z = 0.14 * Math.sin(F * 0.16) * seg(F, 400, 450); // humor kecil shot 5
  for (const m of d.nightWindows) m.opacity = nt;
  d.dust.position.y = 0.05 * Math.sin(F * 0.021); d.dust.position.x = 0.06 * Math.sin(F * 0.013 + 2);
  d.shaftMat.opacity = (0.16 + 0.025 * Math.sin(F * 0.045)) * (1 - nt);
  d.pendants.forEach((p, i) => { p.rotation.z = 0.012 * Math.sin(F * 0.05 + i * 2.1); p.rotation.x = 0.009 * Math.sin(F * 0.041 + i); });
  // malam: hanya lampu gantung di atas meja Raka (tengah) yang menyala
  d.pendantLights.forEach((pl, i) => {
    const keep = i === 1 ? 1 : 1 - nt;
    pl.point.intensity = 0.9 * keep + (i === 1 ? 0.5 * nt : 0);
    pl.spot.intensity = 6.5 * keep + (i === 1 ? 3.5 * nt : 0);
    pl.bulb.emissiveIntensity = 2.4 * keep;
    pl.halo.opacity = 0.4 * keep + (i === 1 ? 0.18 * nt : 0);
  });

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(-0.45, 0.55, -0.7).normalize(); // character key from camera side; world sun stays at back window
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#120d08", shadowStrength: 0.12, shadowLength: 1, ground: 0.034 }; // faint kit blob only; the readable shadow is the real shadow-map silhouette
  useLayoutEffect(() => {
    const list: { cast: CastMember; pose: Pose3; squash: number; hairLag: number }[] = [
      { cast: PEREMPUAN, pose: perempuanPose(F), squash: workerSquash(4.4)(F), hairLag: 0.03 * Math.sin(F * 0.12) },
      { cast: BAPAK, pose: bapakPose(F), squash: workerSquash(2.1)(F), hairLag: 0.02 * Math.sin(F * 0.1 + 2) },
      { cast: RAKA, pose: rakaPose(F), squash: rakaSquash(F), hairLag: rakaHairLag(F) },
    ];
    const gs = list.map((c) => addCharacter(W.chars, c.cast, c.pose, env, c.squash, c.hairLag));
    applySiteLight(W.chars, { color: "#fff3e0", ambient: "#e2d4c2", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const Kantor4B2: React.FC = () => {
  const F = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#e9dcc2" }}>
      <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
        gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: 54, near: 0.05, far: 2500 }}>
        <Inner />
      </ThreeCanvas>
      {/* film grade: warm highlights, cool shadows, gentle vignette */}
      <AbsoluteFill style={{ background:
        "linear-gradient(180deg, rgba(255,186,102,0.11) 0%, rgba(0,0,0,0) 36%, rgba(24,58,84,0.15) 100%)",
        pointerEvents: "none" }} />
      <AbsoluteFill style={{ background:
        "radial-gradient(ellipse 86% 76% at 50% 46%, rgba(0,0,0,0) 60%, rgba(34,20,8,0.36) 100%)",
        pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#060a14", opacity: fadeOutOpacity(F), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
