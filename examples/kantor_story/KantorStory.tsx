// Kantor story · card characters in a painted 3D office (same kit as pirate_ship/kampung_street).
//   npx remotion still examples/kantor_story/index.ts KantorStory out/kantor-90.png --frame=90 --scale=0.5 --gl=swangle
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildCharacter, disposeCharacter, type Env } from "../../kit/character/build";
import { applySiteLight } from "../../kit/character/paint";
import { inkOutline } from "../../kit/ink";
import { flatPaint } from "../../kit/painted_wood";
import { roundedBox, texBase, texturesReady } from "../../kit/materials";
import { POSES, folderStack, sintaBag, dimasPhone } from "./acting";
import { mountLights, skyUrls } from "../pirate_ship/lights";
import { BEATS, D_SCALE, WIDTH, HEIGHT, officeCam, popScale, clockMinutes } from "./layout";

// ---------- painted set helpers (metres, y=0 floor, camera at -z) ----------
const box = (g: THREE.Group, w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(roundedBox(w, h, d, 0.03), flatPaint(color));
  m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const cyl = (g: THREE.Group, r0: number, r1: number, h: number, color: string, x: number, y: number, z: number, rz = 0) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 16), flatPaint(color));
  m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const ball = (g: THREE.Group, r: number, color: string, x: number, y: number, z: number, sy = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), flatPaint(color));
  m.position.set(x, y, z); m.scale.y = sy; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const plane = (g: THREE.Group, w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; g.add(m); return m;
};

const canvasTex = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const boardTex = (line1: string, line2: string, bg: string) => canvasTex(1024, 340, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(14, 14, 996, 312, 46); x.fill();
  x.lineWidth = 16; x.strokeStyle = "#241a16"; x.stroke();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 118px Arial, sans-serif"; x.fillText(line1, 512, 118);
  x.font = "900 92px Arial, sans-serif"; x.fillText(line2, 512, 244);
});
const screenTex = (title: string, accent: string) => canvasTex(512, 320, (x) => {
  x.fillStyle = "#eef4fb"; x.fillRect(0, 0, 512, 320);
  x.fillStyle = accent; x.fillRect(0, 0, 512, 54);
  x.fillStyle = "#ffffff"; x.font = "bold 30px Arial"; x.fillText(title, 24, 38);
  for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? "#c9d8ea" : "#a9c2de"; x.beginPath(); x.roundRect(28, 82 + i * 38, 300 + ((i * 67) % 130), 20, 9); x.fill(); }
});
const clockTex = () => canvasTex(512, 512, (x) => {
  x.fillStyle = "#fffaf0"; x.beginPath(); x.arc(256, 256, 246, 0, Math.PI * 2); x.fill();
  x.lineWidth = 20; x.strokeStyle = "#26355e"; x.stroke();
  x.fillStyle = "#26355e"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 62px Arial";
  for (let n = 1; n <= 12; n++) { const a = (n / 12) * Math.PI * 2;
    x.fillText(String(n), 256 + Math.sin(a) * 182, 256 - Math.cos(a) * 182); }
});

/** Desk with optional monitor (monDx null = no monitor, so nothing occludes the
 *  seated character's face/phone). w = top width, monScale shrinks the monitor. */
const desk = (g: THREE.Group, x: number, z: number, screenTitle: string, accent: string,
  monDx: number | null, screenToCam: boolean, w = 1.28, monScale = 1) => {
  box(g, w, 0.07, 0.72, "#b07a45", x, 0.76, z);                       // top
  box(g, w - 0.16, 0.06, 0.58, "#8a5a34", x, 0.7, z);
  for (const [dx, dz] of [[-(w / 2 - 0.09), -0.28], [w / 2 - 0.09, -0.28], [-(w / 2 - 0.09), 0.28], [w / 2 - 0.09, 0.28]] as const)
    box(g, 0.07, 0.72, 0.07, "#5d4630", x + dx, 0.36, z + dz);
  // monitor on a stand, keyboard, mug, papers
  if (monDx !== null) {
    const mx = x + monDx, s = monScale;
    box(g, 0.34 * s, 0.04, 0.24, "#2c2f38", mx, 0.82, z + 0.08);
    box(g, 0.07, 0.3 * s, 0.05, "#2c2f38", mx, 0.82 + 0.16 * s, z + 0.12);
    box(g, 0.72 * s, 0.46 * s, 0.045, "#22252e", mx, 0.82 + 0.42 * s, z + 0.1);
    const scr = plane(g, 0.64 * s, 0.38 * s, new THREE.MeshBasicMaterial({ map: screenTex(screenTitle, accent), toneMapped: false }),
      mx, 0.82 + 0.42 * s, z + (screenToCam ? 0.074 : 0.126), screenToCam ? Math.PI : 0);
    scr.rotation.y = screenToCam ? Math.PI : 0;
  }
  box(g, 0.52, 0.025, 0.18, "#e8e2d4", x - (monDx ?? 0) * 0.25, 0.81, z - 0.18);
  cyl(g, 0.045, 0.04, 0.1, accent, x + w / 2 - 0.17, 0.85, z - 0.16);
  box(g, 0.3, 0.015, 0.42, "#ffffff", x - (w / 2 - 0.23), 0.805, z - 0.05, 0.24);
};
const chair = (g: THREE.Group, x: number, z: number, color: string, ry = 0) => {
  const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c);
  box(c, 0.52, 0.07, 0.5, color, 0, 0.47, 0);
  box(c, 0.5, 0.62, 0.07, color, 0, 0.86, 0.27);
  box(c, 0.34, 0.16, 0.06, color, 0, 1.24, 0.28);
  cyl(c, 0.035, 0.035, 0.44, "#3a3f4a", 0, 0.23, 0);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2;
    box(c, 0.34, 0.04, 0.06, "#3a3f4a", Math.sin(a) * 0.17, 0.05, Math.cos(a) * 0.17, -a);
    ball(c, 0.045, "#22252e", Math.sin(a) * 0.33, 0.045, Math.cos(a) * 0.33); }
};

type Dyn = { folders: THREE.Group; folderKids: THREE.Object3D[]; boardTask: THREE.Group; boardHome: THREE.Group;
  hourHand: THREE.Group; minHand: THREE.Group; bag: THREE.Group; phone: THREE.Group; gameGlow: THREE.Mesh };

const buildOffice = (): { group: THREE.Group; dyn: Dyn } => {
  const g = new THREE.Group();
  // floor: warm wood planks + rug
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 14), flatPaint("#c98d55", 0.96));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.02, 1.2); floor.receiveShadow = true; g.add(floor);
  for (let i = -7; i <= 7; i++) box(g, 0.035, 0.012, 9, "#a96f3e", i * 0.62, 0.002, 0.9);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.1), flatPaint("#2f7f8f", 0.98));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, 0.45); rug.receiveShadow = true; g.add(rug);
  const rugIn = new THREE.Mesh(new THREE.PlaneGeometry(4.25, 2.78), flatPaint("#3d9db0", 0.98));
  rugIn.rotation.x = -Math.PI / 2; rugIn.position.set(0, 0.02, 0.45); rugIn.receiveShadow = true; g.add(rugIn);

  // back + side walls, wainscot stripe
  box(g, 10, 6.4, 0.18, "#f2e3c8", 0, 3.2, 2.75);
  box(g, 10, 0.85, 0.2, "#2f7f8f", 0, 0.42, 2.74);
  box(g, 0.18, 6.4, 8, "#ecd9ba", -3.35, 3.2, 0.4);
  box(g, 0.18, 6.4, 8, "#e6d2ae", 3.5, 3.2, 0.4);
  // windows with blinds on the back wall
  for (const wx of [-2.15, 2.2]) {
    box(g, 1.55, 1.85, 0.08, "#7a5230", wx, 2.55, 2.64);
    plane(g, 1.38, 1.68, new THREE.MeshBasicMaterial({ color: "#bfe2f2", toneMapped: false }), wx, 2.55, 2.59, Math.PI);
    ball(g, 0.3, "#ffffff", wx - 0.3, 2.95, 2.57, 0.45); ball(g, 0.24, "#ffffff", wx + 0.32, 2.72, 2.57, 0.45);
    for (let i = 0; i < 6; i++) box(g, 1.38, 0.07, 0.03, "#f7efdc", wx, 3.32 - i * 0.17, 2.56);
    box(g, 0.05, 1.68, 0.04, "#7a5230", wx, 2.55, 2.57);
  }
  // whiteboard with a chart (left), shelf with binders (right)
  box(g, 1.35, 0.95, 0.06, "#ffffff", 2.2, 1.55, 2.63);
  plane(g, 1.22, 0.82, new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(512, 344, (x) => {
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, 512, 344);
    x.strokeStyle = "#c9d4e2"; x.lineWidth = 4;
    for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(50, i * 68); x.lineTo(480, i * 68); x.stroke(); }
    x.strokeStyle = "#d63a2e"; x.lineWidth = 11; x.beginPath(); x.moveTo(55, 285);
    x.lineTo(160, 215); x.lineTo(255, 245); x.lineTo(360, 130); x.lineTo(462, 62); x.stroke();
    x.fillStyle = "#26355e"; x.font = "900 42px Arial"; x.fillText("TARGET", 52, 56);
  }) }), 2.2, 1.55, 2.595, Math.PI);
  for (let s = 0; s < 3; s++) { box(g, 1.15, 0.05, 0.3, "#8a5a34", -2.25, 1.18 + s * 0.42, 2.52);
    for (let i = 0; i < 7; i++) box(g, 0.11, 0.34, 0.22, ["#d63a2e", "#2f62c9", "#f2b92e", "#0e9a8b", "#c2337b", "#f07d1e", "#26355e"][(i + s) % 7],
      -2.72 + i * 0.155, 1.38 + s * 0.42, 2.52, 0, (i === 6 ? -0.16 : 0)); }
  // door (right) with KELUAR sign
  box(g, 0.95, 2.25, 0.1, "#7a5230", -3.02, 1.12, 1.55, 0.5);
  box(g, 0.8, 2.08, 0.08, "#a8703c", -3.0, 1.04, 1.53, 0.5);
  plane(g, 0.62, 0.2, new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(512, 160, (x) => {
    x.fillStyle = "#0e9a8b"; x.beginPath(); x.roundRect(6, 6, 500, 148, 30); x.fill();
    x.fillStyle = "#fff"; x.font = "900 86px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("KELUAR →", 256, 84); }) }), -2.97, 2.02, 1.47, Math.PI + 0.5);
  ball(g, 0.045, "#f2b92e", -2.72, 1.02, 1.38);

  // desks + chairs: Dimas & Sinta behind theirs, Raka's behind him.
  // No monitor on Dimas's desk (he games on his phone — nothing may cover face/phone);
  // Raka's monitor shrunk and offset to the Bos side so it no longer covers Dimas.
  desk(g, 1.42, 0.84, "LAPORAN", "#f07d1e", null, false);
  desk(g, -1.3, 0.86, "JADWAL", "#c2337b", -0.6, false, 1.28, 0.8);
  desk(g, 0.48, 0.58, "TUGAS RAKA", "#0e9a8b", -0.42, true, 1.28, 0.82);
  chair(g, 1.42, 1.48, "#37415c"); chair(g, -1.3, 1.5, "#7a2c52"); chair(g, 0.05, 1.05, "#2c5f57", -0.7);
  // plant + floor lamp-ish pendants
  cyl(g, 0.2, 0.26, 0.42, "#c94f38", 2.65, 0.21, 0.7);
  cyl(g, 0.035, 0.05, 0.8, "#5d7a3a", 2.65, 0.75, 0.7);
  ball(g, 0.42, "#2f9e4f", 2.65, 1.42, 0.7, 0.92); ball(g, 0.3, "#3cb85e", 2.38, 1.18, 0.78, 0.9); ball(g, 0.28, "#278a43", 2.92, 1.22, 0.62, 0.9);
  for (const lx of [-1.5, 0.1, 1.7]) {
    cyl(g, 0.016, 0.016, 0.85, "#3a3f4a", lx, 3.85, 0.7);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 24, 1, true), flatPaint("#2f7f8f"));
    shade.position.set(lx, 3.32, 0.7); shade.castShadow = true; g.add(shade);
    const bulb = ball(g, 0.09, "#ffe9b0", lx, 3.2, 0.7);
    (bulb.material as THREE.MeshStandardMaterial).emissive = new THREE.Color("#ffca66");
    (bulb.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.9;
  }
  // wall clock (hands are dynamic)
  const clock = new THREE.Group(); clock.position.set(0.12, 2.78, 2.62); g.add(clock);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40),
    new THREE.MeshBasicMaterial({ map: clockTex(), toneMapped: false }));
  face.rotation.y = Math.PI; clock.add(face);
  const hand = (len: number, w: number, color: string) => {
    const pivot = new THREE.Group(); pivot.position.z = -0.03; clock.add(pivot);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.015), flatPaint(color));
    m.position.y = len / 2 - 0.05; pivot.add(m); return pivot;
  };
  const hourHand = hand(0.26, 0.045, "#26355e"), minHand = hand(0.38, 0.032, "#d63a2e");
  ball(clock, 0.04, "#26355e", 0, 0, -0.045);

  // ---- dynamic props ----
  const folders = new THREE.Group(); g.add(folders);
  const folderKids: THREE.Object3D[] = [];
  ["#f2b92e", "#d63a2e", "#2f62c9", "#0e9a8b", "#c2337b", "#f07d1e"].forEach((c, i) => {
    const f = box(folders, 0.46, 0.035, 0.34, c, (i % 3 - 1) * 0.02, i * 0.042, (i % 2) * 0.02, (i - 2.5) * 0.09);
    box(folders, 0.16, 0.02, 0.09, "#ffffff", -0.12, i * 0.042 + 0.026, -0.08, (i - 2.5) * 0.09);
    folderKids.push(f);
  });
  const mkBoard = (l1: string, l2: string, bg: string, y: number) => {
    const b = new THREE.Group(); b.position.set(0, y, 0.55); b.visible = false; g.add(b);
    plane(b, 2.05, 0.68, new THREE.MeshBasicMaterial({ map: boardTex(l1, l2, bg), transparent: true, toneMapped: false }), 0, 0, 0, Math.PI);
    return b;
  };
  const boardTask = mkBoard("TUGAS", "TAMBAHAN!", "#d63a2e", 2.42);
  const boardHome = mkBoard("17.00", "PULANG!", "#0e9a8b", 2.42);
  const bag = new THREE.Group(); g.add(bag);
  box(bag, 0.34, 0.4, 0.13, "#8f1f57", 0, 0, 0);
  box(bag, 0.36, 0.09, 0.14, "#f2b92e", 0, 0.17, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 24, Math.PI), flatPaint("#5d4630"));
  handle.position.y = 0.2; handle.castShadow = true; bag.add(handle);
  const phone = new THREE.Group(); g.add(phone);
  box(phone, 0.44, 0.25, 0.025, "#22252e", 0, 0, 0);
  const gameGlow = plane(phone, 0.405, 0.215, new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 128, (x) => {
    x.fillStyle = "#173a6e"; x.fillRect(0, 0, 256, 128);
    x.fillStyle = "#5fe6e0"; x.beginPath(); x.arc(70, 64, 26, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#ffd23a"; x.fillRect(150, 30, 70, 16); x.fillRect(150, 58, 48, 16); x.fillRect(150, 86, 60, 16);
    x.fillStyle = "#ff5c7a"; x.beginPath(); x.arc(215, 95, 13, 0, Math.PI * 2); x.fill();
  }) }), 0, 0, -0.016, Math.PI);

  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
  inkOutline(g, { width: 0.016, min: 3.0, max: 6.5 });
  return { group: g, dyn: { folders, folderKids, boardTask, boardHome, hourHand, minHand, bag, phone, gameGlow } };
};

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#f2e3c8");
    const L = mountLights(scene, gl);
    const office = buildOffice(); scene.add(office.group);
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE); scene.add(chars);
    return { L, chars, dyn: office.dyn, load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = officeCam(F);
  cam.position.set(...s.pos); cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  const l = W.L.blend("afternoon", "afternoon", 0);
  W.L.light.fit(cam, 16, 10); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  // dynamic props for this frame
  const d = W.dyn, fs = folderStack(F);
  d.folders.position.set(...fs.pos); d.folders.rotation.z = fs.tilt; d.folders.rotation.y = 0.15 * (1 - fs.landed);
  d.folderKids.forEach((k, i) => { const on = fs.landed > i / 7 || F < BEATS.dump[0]; k.visible = on; });
  const bt = popScale(F, BEATS.boardTask), bh = popScale(F, BEATS.boardHome);
  d.boardTask.visible = bt > 0.01; d.boardTask.scale.setScalar(Math.max(0.01, bt));
  d.boardTask.position.y = 2.42 + 0.1 * bt; d.boardTask.rotation.z = -0.03 * bt;
  d.boardHome.visible = bh > 0.01; d.boardHome.scale.setScalar(Math.max(0.01, bh));
  d.boardHome.position.y = 2.42 + 0.1 * bh; d.boardHome.rotation.z = 0.03 * bh;
  const mins = clockMinutes(F);
  d.minHand.rotation.z = -((mins % 60) / 60) * Math.PI * 2;
  d.hourHand.rotation.z = -(((mins / 60) % 12) / 12) * Math.PI * 2;
  d.bag.position.set(...sintaBag(F)); d.bag.rotation.z = 0.12 * Math.sin(F * 0.32) * (F > 212 ? 1 : 0.2);
  d.phone.position.set(...dimasPhone(F)); d.phone.rotation.x = -0.28; d.phone.rotation.z = 0.06 * Math.sin(F * 1.7);
  (d.gameGlow.material as THREE.MeshBasicMaterial).color.setScalar(0.9 + 0.18 * Math.sin(F * 0.9));

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(...l.character.key.dir);
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: l.character.shadow, shadowStrength: l.character.shadowStrength, shadowLength: l.character.shadowLength };
  useLayoutEffect(() => {
    const gs = POSES.map((c) => buildCharacter(c.pose(F), c.style, env));
    gs.forEach((g) => W.chars.add(g));
    applySiteLight(W.chars, { color: l.character.color, ambient: l.character.ambient, lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const KantorStory: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#f2e3c8" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 52, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 82% 72% at 50% 48%, rgba(0,0,0,0) 64%, rgba(50,28,12,0.24) 100%)", pointerEvents: "none" }} />
  </AbsoluteFill>
);
