// Kantor realistis · card characters (Falken-approved kit) in a Revisi-style
// realistic office, v2 graphics upgrade: 2k photo PBR CC0 (wood floor with
// clearcoat sheen, bright beige wall, oak-veneer desks, carpet, chair leather,
// linen), REAL window openings in the back wall so the warm sun throws
// window-shaped patches + venetian-blind stripes across floor and desks,
// gradient light shafts with dust, pendant spot pools, contact AO,
// warm-cold film grade. Cinematic camera per beat (layout.ts SHOT_LIST).
//   npx remotion still examples/kantor_realistis/index.ts KantorRealistis out/kr-90.png --frame=90 --scale=0.5 --gl=swangle
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { applySiteLight } from "../../kit/character/paint";
import { roundedBox, texBase, texturesReady, pbrSet, type PBRSet } from "../../kit/materials";
import { POSES, folderStack, sintaBag, dimasPhone } from "./acting";
import { mountLights, skyUrls, haloTex } from "../pirate_ship/lights";
import { contactShadow } from "../../kit/light";
import { BEATS, D_SCALE, WIDTH, HEIGHT, popScale, clockMinutes, cinemaCam, flashOpacity, SUN_DIR } from "./layout";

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
  m.castShadow = false; return m;
};

// ---------- canvas-painted detail textures ----------
const boardTex = (line1: string, line2: string, bg: string) => canvasTex(1024, 340, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(14, 14, 996, 312, 46); x.fill();
  x.lineWidth = 16; x.strokeStyle = "#241a16"; x.stroke();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 118px Arial, sans-serif"; x.fillText(line1, 512, 118);
  x.font = "900 92px Arial, sans-serif"; x.fillText(line2, 512, 244);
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
  monDx: number | null, screenToCam: boolean, w = 1.42, monScale = 1) => {
  box(g, w, 0.055, 0.78, M.deskWood, x, 0.765, z);                       // worn-wood top
  box(g, w - 0.04, 0.02, 0.72, std("#8a6844", 0.7), x, 0.728, z);         // edge band shadow line
  box(g, w - 0.1, 0.05, 0.66, std("#6e4a2c", 0.8), x, 0.71, z);
  box(g, w - 0.24, 0.42, 0.035, pbr(pbrSet("oak_veneer_01", "2k"), 1.2, 0.5, "#c8a878", 0.82, 0.45), x, 0.47, z + 0.3); // modesty panel
  box(g, w - 0.5, 0.07, 0.16, std("#3a3f4a", 0.55, 0.4), x, 0.66, z + 0.24); // cable tray
  tube(g, new THREE.Vector3(x - 0.2, 0.63, z + 0.24), new THREE.Vector3(x - 0.24, 0.06, z + 0.28), 0.013, 0.013, std("#1c1f26", 0.6));
  ball(g, 0.035, std("#f4efe2", 0.6), x - 0.24, 0.05, z + 0.28, 0.6);     // floor power brick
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
  if (monDx !== null) monitor(g, x + monDx, 0.79, z + 0.04, title, accent, monScale, screenToCam);
  // keyboard with real key texture, mouse, mug, papers, pen cup, sticky notes
  const kb = box(g, 0.56, 0.028, 0.2, std("#2b2f38", 0.6), x - (monDx ?? 0) * 0.3, 0.81, z - 0.2, 0.04);
  plane(g, 0.53, 0.175, new THREE.MeshStandardMaterial({ map: keyboardTex(), roughness: 0.62 }),
    kb.position.x, 0.826, z - 0.2, 0, -Math.PI / 2);
  const mouse = ball(g, 0.045, std("#24272f", 0.35), x - (monDx ?? 0) * 0.3 + 0.42, 0.815, z - 0.19, 0.55);
  mouse.scale.x = 0.75; mouse.scale.z = 1.25;
  cyl(g, 0.047, 0.04, 0.11, std(accent, 0.4), x - w / 2 + 0.16, 0.85, z - 0.24);
  cyl(g, 0.04, 0.04, 0.012, std("#4a2c17", 0.25), x - w / 2 + 0.16, 0.9, z - 0.24);
  for (let i = 0; i < 3; i++)
    box(g, 0.3, 0.008, 0.42, std("#ffffff", 0.9), x - w / 2 + 0.24 + i * 0.012, 0.8 + i * 0.009, z + 0.08, 0.18 - i * 0.07);
  cyl(g, 0.045, 0.04, 0.12, std("#37415c", 0.5), x + w / 2 - 0.14, 0.855, z + 0.22);
  for (let i = 0; i < 4; i++)
    cyl(g, 0.008, 0.008, 0.2, std(["#d63a2e", "#2f62c9", "#f2b92e", "#0e9a8b"][i], 0.5),
      x + w / 2 - 0.16 + i * 0.02, 0.95, z + 0.22, (i - 1.5) * 0.14);
  box(g, 0.11, 0.11, 0.006, std("#ffe98a", 0.9), x + 0.18, 0.86, z + 0.3, 0.2);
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

type Dyn = { folders: THREE.Group; folderKids: THREE.Object3D[]; boardTask: THREE.Group; boardHome: THREE.Group;
  hourHand: THREE.Group; minHand: THREE.Group; secHand: THREE.Group; bag: THREE.Group; phone: THREE.Group;
  gameGlow: THREE.Mesh; dust: THREE.Points; shaftMat: THREE.MeshBasicMaterial; pendants: THREE.Group[] };

const buildOffice = (): { group: THREE.Group; dyn: Dyn } => {
  const g = new THREE.Group();
  const floorSet = pbrSet("wood_floor", "2k"), wallSet = pbrSet("beige_wall_001", "2k"),
    deskSet = pbrSet("oak_veneer_01", "2k"), carpetSet = pbrSet("dirty_carpet", "2k");
  const M: Mats = { deskWood: pbr(deskSet, 1.3, 0.85, "#d3b28c", 0.62, 0.85, 0.34),
    darkMetal: std("#454b58", 0.32, 0.7), black: std("#22252e", 0.5),
    leather: pbrSet("leather_white", "2k"), linen: pbrSet("rough_linen", "2k") };

  // ---- floor: photo wood planks with sheen + patterned rug ----
  const floor = plane(g, 17, 15, pbr(floorSet, 3.1, 2.8, "#d9bfa0", 0.46, 1.05, 0.55), 0, 0, 1.4, 0, -Math.PI / 2);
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
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#f0e3cb", 0.94, 0.4), -3.75, 3.3, 0.3).castShadow = false;
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#ecdec4", 0.94, 0.4), 3.9, 3.3, 0.3).castShadow = false;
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
  box(g, 11, 0.14, 9, std("#f6efdd", 0.95), 0, 4.78, 0.3).castShadow = false;
  for (const bz of [-1.6, 0.5, 2.6]) box(g, 11, 0.2, 0.24, pbr(deskSet, 5, 0.4, "#b98d5c", 0.8, 0.5), 0, 4.62, bz).castShadow = false;
  for (const bx of [-2.4, 0, 2.4]) box(g, 1.7, 0.05, 0.7, new THREE.MeshStandardMaterial({
    color: "#fff3d0", emissive: "#ffdf9e", emissiveIntensity: 0.55, roughness: 0.6 }), bx, 4.7, 0.5);

  // ---- windows: city view, mullions, half blinds, warm light shafts ----
  const shaftMat = new THREE.MeshBasicMaterial({ color: "#ffd98f", map: shaftTex(), transparent: true, opacity: 0.17,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const patchMat = new THREE.MeshBasicMaterial({ color: "#ffca7a", map: patchTex(), transparent: true, opacity: 0.13,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  for (const wx of [-2.35, 2.4]) {
    box(g, 1.85, 2.5, 0.1, std("#5d4630", 0.7), wx, 2.72, 2.93);
    plane(g, 1.68, 2.33, new THREE.MeshBasicMaterial({ map: windowViewTex(wx > 0), color: "#e8e2d4" }), wx, 2.72, 2.875, Math.PI);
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
    // warm window-pane patch where the sun lands on the floor
    const patch = plane(g, 2.5, 3.1, patchMat, wx + 1.05, 0.03, 0.55, 0, -Math.PI / 2);
    patch.rotation.z = 0.5; patch.renderOrder = 2;
  }
  // dust motes drifting in the shafts
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(380 * 3);
  for (let i = 0; i < 380; i++) {
    const wx = i % 2 ? 2.4 : -2.35, t = ((i * 167) % 100) / 100; // along the shaft
    dustPos[i * 3] = wx + t * 1.5 + (((i * 137) % 120) - 60) / 100;
    dustPos[i * 3 + 1] = 3.5 - t * 3.1 + (((i * 211) % 70) - 35) / 100;
    dustPos[i * 3 + 2] = 2.7 - t * 2.9 + (((i * 89) % 80) - 40) / 100;
  }
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: "#ffedb8", size: 0.021,
    transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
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

  // ---- desks: hero row + a background row for depth (bg never empty) ----
  deskUnit(g, M, 1.42, 0.84, "LAPORAN", "#f07d1e", null, false);          // Dimas (phone unoccluded)
  deskUnit(g, M, -1.3, 0.86, "JADWAL", "#c2337b", -0.62, false, 1.42, 0.85); // Sinta
  deskUnit(g, M, 0.48, 0.58, "TUGAS RAKA", "#0e9a8b", -0.48, true, 1.42, 0.88); // Raka, screen to camera
  deskUnit(g, M, -2.15, 2.05, "ARSIP", "#2f62c9", 0.3, false, 1.3, 0.8);   // background row
  deskUnit(g, M, 2.3, 2.1, "DATA", "#5d7a3a", -0.3, false, 1.3, 0.8);
  chairUnit(g, M, 1.42, 1.52, "#37415c"); chairUnit(g, M, -1.3, 1.54, "#7a2c52");
  chairUnit(g, M, 0.05, 1.08, "#2c5f57", -0.7);
  chairUnit(g, M, -2.15, 2.62, "#4a5568", 0.25); chairUnit(g, M, 2.3, 2.66, "#5d4a6e", -0.2);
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
  for (const [ax, az, ar] of [[1.42, 0.95, 1.05], [-1.3, 0.97, 1.05], [0.48, 0.72, 1.05],
    [-2.15, 2.15, 0.95], [2.3, 2.2, 0.95], [2.85, 0.55, 0.5], [-3.0, -0.55, 0.55], [3.2, 1.55, 0.7]] as const)
    contactShadow(g, ax, 0.025, az, ar, ar * 0.72, 0.44);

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
  for (const [bx, bz, col] of [[0.95, 0.32, "#7fc4e8"], [-0.72, 0.55, "#e8a13a"], [1.95, 0.6, "#9ad67f"]] as const) {
    cyl(g, 0.035, 0.035, 0.21, new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.12, transparent: true, opacity: 0.72, clearcoat: 0.6 }), bx, 0.9, bz);
    cyl(g, 0.016, 0.02, 0.045, std("#2c3038", 0.5), bx, 1.025, bz);
  }
  for (let i = 0; i < 3; i++) // book stack on Raka's desk corner
    box(g, 0.24 - i * 0.02, 0.035, 0.32, std(["#7a3b2e", "#2e4a6e", "#5d6e3a"][i], 0.82), 1.02, 0.81 + i * 0.037, 0.86, 0.14 - i * 0.1);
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
  for (const lx of [-1.6, 0.05, 1.75]) {
    const p = new THREE.Group(); p.position.set(lx, 4.7, 0.65); g.add(p); pendants.push(p);
    cyl(p, 0.014, 0.014, 1.05, std("#2c3038", 0.5, 0.4), 0, -0.52, 0);
    cyl(p, 0.07, 0.09, 0.05, std("#2c3038", 0.45, 0.5), 0, -0.02, 0); // ceiling canopy
    const shade = mesh(p, new THREE.ConeGeometry(0.36, 0.32, 28, 1, true),
      new THREE.MeshStandardMaterial({ color: "#2c4f57", roughness: 0.38, metalness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.9 }), 0, -1.12, 0);
    shade.castShadow = true;
    const bulb = ball(p, 0.085, new THREE.MeshStandardMaterial({ color: "#ffe9b0",
      emissive: "#ffca66", emissiveIntensity: 2.4, roughness: 0.4 }), 0, -1.26, 0);
    bulb.castShadow = false;
    const pl = new THREE.PointLight("#ffc98a", 0.9, 6.5, 1.8); pl.position.set(0, -1.32, 0); p.add(pl);
    const spot = new THREE.SpotLight("#ffd9a0", 6.5, 8, 0.66, 0.9, 1.5);
    spot.position.set(0, -1.3, 0); spot.target.position.set(0, -4.7, 0); p.add(spot, spot.target);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca7a",
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 }));
    halo.scale.setScalar(1.15); halo.position.set(0, -1.27, 0); p.add(halo);
  }

  // ---- foreground depth: glass partition edge + leaves (never over faces) ----
  const glass = plane(g, 1.5, 3.4, new THREE.MeshStandardMaterial({ color: "#bcd9e8", roughness: 0.08,
    metalness: 0.1, transparent: true, opacity: 0.16, side: THREE.DoubleSide }), -3.15, 1.9, -2.5, 0.5);
  glass.renderOrder = 4;
  box(g, 0.06, 3.4, 0.06, M.darkMetal, -2.48, 1.9, -2.14, 0.5);
  box(g, 1.5, 0.3, 0.02, new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, roughness: 0.6 }), -3.15, 1.55, -2.49, 0.5);
  plant(g, 3.3, -2.35, 1.35);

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

  // ---- dynamic props: folders, pop boards, bag, phone ----
  const folders = new THREE.Group(); g.add(folders);
  const folderKids: THREE.Object3D[] = [];
  ["#f2b92e", "#d63a2e", "#2f62c9", "#0e9a8b", "#c2337b", "#f07d1e"].forEach((c, i) => {
    const f = box(folders, 0.47, 0.038, 0.35, std(c, 0.75), (i % 3 - 1) * 0.02, i * 0.045, (i % 2) * 0.02, (i - 2.5) * 0.09);
    box(folders, 0.17, 0.02, 0.1, std("#ffffff", 0.9), -0.12, i * 0.045 + 0.028, -0.09, (i - 2.5) * 0.09);
    folderKids.push(f);
  });
  const mkBoard = (l1: string, l2: string, bg: string) => {
    const b = new THREE.Group(); b.position.set(0, 2.5, 0.35); b.visible = false; g.add(b);
    plane(b, 2.05, 0.68, new THREE.MeshBasicMaterial({ map: boardTex(l1, l2, bg), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);
    return b;
  };
  const boardTask = mkBoard("TUGAS", "TAMBAHAN!", "#d63a2e");
  const boardHome = mkBoard("17.00", "PULANG!", "#0e9a8b");
  const bag = new THREE.Group(); g.add(bag);
  box(bag, 0.35, 0.42, 0.14, std("#8f1f57", 0.65), 0, 0, 0);
  box(bag, 0.37, 0.1, 0.15, std("#d9b36a", 0.4, 0.5), 0, 0.18, 0);
  const handle = mesh(bag, new THREE.TorusGeometry(0.14, 0.024, 10, 28, Math.PI), std("#5d4630", 0.7), 0, 0.21, 0);
  handle.castShadow = true;
  const phone = new THREE.Group(); g.add(phone);
  box(phone, 0.46, 0.26, 0.028, std("#171a20", 0.35, 0.3), 0, 0, 0);
  const gameGlow = plane(phone, 0.425, 0.225, new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 128, (x) => {
    x.fillStyle = "#173a6e"; x.fillRect(0, 0, 256, 128);
    x.fillStyle = "#5fe6e0"; x.beginPath(); x.arc(70, 64, 26, 0, 7); x.fill();
    x.fillStyle = "#ffd23a"; x.fillRect(150, 30, 70, 16); x.fillRect(150, 58, 48, 16); x.fillRect(150, 86, 60, 16);
    x.fillStyle = "#ff5c7a"; x.beginPath(); x.arc(215, 95, 13, 0, 7); x.fill();
  }) }), 0, 0, -0.017, Math.PI);

  // Back-wall architecture does NOT cast: the characters stand in front of
  // the solid centre wall, so a physically-shadowed wall would put them in
  // wall shadow and their own sun silhouette could never form. Film cheat
  // (standard window-light rig): the sun floods in as window light, the
  // fake pane patches sell the windows, and characters/desks/chairs cast
  // the real model-shaped shadows toward the camera.
  g.updateMatrixWorld(true);
  const wp = new THREE.Vector3();
  g.traverse((o) => {
    const mm = o as THREE.Mesh;
    if (!mm.isMesh) return;
    mm.getWorldPosition(wp);
    if (wp.z > 2.5) mm.castShadow = false;
  });

  return { group: g, dyn: { folders, folderKids, boardTask, boardHome, hourHand, minHand, secHand,
    bag, phone, gameGlow, dust, shaftMat, pendants } };
};

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.3; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#e9dcc2");
    scene.fog = new THREE.Fog("#e9dcc2", 10.5, 22); // gentle air depth
    const L = mountLights(scene, gl);
    // warm sun slanting in from the back windows → long soft shadows toward camera;
    // cool fill from camera-left so card faces stay readable (warm-cold cinematic)
    const cool = new THREE.DirectionalLight("#bcd4f2", 0.2);
    cool.position.set(-4, 3.2, -6); scene.add(cool, cool.target);
    scene.add(new THREE.HemisphereLight("#fff1d8", "#6e5236", 0.16));
    const office = buildOffice(); scene.add(office.group);
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); scene.add(chars);
    return { L, chars, dyn: office.dyn,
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
  const l = W.L.blend("afternoon", "afternoon", 0);
  W.L.light.move(new THREE.Vector3(...SUN_DIR)); // sun through the back windows
  W.L.light.sun.color.set("#ffd9a3"); W.L.light.sun.intensity = 7.4;
  W.L.light.sun.shadow.radius = 1.15; // crisp silhouette edge, lightly softened
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.36; // low fill: shadowed floor stays dark, silhouette reads
  scene.environmentIntensity = 0.3;
  W.L.light.fit(cam, 11, 5.5); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  // dynamic props + living effects for this frame
  const d = W.dyn, fs = folderStack(F);
  d.folders.position.set(...fs.pos); d.folders.rotation.z = fs.tilt; d.folders.rotation.y = 0.15 * (1 - fs.landed);
  d.folderKids.forEach((k, i) => { k.visible = fs.landed > i / 7 || F < BEATS.dump[0]; });
  const bt = popScale(F, BEATS.boardTask), bh = popScale(F, BEATS.boardHome);
  d.boardTask.visible = bt > 0.01; d.boardTask.scale.setScalar(Math.max(0.01, bt));
  d.boardTask.position.y = 2.5 + 0.1 * bt; d.boardTask.rotation.z = -0.03 * bt;
  d.boardHome.visible = bh > 0.01; d.boardHome.scale.setScalar(Math.max(0.01, bh));
  d.boardHome.position.y = 2.5 + 0.1 * bh; d.boardHome.rotation.z = 0.03 * bh;
  const mins = clockMinutes(F);
  d.minHand.rotation.z = ((mins % 60) / 60) * Math.PI * 2; // viewed from -z: +z rotation reads clockwise
  d.hourHand.rotation.z = (((mins / 60) % 12) / 12) * Math.PI * 2;
  d.secHand.rotation.z = ((F % 30) / 30) * Math.PI * 2 * (F > 150 && F < 215 ? 6 : 1);
  d.bag.position.set(...sintaBag(F)); d.bag.rotation.z = 0.12 * Math.sin(F * 0.32) * (F > 212 ? 1 : 0.2);
  d.phone.position.set(...dimasPhone(F)); d.phone.rotation.x = -0.28; d.phone.rotation.z = 0.06 * Math.sin(F * 1.7);
  (d.gameGlow.material as THREE.MeshBasicMaterial).color.setScalar(0.92 + 0.16 * Math.sin(F * 0.9));
  d.dust.position.y = 0.05 * Math.sin(F * 0.021); d.dust.position.x = 0.06 * Math.sin(F * 0.013 + 2);
  d.shaftMat.opacity = 0.16 + 0.025 * Math.sin(F * 0.045);
  d.pendants.forEach((p, i) => { p.rotation.z = 0.012 * Math.sin(F * 0.05 + i * 2.1); p.rotation.x = 0.009 * Math.sin(F * 0.041 + i); });

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(-0.45, 0.55, -0.7).normalize(); // character key from camera side; world sun stays at back window
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#120d08", shadowStrength: 0.3, shadowLength: 1, ground: 0.034 }; // faint kit blob only; the readable shadow is the real shadow-map silhouette
  useLayoutEffect(() => {
    const gs = POSES.map((c) => {
      const g = buildCharacter(c.pose(F), c.style, env);
      // real cast shadows (torso/head/limbs) so nobody floats; skip the face
      // layer and the blob-shadow planes
      g.traverse((o) => {
        const mm = o as THREE.Mesh;
        if (!mm.isMesh) return;
        const mat = mm.material as THREE.Material;
        mm.castShadow = !(mat.transparent && mat instanceof THREE.MeshBasicMaterial);
        mat.shadowSide = THREE.DoubleSide; // thin strokes + back-side ink shells cast a solid silhouette
        mm.receiveShadow = false;
      });
      // SILHOUETTE SHADOW (Falken 17 Dec: "bayangan mengikuti model
      // karakter"): NO fake ellipse pool. The long shadow on the rug is
      // the character's own shadow-map projection from the back-window
      // sun — head, torso, arms and legs following the pose. Only a
      // tight dark contact pool stays under the feet so soles sit down.
      {
        const pose = c.pose(F);
        const fx = (pose.footR.p[0] + pose.footL.p[0]) / 2, fz = (pose.footR.p[2] + pose.footL.p[2]) / 2;
        const contact = contactShadow(g, fx, 0.04, fz - 0.04, 0.44, 0.34, 0.6);
        contact.renderOrder = 2;
      }
      // trousers + shoes + sleeves over the ink strokes: weight you can read
      const jt = g.userData.joints as import("../../kit/character/skeleton").Joints;
      const pants: Record<string, string> = { raka: "#2e3a46", bos: "#1d2740", dimas: "#3a4356", sinta: "#43304a" };
      const shoes: Record<string, string> = { raka: "#26221f", bos: "#3a2417", dimas: "#e8e4da", sinta: "#5d1636" };
      const pantMat = std(pants[c.id] ?? "#2e3a46", 0.88);
      const shoeMat = new THREE.MeshPhysicalMaterial({ color: shoes[c.id] ?? "#26221f", roughness: 0.38,
        clearcoat: 0.55, clearcoatRoughness: 0.3, envMapIntensity: 0.9 });
      // no shirt sleeves (Falken 17 Dec: "lengan baju dihilangkan saja"):
      // upper arms stay plain ink/skin, only trousers + shoes are added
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
        const heel = new THREE.Mesh(roundedBox(0.13, 0.07, 0.09, 0.025), shoeMat);
        heel.position.set(0, 0.045, -0.13); heel.castShadow = true; shoe.add(heel);
        g.add(shoe);
      }
      return g;
    });
    gs.forEach((g) => W.chars.add(g));
    applySiteLight(W.chars, { color: "#fff3e0", ambient: "#e2d4c2", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const KantorRealistis: React.FC = () => {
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
      <AbsoluteFill style={{ background: "#fff6e0", opacity: flashOpacity(F), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
