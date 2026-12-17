// Kampung street variant · THE SAME character kit and poses as the pirate-ship example,
// restaged on land: a village street with houses, a market stall, palms and mountains.
// Proves the kit is not tied to the ship deck — only the set, the staging transform and the camera change.
//   npx remotion still examples/kampung_street/index.ts KampungStreet out/kampung.png --frame=150 --scale=0.5 --gl=swangle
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
import { POSES } from "../pirate_ship/acting";
import { mountLights, skyUrls } from "../pirate_ship/lights";
import { deckBarrel } from "../pirate_ship/props";
import { D_SCALE, WIDTH, HEIGHT } from "../pirate_ship/layout";

// ---------- the village set (metres, y = 0 is the street) ----------
const box = (g: THREE.Group, w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0, rz = 0) => {
  const m = new THREE.Mesh(roundedBox(w, h, d, 0.04), flatPaint(color));
  m.position.set(x, y, z); m.rotation.set(0, ry, rz); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const cyl = (g: THREE.Group, r0: number, r1: number, h: number, color: string, x: number, y: number, z: number, rz = 0) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14), flatPaint(color));
  m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const ball = (g: THREE.Group, r: number, color: string, x: number, y: number, z: number, sy = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), flatPaint(color));
  m.position.set(x, y, z); m.scale.y = sy; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};
const cone = (g: THREE.Group, r: number, h: number, seg: number, color: string, x: number, y: number, z: number, ry = 0) => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), flatPaint(color));
  m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
};

const house = (g: THREE.Group, x: number, z: number, ry: number, wall: string, roof: string, s = 1) => {
  const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = ry; h.scale.setScalar(s); g.add(h);
  box(h, 2.6, 1.7, 2.2, wall, 0, 0.85, 0);
  const r = cone(h, 2.15, 1.15, 4, roof, 0, 2.28, 0, Math.PI / 4); r.scale.set(1, 1, 0.82);
  box(h, 0.62, 1.15, 0.08, "#6b4226", -0.55, 0.58, -1.12);              // door (faces the street/camera side)
  box(h, 0.72, 0.72, 0.08, "#bfe6f2", 0.62, 1.05, -1.12);              // window
  box(h, 0.8, 0.09, 0.12, "#5a3a20", 0.62, 1.45, -1.14);
  box(h, 2.9, 0.14, 0.7, "#8a5a34", 0, 0.07, -1.35);                   // porch step
};
const palm = (g: THREE.Group, x: number, z: number, s = 1, lean = 0.14) => {
  const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s); g.add(p);
  cyl(p, 0.09, 0.14, 3.4, "#8a6a44", 0, 1.7, 0, lean);
  const top: [number, number] = [-Math.sin(lean) * 3.4, Math.cos(lean) * 3.4];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const f = cone(p, 0.16, 1.9, 6, i % 2 ? "#2e9e4f" : "#37b45c", top[0] + Math.cos(a) * 0.75, top[1] + 0.18, Math.sin(a) * 0.75);
    f.rotation.set(Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15); f.scale.y = 1;
  }
  ball(p, 0.17, "#7a5a30", top[0] + 0.12, top[1] - 0.12, 0.1);
  ball(p, 0.15, "#8a6a3a", top[0] - 0.14, top[1] - 0.16, -0.06);
};
const tree = (g: THREE.Group, x: number, z: number, s = 1) => {
  cyl(g, 0.11 * s, 0.17 * s, 1.7 * s, "#7a5230", x, 0.85 * s, z);
  ball(g, 0.95 * s, "#2f9e4f", x, 2.25 * s, z, 0.9);
  ball(g, 0.68 * s, "#3cb85e", x + 0.62 * s, 1.85 * s, z + 0.18 * s, 0.9);
  ball(g, 0.6 * s, "#278a43", x - 0.6 * s, 1.95 * s, z - 0.12 * s, 0.9);
};

const buildVillage = () => {
  const g = new THREE.Group();
  // grass + dirt street the characters stand on
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), flatPaint("#58b368", 0.95));
  grass.rotation.x = -Math.PI / 2; grass.position.y = -0.02; grass.receiveShadow = true; g.add(grass);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(34, 3.6), flatPaint("#d8b57e", 0.98));
  road.rotation.set(-Math.PI / 2, 0, 0.16); road.position.set(0.4, 0.001, 0.35); road.receiveShadow = true; g.add(road);
  for (const [px, pz, pr] of [[-2.6, -0.7, 0.85], [0.9, 1.15, 1.05], [3.1, -0.5, 0.8], [-0.6, -1.25, 0.7], [2.0, 0.15, 0.6]] as const) { const patch = new THREE.Mesh(new THREE.CircleGeometry(pr, 22), flatPaint("#c39e63", 0.98)); patch.rotation.x = -Math.PI / 2; patch.position.set(px, 0.012, pz); patch.scale.y = 0.55; patch.receiveShadow = true; g.add(patch); }
  for (let i = -6; i <= 6; i++) box(g, 0.55, 0.03, 0.16, "#f4ead2", 0.4 + i * 1.55, 0.02, 0.35 - i * 0.25, 0.16); // road dashes
  // houses along the street (background side) + one nearer left
  house(g, 4.2, 5.2, 0.35, "#f6d8a8", "#c94f38", 1.05);
  house(g, 0.6, 6.2, 0.12, "#f9ecd2", "#2f7f8f", 1.2);
  house(g, -3.6, 5.6, -0.18, "#f3c6a5", "#8f4a2f", 1.0);
  house(g, 7.4, 2.6, 0.85, "#eef0d8", "#b03a30", 1.1);
  house(g, -6.4, 3.0, -0.7, "#f6d8a8", "#3a7a4a", 0.95);
  // market stall behind the captain: posts, counter, striped awning, crates of fruit
  const stall = new THREE.Group(); stall.position.set(-2.9, 0, 2.9); stall.rotation.y = 0.5; g.add(stall);
  for (const [px, pz] of [[-1.05, -0.55], [1.05, -0.55], [-1.05, 0.55], [1.05, 0.55]] as const)
    cyl(stall, 0.045, 0.045, 2.05, "#7a5230", px, 1.02, pz);
  box(stall, 2.3, 0.72, 1.15, "#a8703c", 0, 0.42, 0);
  for (let i = 0; i < 6; i++) box(stall, 0.42, 0.05, 1.55, i % 2 ? "#f7f0e0" : "#d64533", -1.05 + i * 0.42, 2.14, 0, 0, 0).rotation.x = 0.22;
  for (let i = 0; i < 5; i++) ball(stall, 0.13, i % 2 ? "#f59b23" : "#e54826", -0.8 + i * 0.34, 0.9, -0.28);
  for (let i = 0; i < 4; i++) ball(stall, 0.12, "#7ac74f", -0.62 + i * 0.34, 0.9, 0.24);
  box(g, 0.62, 0.62, 0.62, "#b97a38", 2.6, 0.31, 2.3, 0.4);           // crate
  box(g, 0.5, 0.5, 0.5, "#a8703c", 2.55, 0.87, 2.35, -0.2);
  // the barrel the captain leans on, restaged beside the stall (same relative spot as on deck)
  const barrel = deckBarrel(); barrel.position.set(-0.95, 0, 0.85); barrel.rotation.y = 2.2; g.add(barrel);
  // palms, trees, fence, mountains, clouds
  palm(g, 4.6, 3.2, 1.05, 0.16); palm(g, -5.2, 3.6, 1.2, -0.12); palm(g, 6.4, 4.6, 0.9, 0.1);
  tree(g, -1.9, 4.6, 1.1); tree(g, 5.8, 0.6, 0.95); tree(g, -6.8, 0.2, 1.15);
  for (let i = 0; i < 7; i++) box(g, 0.09, 0.72, 0.09, "#8a5a34", -3.9 + i * 0.62, 0.36, -1.85 + i * 0.1, 0.16);
  box(g, 4.0, 0.09, 0.07, "#a06a3c", -2.05, 0.58, -1.55, 0.16);
  cone(g, 9, 6.5, 5, "#5b8a72", 13, 3.2, 17); cone(g, 12, 8.5, 5, "#4a7a68", -6, 4.2, 24); cone(g, 7, 5, 5, "#6b9a7e", 4, 2.5, 20);
  for (const [cx, cy, cz, cs] of [[-7, 8.5, 16, 1.5], [5, 10, 19, 2.0], [11, 7.5, 13, 1.2]] as const) {
    ball(g, cs, "#ffffff", cx, cy, cz, 0.42); ball(g, cs * 0.7, "#ffffff", cx + cs * 0.9, cy - 0.15, cz, 0.42); ball(g, cs * 0.62, "#ffffff", cx - cs * 0.85, cy - 0.1, cz, 0.42);
  }
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
  inkOutline(g, { width: 0.02, min: 3.2, max: 7 });
  return g;
};

const Inner: React.FC = () => {
  const F = useCurrentFrame();
  const { camera, scene, gl, advance, invalidate } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => {
    texBase(staticFile("tex/"));
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.0; gl.localClippingEnabled = true;
    const L = mountLights(scene, gl);
    const village = buildVillage(); scene.add(village);
    // restage the cast: turned around and shifted, so captain/deckhand swap sides vs the deck shot
    const chars = new THREE.Group(); chars.scale.setScalar(D_SCALE);
    chars.position.set(1.4, 0, -0.4); chars.rotation.y = Math.PI; scene.add(chars);
    return { L, chars, load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  // camera on the opposite quarter from the deck shot, slow push-in across the street
  const k = Math.min(1, Math.max(0, F / 299)), e = k * (1.2 - 0.2 * k);
  cam.position.set(-5.35 + 0.8 * e, 2.35 - 0.25 * e, -3.55 + 0.5 * e);
  cam.up.set(0, 1, 0); cam.lookAt(0.15, 0.8, 0.55);
  cam.fov = 50 - 5 * e; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  const l = W.L.blend("afternoon", "afternoon", 0);
  W.L.light.fit(cam, 26, 14); scene.userData.camera = cam;

  const camD = W.chars.worldToLocal(cam.position.clone()), qInv = W.chars.getWorldQuaternion(new THREE.Quaternion()).invert();
  const keyD = new THREE.Vector3(...l.character.key.dir).applyQuaternion(qInv);
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z], shadow: l.character.shadow, shadowStrength: l.character.shadowStrength, shadowLength: l.character.shadowLength };
  useLayoutEffect(() => {
    const gs = POSES.map((c) => buildCharacter(c.pose(F), c.style, env));
    gs.forEach((g) => W.chars.add(g));
    applySiteLight(W.chars, { color: l.character.color, ambient: l.character.ambient, lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const KampungStreet: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#cfe3f2" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 50, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(40,20,10,0.28) 100%)", pointerEvents: "none" }} />
  </AbsoluteFill>
);
