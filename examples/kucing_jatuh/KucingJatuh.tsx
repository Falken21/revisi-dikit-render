// Kucing Jatuh Berdiri · Bagian 1 contoh (frasa 1-5, 15.2 dtk) untuk vonis Falken.
// Card cat (new, active mimic, centred proportional face) in a Revisi-style
// realistic living room: CC0 photo PBR, warm window sun + cool fill, real
// shadow-map silhouette following the cat model, dense props (wardrobe, sofa,
// rug, window, plant, lamp). No subtitles; pop boards only when named.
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
/** card-character ink shell: slightly larger back-face clone = clean outline */
const inkShell = (m: THREE.Mesh, k = 1.05) => {
  const s = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, toneMapped: false }));
  s.position.copy(m.position); s.rotation.copy(m.rotation);
  s.scale.copy(m.scale).multiplyScalar(k); s.castShadow = true; s.receiveShadow = false;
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
const furTex = () => canvasTex(512, 512, (x) => {
  x.fillStyle = "#e8893a"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) { // fine fur streaks
    const px = (i * 173) % 512, py = (i * 269) % 512;
    x.strokeStyle = i % 3 ? "rgba(255,190,120,.35)" : "rgba(160,82,28,.32)"; x.lineWidth = 2;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3, py + 13); x.stroke();
  }
  x.fillStyle = "rgba(146,70,20,.55)"; // tabby bands
  for (let i = 0; i < 6; i++) { x.save(); x.translate(42 + i * 88, 256); x.rotate(0.1);
    x.beginPath(); x.ellipse(0, 0, 17, 300, 0, 0, 7); x.fill(); x.restore(); }
});
const windowViewTex = () => canvasTex(768, 960, (x) => {
  const sky = x.createLinearGradient(0, 0, 0, 960);
  sky.addColorStop(0, "#8fb8d8"); sky.addColorStop(0.55, "#dcebe8"); sky.addColorStop(1, "#f4e3ba");
  x.fillStyle = sky; x.fillRect(0, 0, 768, 960);
  const sun = x.createRadialGradient(560, 180, 10, 560, 180, 240);
  sun.addColorStop(0, "rgba(255,242,200,.98)"); sun.addColorStop(1, "rgba(255,242,200,0)");
  x.fillStyle = sun; x.fillRect(0, 0, 768, 960);
  x.fillStyle = "rgba(255,255,255,.92)";
  for (const [cx, cy, s] of [[170, 150, 1], [470, 105, 0.72], [630, 300, 0.85]] as const)
    for (const [dx, dy, r] of [[0, 0, 62], [58, 10, 44], [-60, 12, 42]] as const) {
      x.beginPath(); x.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.42 * s, 0, 0, 7); x.fill(); }
  x.fillStyle = "#7d9a72"; x.beginPath(); x.ellipse(120, 900, 430, 210, 0, Math.PI, 7); x.fill();
  x.fillStyle = "#5d7f56"; x.beginPath(); x.ellipse(660, 930, 420, 240, 0, Math.PI, 7); x.fill();
  for (let i = 0; i < 26; i++) { const tx = 30 + (i * 137) % 710, ty = 760 + (i * 89) % 150;
    x.fillStyle = "#4a6b42"; x.beginPath(); x.ellipse(tx, ty, 46, 62, 0, 0, 7); x.fill();
    x.fillStyle = "#6e5236"; x.fillRect(tx - 5, ty + 46, 10, 44); }
});
const rugTex = () => canvasTex(1024, 768, (x) => {
  x.fillStyle = "#8a4a3a"; x.fillRect(0, 0, 1024, 768);
  for (let i = 0; i < 4200; i++) { x.fillStyle = `rgba(${120 + (i * 37) % 70},${62 + (i * 53) % 44},${44 + (i * 29) % 34},.22)`;
    x.fillRect((i * 173) % 1024, (i * 269) % 768, 8, 3); }
  x.strokeStyle = "#e3c493"; x.lineWidth = 12; x.strokeRect(34, 34, 956, 700);
  x.strokeStyle = "rgba(227,196,147,.5)"; x.lineWidth = 5; x.strokeRect(76, 76, 872, 616);
  x.fillStyle = "rgba(255,240,210,.13)";
  for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++)
    if ((i + j) % 2 === 0) { x.save(); x.translate(150 + i * 92, 130 + j * 86); x.rotate(Math.PI / 4); x.fillRect(-22, -22, 44, 44); x.restore(); }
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
  const fur = new THREE.MeshStandardMaterial({ map: furTex(), roughness: 0.92, envMapIntensity: 0.35 });
  const furDark = std("#c46a28", 0.92), cream = std("#fff1dc", 0.9), pink = std("#e87a8a", 0.55);
  const group = new THREE.Group(), front = new THREE.Group(), rear = new THREE.Group();
  group.add(front, rear);
  // belly bridge (main group) + chest (front) + hips (rear): front/rear roll
  // at different phases = visible twist; overlaps hide the seam
  const bellyM = ball(group, 0.345, fur, 0, -0.01, 0.02, 0.94, 1.55, 0.9); bellyM.rotation.x = Math.PI / 2; inkShell(bellyM, 1.04);
  ball(group, 0.3, cream, 0, -0.16, -0.02, 0.82, 0.72, 1.35); // cream belly
  const chestM = ball(front, 0.365, fur, 0, 0.02, -0.24, 0.96, 1.12, 0.94); chestM.rotation.x = Math.PI / 2; inkShell(chestM, 1.04);
  const hipsM = ball(rear, 0.385, fur, 0, 0.03, 0.3, 1.0, 1.08, 0.96); hipsM.rotation.x = Math.PI / 2; inkShell(hipsM, 1.04);
  for (const [parent, z] of [[front, -0.34], [group, -0.02], [rear, 0.34]] as const) {
    const band = mesh(parent, new THREE.TorusGeometry(0.342, 0.022, 10, 36), furDark, 0, 0.01, z);
    band.scale.set(0.96, 0.92, 0.55); band.castShadow = false;
  }
  // legs: shoulder/hip pivot, upper + cream paw (sole at y=-0.59 standing)
  const leg = (parent: THREE.Group, x: number, z: number) => {
    const g = new THREE.Group(); g.position.set(x, -0.14, z); parent.add(g);
    const upper = cyl(g, 0.085, 0.07, 0.4, fur, 0, -0.19, 0); inkShell(upper, 1.14);
    inkShell(ball(g, 0.095, cream, 0, -0.4, -0.03, 1.05, 0.72, 1.45), 1.07);
    for (const dx of [-0.035, 0.035]) // toe grooves
      tube(g, new THREE.Vector3(dx, -0.425, -0.145), new THREE.Vector3(dx, -0.385, -0.16), 0.006, 0.006, std(INK, 0.8));
    return g;
  };
  const legFL = leg(front, -0.23, -0.36), legFR = leg(front, 0.23, -0.36);
  const legRL = leg(rear, -0.25, 0.4), legRR = leg(rear, 0.25, 0.4);
  for (const s of [-1, 1]) inkShell(ball(rear, 0.17, fur, s * 0.27, -0.08, 0.42, 0.75, 1.15, 1.25), 1.05); // thighs
  // tail: 3-segment chain curling up, striped rings, cream tip
  const tailSegs: THREE.Group[] = [];
  let tailParent: THREE.Group = rear, tailPos = new THREE.Vector3(0, 0.14, 0.66);
  for (let i = 0; i < 3; i++) {
    const segG = new THREE.Group(); segG.position.copy(tailPos); tailParent.add(segG); tailSegs.push(segG);
    const r = 0.085 - i * 0.016;
    inkShell(cyl(segG, r * 0.9, r, 0.34, i === 2 ? cream : fur, 0, 0, 0.16, 0, Math.PI / 2), 1.13);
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
  const headM = ball(head, FACE.headR, fur, 0, 0, 0, 1.06, 0.94, 0.96); headM.rotation.x = Math.PI / 2; inkShell(headM, 1.045);
  for (let i = -1; i <= 1; i++) { // forehead tabby stripes
    const st = box(head, 0.045, 0.11, 0.03, furDark, i * 0.11, 0.22, -0.27, 0, i * 0.22);
    st.rotation.x = -0.5; st.castShadow = false;
  }
  const ear = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * FACE.earX, FACE.earY - 0.04, 0.02); head.add(g);
    const outer = mesh(g, new THREE.ConeGeometry(0.165, 0.36, 22), fur, 0, 0.15, 0);
    outer.scale.set(1, 1, 0.48); inkShell(outer, 1.07);
    const inner = mesh(g, new THREE.ConeGeometry(0.105, 0.24, 18), pink, 0, 0.12, -0.055);
    inner.scale.set(1, 1, 0.32); inner.castShadow = false;
    g.rotation.z = side * -0.16;
    return g;
  };
  const earL = ear(-1), earR = ear(1);
  ball(head, 0.175, cream, 0, -0.14, -0.24, 1.28, 0.74, 0.66); // muzzle
  ball(head, 0.048, pink, 0, FACE.noseY, -0.385, 1.35, 0.78, 0.62); // nose
  tube(head, new THREE.Vector3(0, -0.105, -0.39), new THREE.Vector3(0, -0.145, -0.39), 0.007, 0.007, std(INK, 0.8));
  const smile = mesh(head, new THREE.TorusGeometry(0.078, 0.0135, 8, 28, Math.PI), std(INK, 0.8), 0, FACE.mouthY + 0.045, -0.378);
  smile.rotation.z = Math.PI; smile.castShadow = false;
  const mouthO = mesh(head, new THREE.TorusGeometry(0.047, 0.016, 8, 24), std("#7a2c3a", 0.7), 0, FACE.mouthY - 0.01, -0.382);
  mouthO.castShadow = false;
  const eye = (side: number) => {
    const g = new THREE.Group(); g.position.set(side * FACE.eyeX, FACE.eyeY, -0.295); head.add(g);
    ball(g, FACE.eyeR, std("#ffffff", 0.28), 0, 0, 0, 1, 1.16, 0.46).castShadow = false;
    const pupil = new THREE.Group(); pupil.position.z = -0.03; g.add(pupil);
    ball(pupil, 0.044, new THREE.MeshPhysicalMaterial({ color: "#2e9a5b", roughness: 0.2, clearcoat: 0.8 }), 0, 0, 0, 1, 1.12, 0.4).castShadow = false;
    ball(pupil, 0.021, std("#14100e", 0.25), 0, 0, -0.016, 0.55, 1.5, 0.4).castShadow = false; // cat slit pupil
    ball(pupil, 0.013, new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), -0.016, 0.02, -0.03).castShadow = false;
    return { g, pupil };
  };
  const eL = eye(-1), eR = eye(1);
  const brow = (side: number) => {
    const b = box(head, 0.12, 0.026, 0.025, std(INK, 0.8), side * FACE.eyeX, FACE.eyeY + 0.145, -0.3, 0, side * 0.14);
    b.castShadow = false; return b;
  };
  const browL = brow(-1), browR = brow(1);
  const whiskers: THREE.Group[] = [];
  for (const side of [-1, 1]) { // blush + whiskers (pivoted groups: they trail the motion)
    const blush = ball(head, 0.055, new THREE.MeshBasicMaterial({ color: "#f2a0a8", transparent: true, opacity: 0.55, toneMapped: false }),
      side * 0.24, -0.09, -0.27, 1.25, 0.72, 0.3); blush.castShadow = false;
    const wg = new THREE.Group(); wg.position.set(side * 0.13, -0.12, -0.35); head.add(wg); whiskers.push(wg);
    for (let i = 0; i < 3; i++)
      tube(wg, new THREE.Vector3(0, 0.02 - i * 0.035, 0),
        new THREE.Vector3(side * 0.34, 0.08 - i * 0.07, 0.05), 0.0055, 0.003, std("#ffffff", 0.6)).castShadow = false;
  }
  group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = true; } });
  return { group, front, rear, head, legFL, legFR, legRL, legRR, earL, earR,
    eyeL: eL.g, eyeR: eR.g, pupilL: eL.pupil, pupilR: eR.pupil, browL, browR, mouthO, smile, tailSegs, bell,
    whiskerL: whiskers[0], whiskerR: whiskers[1] };
};

// ---------- living room ----------
const plant = (g: THREE.Group, x: number, z: number, s = 1, y0 = 0) => {
  cyl(g, 0.3 * s, 0.34 * s, 0.045 * s, std("#8a7a68", 0.8), x, y0 + 0.023 * s, z);
  cyl(g, 0.21 * s, 0.27 * s, 0.44 * s, new THREE.MeshPhysicalMaterial({ color: "#9c5a44", roughness: 0.55, clearcoat: 0.35 }), x, y0 + 0.25 * s, z);
  cyl(g, 0.2 * s, 0.2 * s, 0.03 * s, std("#2e2118", 1), x, y0 + 0.5 * s, z);
  cyl(g, 0.03 * s, 0.045 * s, 0.8 * s, std("#5d4a33", 0.9), x, y0 + 0.85 * s, z);
  const leafMats = ["#2c5c38", "#386b42", "#244f30", "#42754a"].map((c) => std(c, 0.68));
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * Math.PI * 2 + (i % 5) * 0.3, r = (0.12 + (i % 5) * 0.075) * s;
    const leaf = mesh(g, new THREE.SphereGeometry(0.16 * s, 10, 8), leafMats[i % 4],
      x + Math.cos(a) * r, y0 + (1.22 + (i % 6) * 0.13) * s, z + Math.sin(a) * r);
    leaf.scale.set(0.34, 1.65, 0.11); leaf.rotation.set(Math.sin(a) * 0.7, a, Math.cos(a) * 0.7);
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
  const oak = pbr(oakSet, 1.4, 1.8, "#c49a6e", 0.66, 0.8, 0.3);
  const oakDark = pbr(oakSet, 1.2, 1.6, "#9a744c", 0.72, 0.65, 0.2);

  const floor = plane(g, 17, 15, pbr(floorSet, 3.1, 2.8, "#d9bfa0", 0.46, 1.05, 0.55), 0, 0, 1.2, 0, -Math.PI / 2);
  floor.receiveShadow = true;
  const carpetNor = carpetSet.nor.clone(); carpetNor.needsUpdate = true; carpetNor.repeat.set(6, 4.5);
  const rug = plane(g, 4.5, 3.3, new THREE.MeshPhysicalMaterial({ map: rugTex(), normalMap: carpetNor,
    normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.99, envMapIntensity: 0.22 }), 0, 0.014, 0.15, 0, -Math.PI / 2);
  rug.receiveShadow = true;
  for (let i = 0; i < 26; i++) { const fx = -2.1 + i * 0.168; // rug fringe
    tube(g, new THREE.Vector3(fx, 0.016, -1.52), new THREE.Vector3(fx + 0.02 * Math.sin(i * 2.7), 0.012, -1.66), 0.006, 0.004, std("#d9c9a3", 0.95)); }

  // back wall around ONE big window (x -0.55..1.35, y 1.35..3.85)
  const seg = (w: number, h: number, x: number, y: number) =>
    box(g, w, h, 0.18, pbr(wallSet, Math.max(0.7, w * 0.42), Math.max(0.7, h * 0.42), "#f6ecd9", 0.94, 0.4), x, y, 3.05);
  seg(11, 1.35, 0, 0.675); seg(11, 2.75, 0, 5.225);
  seg(4.95, 2.5, -3.02, 2.6); seg(4.15, 2.5, 3.42, 2.6);
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#f0e3cb", 0.94, 0.4), -3.75, 3.3, 0.3).castShadow = false;
  box(g, 0.18, 6.6, 9, pbr(wallSet, 3, 2, "#ecdec4", 0.94, 0.4), 3.9, 3.3, 0.3).castShadow = false;
  box(g, 11, 0.92, 0.06, pbr(oakSet, 6, 0.7, "#a37c50", 0.8, 0.5), 0, 0.46, 2.94); // wainscot
  box(g, 11, 0.09, 0.09, std("#c9a35c", 0.32, 0.85), 0, 0.95, 2.92);
  box(g, 11, 0.16, 0.07, std("#4c3a28", 0.8), 0, 0.08, 2.93);
  box(g, 11, 0.14, 9, std("#f6efdd", 0.95), 0, 4.82, 0.3).castShadow = false; // ceiling
  for (const bz of [-1.4, 0.7, 2.7]) box(g, 11, 0.2, 0.24, pbr(oakSet, 5, 0.4, "#b98d5c", 0.8, 0.5), 0, 4.66, bz).castShadow = false;

  // window: garden view, mullions, curtains, blinds, shaft, floor patch
  const shaftMat = new THREE.MeshBasicMaterial({ color: "#ffd98f", map: shaftTex(), transparent: true, opacity: 0.16,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  box(g, 2.06, 2.66, 0.1, std("#5d4630", 0.7), 0.4, 2.6, 2.95);
  plane(g, 1.9, 2.5, new THREE.MeshBasicMaterial({ map: windowViewTex(), color: "#efe8da" }), 0.4, 2.6, 2.89, Math.PI);
  for (const dx of [-0.32, 0.32]) box(g, 0.045, 2.5, 0.05, std("#3a332c", 0.42, 0.55), 0.4 + dx, 2.6, 2.86);
  box(g, 1.9, 0.045, 0.05, std("#3a332c", 0.42, 0.55), 0.4, 2.6, 2.86);
  box(g, 2.2, 0.07, 0.24, oakDark, 0.4, 1.3, 2.84);
  plant(g, -0.28, 2.78, 0.32, 1.34);
  for (let i = 0; i < 6; i++) { const slat = box(g, 1.84, 0.055, 0.012,
    new THREE.MeshStandardMaterial({ color: "#efe4cc", roughness: 0.8, emissive: "#ffdfae", emissiveIntensity: 0.16 }), 0.4, 3.74 - i * 0.115, 2.82);
    slat.rotation.x = 0.55; }
  for (const side of [-1, 1]) { // linen curtains with folds
    for (let i = 0; i < 5; i++)
      box(g, 0.11, 2.9, 0.07, pbr(linenSet, 1.4, 3.4, side < 0 ? "#c96f4a" : "#bf6544", 0.96, 0.3),
        0.4 + side * (1.08 + i * 0.055), 2.5, 2.8 - (i % 2) * 0.05);
    cyl(g, 0.02, 0.02, 0.16, std("#8a6a3a", 0.35, 0.8), 0.4 + side * 1.32, 4.02, 2.8, Math.PI / 2);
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
  box(ward, 0.78, 0.13, 0.6, pbr(linenSet, 2.6, 2.6, "#7a4a6e", 0.96, 0.3), 0.42, 2.66, 0.02, 0.12); // cat cushion on top
  box(ward, 0.68, 0.07, 0.5, pbr(linenSet, 2.4, 2.4, "#8f5a82", 0.96, 0.3), 0.42, 2.75, 0.02, 0.12);
  box(ward, 0.52, 0.36, 0.44, std("#b99a72", 0.92), -0.58, 2.77, 0.05, -0.14); // storage box
  box(ward, 0.54, 0.05, 0.46, std("#a98a64", 0.92), -0.58, 2.97, 0.05, -0.14);
  for (let i = 0; i < 4; i++) box(ward, 0.07, 0.34, 0.26, std(["#b03a2e", "#2f62c9", "#d9a441", "#0e7a6e"][i], 0.82), -0.05 + i * 0.085, 2.76, -0.18, 0, i === 3 ? -0.16 : 0);

  // sofa (right): linen teal, cushions, pillows, throw — replay launch pad
  const sofa = new THREE.Group(); sofa.position.set(1.95, 0, 1.5); sofa.rotation.y = -0.1; g.add(sofa);
  const sofaMat = pbr(linenSet, 3.2, 3.2, "#2c6e66", 0.96, 0.32);
  const sofaDark = pbr(linenSet, 3.2, 3.2, "#245a53", 0.96, 0.3);
  box(sofa, 2.15, 0.42, 0.95, sofaDark, 0, 0.36, 0);
  box(sofa, 2.15, 0.85, 0.26, sofaMat, 0, 0.88, 0.36);
  for (const side of [-1, 1]) {
    box(sofa, 0.3, 0.62, 0.98, sofaMat, side * 0.98, 0.68, 0);
    box(sofa, 0.92, 0.2, 0.78, pbr(linenSet, 2.8, 2.8, "#358076", 0.96, 0.35), side * 0.48, 0.65, -0.04);
    const back = box(sofa, 0.9, 0.62, 0.2, pbr(linenSet, 2.8, 2.8, "#2f766b", 0.96, 0.35), side * 0.48, 0.98, 0.24);
    back.rotation.x = -0.14;
    cyl(sofa, 0.035, 0.045, 0.16, oakDark, side * 0.95, 0.08, -0.38);
    cyl(sofa, 0.035, 0.045, 0.16, oakDark, side * 0.95, 0.08, 0.38);
  }
  const pillow1 = box(sofa, 0.44, 0.44, 0.15, pbr(linenSet, 2.2, 2.2, "#e8a13a", 0.96, 0.3), -0.68, 0.92, 0.14, 0.2, 0.24);
  pillow1.rotation.x = -0.2;
  const pillow2 = box(sofa, 0.44, 0.44, 0.15, pbr(linenSet, 2.2, 2.2, "#c2337b", 0.96, 0.3), 0.72, 0.92, 0.14, -0.15, -0.2);
  pillow2.rotation.x = -0.2;
  box(sofa, 0.7, 0.06, 0.9, pbr(linenSet, 2.6, 2.6, "#e3c493", 0.97, 0.28), -0.55, 0.78, -0.05, 0.08); // throw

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
      box(shelf, bw, bh, 0.26, std(cols[(i + sh * 2) % 8], 0.82), bx + bw / 2, 0.2 + sh * 0.53 + bh / 2, 0, 0, i === 8 ? -0.13 : 0);
      bx += bw + 0.012;
    }
  }
  const table = new THREE.Group(); table.position.set(-2.85, 0, 0.1); g.add(table);
  cyl(table, 0.42, 0.42, 0.045, oak, 0, 0.62, 0);
  cyl(table, 0.035, 0.05, 0.6, oakDark, 0, 0.3, 0);
  cyl(table, 0.26, 0.3, 0.04, oakDark, 0, 0.02, 0);
  cyl(table, 0.05, 0.042, 0.12, std("#c2333b", 0.42), 0.16, 0.7, 0.1);
  cyl(table, 0.042, 0.042, 0.012, std("#4a2c17", 0.25), 0.16, 0.755, 0.1);
  for (let i = 0; i < 3; i++) box(table, 0.26 - i * 0.02, 0.04, 0.34, std(cols[i * 2], 0.82), -0.14, 0.665 + i * 0.042, -0.05, 0.16 - i * 0.12);
  // floor lamp with warm glow (left foreground, never over the cat)
  cyl(g, 0.24, 0.28, 0.045, std("#2c3038", 0.45, 0.5), -3.05, 0.023, -1.15);
  cyl(g, 0.022, 0.022, 1.62, std("#454b58", 0.35, 0.7), -3.05, 0.85, -1.15);
  const shade = mesh(g, new THREE.ConeGeometry(0.34, 0.42, 26, 1, true),
    new THREE.MeshStandardMaterial({ color: "#f2dfba", roughness: 0.85, side: THREE.DoubleSide, emissive: "#ffca7a", emissiveIntensity: 0.55 }), -3.05, 1.82, -1.15);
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
  box(g, 0.56, 0.09, 0.56, pbr(linenSet, 2.6, 2.6, "#7a4a6e", 0.96, 0.3), 2.9, 1.05, -0.85);
  tube(g, new THREE.Vector3(2.9, 1.0, -0.85), new THREE.Vector3(2.72, 0.72, -0.7), 0.008, 0.008, std("#8a7a5f", 0.9));
  ball(g, 0.055, std("#c2337b", 0.85), 2.72, 0.68, -0.7);
  const yarn = new THREE.Group(); yarn.position.set(-1.55, 0.11, -1.05); g.add(yarn);
  ball(yarn, 0.11, std("#2f62c9", 0.92), 0, 0, 0);
  for (let i = 0; i < 5; i++) { const wrap = mesh(yarn, new THREE.TorusGeometry(0.108, 0.011, 8, 28), std("#24509e", 0.92), 0, 0, 0, i * 0.62, i * 0.4); wrap.castShadow = false; }
  tube(g, new THREE.Vector3(-1.46, 0.03, -0.98), new THREE.Vector3(-1.05, 0.025, -0.78), 0.011, 0.009, std("#2f62c9", 0.92));
  tube(g, new THREE.Vector3(-1.05, 0.025, -0.78), new THREE.Vector3(-0.82, 0.03, -0.95), 0.009, 0.007, std("#2f62c9", 0.92));
  ball(g, 0.1, std("#e8a13a", 0.92), 1.7, 0.1, -1.25);
  ball(g, 0.07, std("#9aa3b0", 0.9), 0.95, 0.06, -1.45, 1, 0.82, 1.5); // toy mouse
  tube(g, new THREE.Vector3(0.95, 0.05, -1.34), new THREE.Vector3(1.08, 0.03, -1.18), 0.008, 0.005, std("#e87a8a", 0.8));

  // wall dressing: Gen poster, photo frames, clock
  box(g, 0.74, 1.0, 0.05, std("#26355e", 0.6), 2.72, 2.85, 2.9);
  plane(g, 0.64, 0.9, new THREE.MeshStandardMaterial({ map: posterTex(), roughness: 0.58 }), 2.72, 2.85, 2.87, Math.PI);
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
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.3; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#e9dcc2");
    scene.fog = new THREE.Fog("#e9dcc2", 10.5, 22);
    const L = mountLights(scene, gl);
    const cool = new THREE.DirectionalLight("#bcd4f2", 0.22);
    cool.position.set(-4, 3.2, -6); scene.add(cool, cool.target);
    scene.add(new THREE.HemisphereLight("#fff1d8", "#6e5236", 0.16));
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
  W.L.light.sun.color.set("#ffd9a3"); W.L.light.sun.intensity = 7.4;
  W.L.light.sun.shadow.radius = 1.15;
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.36;
  scene.environmentIntensity = 0.3;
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
  d.shaftMat.opacity = 0.15 + 0.025 * Math.sin(F * 0.045);
  d.pendant.rotation.z = 0.012 * Math.sin(F * 0.05); d.pendant.rotation.x = 0.009 * Math.sin(F * 0.041);
  (d.lampGlow.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.5 + 0.18 * Math.sin(F * 0.6);
  const yarnK = F < 86 ? 0 : 1 - Math.exp(-(F - 86) / 26); // nudged at landing, rolls out decaying
  d.yarn.rotation.z = yarnK * 1.5;
  d.yarn.position.x = -1.55 - yarnK * 0.17;
  // cat contact pool follows paws, fades/shrinks with height (real silhouette does the rest)
  const heightK = THREE.MathUtils.clamp(1 - (p.pos[1] - 0.58) / 2.4, 0.25, 1);
  d.catPool.position.set(p.pos[0], 0.03, p.pos[2] + 0.05);
  d.catPool.scale.set(heightK, 1, heightK);
  (d.catPool.material as THREE.MeshBasicMaterial).opacity = 0.34 * heightK;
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
        "linear-gradient(180deg, rgba(255,186,102,0.11) 0%, rgba(0,0,0,0) 36%, rgba(24,58,84,0.15) 100%)",
        pointerEvents: "none" }} />
      <AbsoluteFill style={{ background:
        "radial-gradient(ellipse 86% 76% at 50% 46%, rgba(0,0,0,0) 60%, rgba(34,20,8,0.36) 100%)",
        pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "#fff6e0", opacity: flashOpacity(F), pointerEvents: "none" }} />
    </AbsoluteFill>
  );
};
