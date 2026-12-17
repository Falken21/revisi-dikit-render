// Jangan Main Air di Trotoar Saat Banjir · Ep.1 Bagian 1 shot 1-5 (Gen3D)
// Kit kartu/telur three.js/Remotion keluarga Stok Terbatas/Yang Paling Lucu.
// Bukan B-series, bukan parallax datar, tanpa subtitle.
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
import { BUS_Z, FRAMES, HEIGHT, SHOT_BOUNDS, SUN_DIR, WIDTH, busX, cinemaCam, clampRange, seg, shotAt } from "./layout";
import { genPlaque, loadGenLogo } from "../gen_logo";
import { BANG_OJOL, OJOL_BENCH, OJOL_MOTOR, PAK_KOPI, PAK_POS, SOPIR, cupPos,
  ojolPose, ojolSquash, pakKopiPose, pakSquash, sopirPose, sopirSquash, type CastMember } from "./acting";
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
const signTex = (l1: string, l2: string, bg: string, fg: string, sub = "#ffffff") => canvasTex(1024, 300, (x) => {
  x.fillStyle = bg; x.beginPath(); x.roundRect(10, 10, 1004, 280, 36); x.fill();
  x.lineWidth = 13; x.strokeStyle = "#fff3d0"; x.stroke();
  x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = fg;
  let size = 132; x.font = `900 ${size}px Arial, sans-serif`;
  while (x.measureText(l1).width > 930 && size > 50) { size -= 6; x.font = `900 ${size}px Arial, sans-serif`; }
  x.fillText(l1, 512, l2 ? 112 : 152);
  if (l2) { x.fillStyle = sub; x.font = "900 58px Arial, sans-serif"; x.fillText(l2, 512, 228); }
});
const bannerTex = () => canvasTex(1600, 260, (x) => {
  x.fillStyle = "#f7c948"; x.fillRect(0, 0, 1600, 260);
  x.strokeStyle = "#b91c1c"; x.lineWidth = 18; x.strokeRect(14, 14, 1572, 232);
  x.fillStyle = "#b91c1c"; x.textAlign = "center"; x.textBaseline = "middle";
  x.font = "900 118px Arial, sans-serif";
  x.fillText("HATI-HATI MUSIM HUJAN", 800, 134);
  x.fillStyle = "#7c2d12";
  for (const px of [60, 1540]) { x.beginPath(); x.arc(px, 52, 17, 0, 7); x.fill(); }
});
const awningTex = (a: string, b: string) => canvasTex(512, 256, (x) => {
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 64, 0, 64, 256); }
  x.fillStyle = "rgba(40,50,60,.16)"; x.fillRect(0, 190, 512, 66);
});
const menuTex = () => canvasTex(384, 512, (x) => {
  x.fillStyle = "#20302a"; x.fillRect(0, 0, 384, 512);
  x.strokeStyle = "#d9b36a"; x.lineWidth = 8; x.strokeRect(16, 16, 352, 480);
  x.fillStyle = "#ffe9b0"; x.textAlign = "center"; x.font = "900 54px Arial";
  x.fillText("MENU", 192, 84);
  x.fillStyle = "#ffffff"; x.font = "700 40px Arial";
  ["KOPI 5rb", "TEH 4rb", "MIE 10rb", "GORENGAN", "2rb"].forEach((t, i) => x.fillText(t, 192, 168 + i * 66));
});
const crossTex = () => canvasTex(320, 320, (x) => {
  x.fillStyle = "#ffffff"; x.beginPath(); x.roundRect(8, 8, 304, 304, 42); x.fill();
  x.fillStyle = "#0e9a4e"; x.fillRect(128, 52, 64, 216); x.fillRect(52, 128, 216, 64);
});
const busSideTex = () => canvasTex(1024, 256, (x) => {
  x.fillStyle = "#1d6fd1"; x.fillRect(0, 0, 1024, 256);
  x.fillStyle = "#ffd23a"; x.fillRect(0, 168, 1024, 34);
  x.fillStyle = "#ffffff"; x.font = "900 92px Arial"; x.textAlign = "left";
  x.fillText("BUS KOTA", 238, 128);
  x.fillStyle = "#0b3d73"; x.beginPath(); x.arc(112, 104, 78, 0, 7); x.fill();
  x.fillStyle = "#ffffff"; x.font = "900 104px Arial"; x.textAlign = "center";
  x.fillText("12", 112, 140);
});
const asphaltTex = () => canvasTex(1024, 512, (x) => {
  x.fillStyle = "#3c444c"; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 5200; i++) { x.fillStyle = `rgba(${90 + (i * 37) % 70},${100 + (i * 53) % 60},110,.25)`;
    x.fillRect((i * 173) % 1024, (i * 269) % 512, 5, 3); }
  x.fillStyle = "rgba(247,201,72,.85)";
  for (let i = 0; i < 6; i++) x.fillRect(30 + i * 175, 240, 96, 22);
  x.fillStyle = "rgba(255,255,255,.55)"; x.fillRect(0, 26, 1024, 14); x.fillRect(0, 472, 1024, 14);
});
const sidewalkTex = () => canvasTex(768, 384, (x) => {
  x.fillStyle = "#9aa3a8"; x.fillRect(0, 0, 768, 384);
  for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(70,80,88,${0.08 + (i % 5) * 0.03})`;
    x.fillRect((i * 173) % 768, (i * 269) % 384, 6, 3); }
  x.strokeStyle = "rgba(52,60,66,.65)"; x.lineWidth = 6;
  for (let i = 0; i <= 6; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 384); x.stroke(); }
  x.beginPath(); x.moveTo(0, 192); x.lineTo(768, 192); x.stroke();
  x.fillStyle = "rgba(60,90,105,.35)";
  for (let i = 0; i < 9; i++) { x.beginPath(); x.ellipse((i * 211) % 768, (i * 137) % 384, 74, 26, 0, 0, 7); x.fill(); }
});

type Dyn = {
  bus: THREE.Group; busWheels: THREE.Mesh[]; wake: THREE.Group; wakeMats: THREE.MeshBasicMaterial[];
  rain: THREE.LineSegments; ripples: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; ph: number }[];
  trash: { g: THREE.Group; x0: number; z0: number; ph: number; spin: number }[];
  cup: THREE.Group; steam: THREE.Group; helmetBench: THREE.Group; helmetWorn: THREE.Group;
  scarfTail: THREE.Group; banner: THREE.Group; trees: THREE.Group[];
  beamMat: THREE.MeshBasicMaterial; beamPoolMat: THREE.MeshBasicMaterial; headlampMat: THREE.MeshStandardMaterial;
  busReflect: THREE.Mesh; lampGlow: THREE.Sprite; clouds: THREE.Group;
};

function tree(g: THREE.Group, x: number, z: number, s = 1, groundY = 0.12): THREE.Group {
  const t = new THREE.Group(); t.position.set(x, groundY, z); g.add(t);
  cyl(t, 0.09 * s, 0.14 * s, 1.7 * s, std("#5d4630", 0.92), 0, 0.85 * s, 0);
  const crown = new THREE.Group(); crown.position.y = 1.7 * s; t.add(crown);
  const mats = ["#2c5c38", "#386b42", "#244f30", "#42754a"].map((c) => std(c, 0.72));
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + (i % 5) * 0.4, r = (0.18 + (i % 5) * 0.13) * s;
    const leaf = ball(crown, 0.3 * s, mats[i % 4], Math.cos(a) * r, (0.25 + (i % 6) * 0.16) * s, Math.sin(a) * r, 0.82);
    leaf.scale.x = 1.25;
  }
  ball(crown, 0.52 * s, mats[1], 0, 0.62 * s, 0, 0.85);
  return crown;
}
function helmet(color: string): THREE.Group {
  const h = new THREE.Group();
  const shell = mesh(h, new THREE.SphereGeometry(0.285, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.22, envMapIntensity: 1.1 }), 0, 0.02, 0);
  shell.scale.set(1, 0.92, 1.06);
  const rim = mesh(h, new THREE.TorusGeometry(0.272, 0.028, 10, 36), std("#17301f", 0.55), 0, -0.055, 0, Math.PI / 2);
  rim.scale.set(1, 1.06, 1);
  // visor kaca gelap di depan (-z)
  const visor = mesh(h, new THREE.SphereGeometry(0.29, 24, 12, Math.PI * 1.18, Math.PI * 0.64, Math.PI * 0.3, Math.PI * 0.3),
    new THREE.MeshPhysicalMaterial({ color: "#20303c", roughness: 0.1, transparent: true, opacity: 0.62, clearcoat: 1 }), 0, 0.02, 0);
  visor.castShadow = false;
  box(h, 0.3, 0.045, 0.05, std("#f2f2f2", 0.5), 0, 0.24, 0); // garis putih helm
  return h;
}
function buildBus(): { bus: THREE.Group; wheels: THREE.Mesh[]; wake: THREE.Group; wakeMats: THREE.MeshBasicMaterial[] } {
  const bus = new THREE.Group(); bus.position.set(-8.6, 0, BUS_Z);
  const blue = new THREE.MeshPhysicalMaterial({ color: "#1d6fd1", roughness: 0.34, clearcoat: 0.65, clearcoatRoughness: 0.3, envMapIntensity: 0.9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: "#b9d9e8", roughness: 0.08, transparent: true, opacity: 0.5, clearcoat: 1, envMapIntensity: 1.4 });
  box(bus, 4.7, 1.05, 1.5, blue, 0, 0.82, 0);                    // badan bawah
  box(bus, 4.7, 0.34, 1.5, blue, 0, 2.02, 0);                    // atap band
  box(bus, 4.86, 0.12, 1.62, std("#e8eef4", 0.5), 0, 2.24, 0);   // atap
  plane(bus, 4.66, 0.92, new THREE.MeshStandardMaterial({ map: busSideTex(), roughness: 0.42 }), 0, 0.84, -0.758, Math.PI);
  // jendela samping: kaca + pilar; jendela sopir depan terbuka lebih jernih
  for (let i = 0; i < 5; i++) {
    const wx = -1.82 + i * 0.82;
    const isDriver = i === 4;
    plane(bus, 0.68, 0.62, isDriver
      ? new THREE.MeshPhysicalMaterial({ color: "#d7ecf6", roughness: 0.06, transparent: true, opacity: 0.07, clearcoat: 1 })
      : glass, wx, 1.56, -0.758, Math.PI);
    box(bus, 0.09, 0.72, 0.06, blue, wx - 0.39, 1.56, -0.75);
  }
  box(bus, 0.09, 0.72, 0.06, blue, 2.28, 1.56, -0.75);
  box(bus, 4.7, 0.07, 0.06, std("#ffd23a", 0.5), 0, 1.22, -0.76);
  // muka bus (+x): kaca depan, lampu, papan 12
  plane(bus, 1.28, 0.66, glass, 2.36, 1.56, 0, Math.PI / 2);
  plane(bus, 0.62, 0.34, new THREE.MeshBasicMaterial({ map: signTex("12", "", "#0b3d73", "#ffffff"), toneMapped: false }), 2.37, 2.02, 0, Math.PI / 2);
  for (const dz of [-0.52, 0.52]) {
    const lamp = cyl(bus, 0.11, 0.11, 0.06, new THREE.MeshStandardMaterial({ color: "#fff2c0", emissive: "#ffca66", emissiveIntensity: 1.6, roughness: 0.3 }), 2.36, 0.78, dz, 0, Math.PI / 2);
    lamp.rotation.z = Math.PI / 2;
  }
  box(bus, 0.1, 0.24, 1.56, std("#2c3038", 0.6), 2.38, 0.38, 0);
  box(bus, 0.1, 0.24, 1.56, std("#2c3038", 0.6), -2.38, 0.38, 0);
  // pintu lipat + tangga
  box(bus, 0.62, 1.5, 0.05, std("#155aab", 0.45), 0.02, 1.05, -0.76);
  box(bus, 1.0, 1.5, 0.08, std("#274b63", 0.9), 1.62, 1.25, 0.42); // interior gelap belakang sopir
  box(bus, 0.62, 0.85, 0.18, std("#7b3fa0", 0.8), 1.62, 1.08, 0.28); // jok sopir
  plane(bus, 0.5, 0.55, glass, 0.02, 1.52, -0.79, Math.PI);
  // setir sopir
  const wheel = mesh(bus, new THREE.TorusGeometry(0.21, 0.028, 10, 28), std("#22262c", 0.5), 1.98, 1.12, -0.37, 0.5, Math.PI / 2.4);
  wheel.castShadow = false;
  tube(bus, new THREE.Vector3(2.14, 0.92, -0.37), new THREE.Vector3(1.98, 1.12, -0.37), 0.03, 0.03, std("#22262c", 0.5));
  // roda
  const wheels: THREE.Mesh[] = [];
  for (const wx of [-1.55, 1.55]) for (const wz of [-0.72, 0.72]) {
    const w = cyl(bus, 0.36, 0.36, 0.24, std("#1c1e22", 0.85), wx, 0.36, wz, 0, Math.PI / 2);
    const hub = cyl(bus, 0.16, 0.16, 0.26, std("#c8ccd4", 0.32, 0.8), wx, 0.36, wz, 0, Math.PI / 2);
    wheels.push(w, hub);
  }
  // gelombang buritan + busa roda (air bergelombang)
  const wake = new THREE.Group(); bus.add(wake);
  const wakeMats: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.MeshBasicMaterial({ color: "#eaf6fb", transparent: true, opacity: 0.5, depthWrite: false });
    wakeMats.push(m);
    const ring = mesh(wake, new THREE.RingGeometry(0.32, 0.42, 36), m, -2.35 - i * 0.34, 0.085, (i % 2 ? 0.55 : -0.55) * (0.4 + i * 0.09), -Math.PI / 2);
    ring.castShadow = false; ring.receiveShadow = false; ring.renderOrder = 4;
  }
  for (const wz of [-0.78, 0.78]) {
    const m = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.65, depthWrite: false });
    wakeMats.push(m);
    const bow = mesh(wake, new THREE.RingGeometry(0.3, 0.46, 30, 1, 0, Math.PI), m, 1.95, 0.09, wz, -Math.PI / 2, 0, Math.PI / 2);
    bow.castShadow = false; bow.renderOrder = 4;
  }
  return { bus, wheels, wake, wakeMats };
}
function buildMotor(): { motor: THREE.Group; beamMat: THREE.MeshBasicMaterial; poolMat: THREE.MeshBasicMaterial; lampMat: THREE.MeshStandardMaterial } {
  const motor = new THREE.Group(); motor.position.set(OJOL_MOTOR.x, 0.12, OJOL_MOTOR.z);
  const green = new THREE.MeshPhysicalMaterial({ color: "#0e9a4e", roughness: 0.3, clearcoat: 0.7, envMapIntensity: 1 });
  const black = std("#1e2126", 0.55);
  // roda depan (-z) & belakang (+z), sumbu x
  for (const wz of [-0.62, 0.58]) {
    cyl(motor, 0.27, 0.27, 0.11, std("#17181c", 0.9), 0, 0.27, wz, 0, Math.PI / 2);
    cyl(motor, 0.12, 0.12, 0.13, std("#c8ccd4", 0.32, 0.8), 0, 0.27, wz, 0, Math.PI / 2);
  }
  box(motor, 0.34, 0.3, 0.95, green, 0, 0.42, 0.02);                 // badan
  box(motor, 0.4, 0.14, 0.78, black, 0, 0.56, 0.14);                  // jok (atas 0.63 dunia)
  box(motor, 0.36, 0.42, 0.16, green, 0, 0.62, -0.5);                 // tameng depan
  tube(motor, new THREE.Vector3(0, 0.78, -0.5), new THREE.Vector3(0, 0.3, -0.62), 0.035, 0.035, black);
  tube(motor, new THREE.Vector3(-0.34, 0.84, -0.38), new THREE.Vector3(0.34, 0.84, -0.38), 0.028, 0.028, black); // stang
  for (const dx of [-0.36, 0.36]) {
    tube(motor, new THREE.Vector3(dx * 0.8, 0.84, -0.38), new THREE.Vector3(dx, 1.02, -0.34), 0.016, 0.016, black);
    ball(motor, 0.07, std("#d7ecf6", 0.15, 0.6), dx, 1.05, -0.34, 0.75).scale.x = 1.3; // spion
    box(motor, 0.16, 0.04, 0.3, black, dx * 0.72, 0.19, -0.05);      // pijakan kaki
  }
  cyl(motor, 0.055, 0.07, 0.55, std("#9aa3b0", 0.3, 0.85), 0.24, 0.3, 0.42, 0, Math.PI / 2); // knalpot
  box(motor, 0.44, 0.4, 0.44, std("#17301f", 0.6), 0, 0.82, 0.62);   // box ojol belakang
  plane(motor, 0.36, 0.2, new THREE.MeshBasicMaterial({ map: signTex("OJOL", "", "#0e9a4e", "#ffffff"), toneMapped: false }), 0, 0.84, 0.85, 0);
  const lampMat = new THREE.MeshStandardMaterial({ color: "#fff2c0", emissive: "#ffca66", emissiveIntensity: 0.15, roughness: 0.3 });
  cyl(motor, 0.09, 0.1, 0.07, lampMat, 0, 0.72, -0.6, 0, Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({ color: "#ffdf9a", transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const beam = mesh(motor, new THREE.ConeGeometry(0.38, 2.2, 24, 1, true), beamMat, 0, 0.55, -1.65, -Math.PI / 2.25);
  beam.castShadow = false; beam.renderOrder = 7;
  const poolMat = new THREE.MeshBasicMaterial({ color: "#ffdf9a", transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const pool = mesh(motor, new THREE.CircleGeometry(0.85, 28), poolMat, 0, -0.03, -2.5, -Math.PI / 2);
  pool.scale.set(1, 1.7, 1); pool.castShadow = false; pool.renderOrder = 5;
  return { motor, beamMat, poolMat, lampMat };
}

function buildWorld(logoTex: THREE.Texture): { group: THREE.Group; dyn: Dyn } {
  const g = new THREE.Group();
  const wallSet = pbrSet("beige_wall_001", "2k"), deskSet = pbrSet("oak_veneer_01", "2k");
  const wood = pbr(deskSet, 1.2, 0.8, "#c8a878", 0.7, 0.7, 0.2);
  const darkWood = pbr(deskSet, 1.4, 0.9, "#9a744c", 0.78, 0.55);

  const ground = plane(g, 44, 34, std("#4c5a60", 0.95), 0, -0.03, -2, 0, -Math.PI / 2);
  ground.receiveShadow = true;
  // ---- jalan banjir + trotoar ----
  const road = plane(g, 26, 4.3, new THREE.MeshStandardMaterial({ map: asphaltTex(), roughness: 0.55 }), 0, 0, -0.35, 0, -Math.PI / 2);
  road.receiveShadow = true;
  const water = plane(g, 26, 4.3, new THREE.MeshPhysicalMaterial({ color: "#3f5f6e", roughness: 0.07,
    metalness: 0.05, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.5 }),
    0, 0.075, -0.35, 0, -Math.PI / 2);
  water.receiveShadow = true; water.renderOrder = 2;
  // refleksi palsu lampu/tanda di genangan
  const refl = (x: number, z: number, w: number, l: number, col: string, op: number) => {
    const m = plane(g, w, l, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), x, 0.088, z, 0, -Math.PI / 2);
    m.renderOrder = 3; return m;
  };
  refl(1.9, 0.9, 0.42, 1.5, "#ffb35c", 0.2); refl(-1.9, 0.9, 0.42, 1.5, "#7fe8b0", 0.17);
  refl(0, 0.6, 2.2, 0.9, "#f7c948", 0.08); refl(-3.4, -0.6, 0.35, 1.4, "#cfe4f2", 0.2); refl(3.4, -0.6, 0.35, 1.4, "#cfe4f2", 0.2);
  const busReflect = refl(-8.6, BUS_Z, 4.4, 1.5, "#4da3e8", 0.22);
  // trotoar dua sisi (basah)
  for (const [tz, td] of [[2.45, 1.7], [-3.15, 1.4]] as const) {
    const sw = box(g, 26, 0.12, td, new THREE.MeshPhysicalMaterial({ map: sidewalkTex(), roughness: 0.32, clearcoat: 0.5, envMapIntensity: 0.9 }), 0, 0.06, tz);
    sw.castShadow = false;
    box(g, 26, 0.13, 0.09, std("#6e7a80", 0.7), 0, 0.065, tz - td / 2 - 0.02).castShadow = false; // kerb
  }
  // genangan di trotoar
  for (const [px, pz, pr] of [[-2.6, 1.95, 0.55], [1.5, 2.0, 0.45], [2.9, 2.5, 0.6], [-0.9, -2.9, 0.5]] as const) {
    const p = mesh(g, new THREE.CircleGeometry(pr, 26), new THREE.MeshPhysicalMaterial({ color: "#6d8b96",
      roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1, envMapIntensity: 1.6 }), px, 0.128, pz, -Math.PI / 2);
    p.scale.set(1.4, 0.8, 1); p.castShadow = false; p.renderOrder = 2;
  }

  // ---- deretan toko belakang (z=3.3) ----
  const shop = (cx: number, w: number, col: string, sign: string, sub: string, signBg: string, signFg: string) => {
    const s = new THREE.Group(); s.position.set(cx, 0.12, 3.3); g.add(s);
    box(s, w, 3.15, 0.35, pbr(wallSet, w * 0.45, 1.4, col, 0.92, 0.4), 0, 1.575, 0.18).castShadow = false;
    box(s, w + 0.24, 0.18, 0.6, std("#5d4630", 0.8), 0, 3.22, 0.05);
    plane(s, w * 0.92, 0.62, new THREE.MeshStandardMaterial({ map: signTex(sign, sub, signBg, signFg),
      emissive: "#ffffff", emissiveMap: signTex(sign, sub, signBg, signFg), emissiveIntensity: 0.22, roughness: 0.55 }), 0, 2.72, -0.02, Math.PI);
    return s;
  };
  const warung = shop(1.85, 3.5, "#f3dfba", "WARUNG KOPI PAK M", "KOPI · MIE · GORENGAN", "#b91c1c", "#ffe23a");
  const apotek = shop(-1.95, 3.3, "#dff2e4", "APOTEK SEHAT", "BUKA 24 JAM", "#0e7a4e", "#ffffff");
  // warung: bukaan, counter, rak toples, lampu gantung hangat, awning
  box(warung, 3.0, 1.95, 0.1, std("#2e2118", 0.95), 0, 1.12, 0.02).castShadow = false;
  const awn = box(warung, 3.4, 0.06, 1.15, new THREE.MeshStandardMaterial({ map: awningTex("#d63a2e", "#f7f1e2"), roughness: 0.85 }), 0, 2.28, -0.55);
  awn.rotation.x = 0.32;
  box(warung, 2.9, 0.92, 0.55, wood, 0, 0.46, -0.55);                 // counter
  box(warung, 3.0, 0.06, 0.65, darkWood, 0, 0.95, -0.55);
  for (let i = 0; i < 9; i++) {                                        // toples di counter
    const jx = -1.25 + i * 0.31;
    cyl(warung, 0.1, 0.1, 0.3, new THREE.MeshPhysicalMaterial({ color: "#cfe4ee", roughness: 0.12, transparent: true, opacity: 0.55, clearcoat: 0.6 }), jx, 1.13, -0.62);
    ball(warung, 0.07, std(["#d96c2c", "#e8a13a", "#8a5a2e", "#c2337b"][i % 4], 0.55), jx, 1.08, -0.62);
    cyl(warung, 0.105, 0.105, 0.04, std("#d63a2e", 0.5), jx, 1.3, -0.62);
  }
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++)               // rak belakang
    box(warung, 0.2, 0.3, 0.16, std(["#d63a2e", "#2f62c9", "#d9a441", "#0e7a6e"][i % 4], 0.8), -1.1 + i * 0.37, 1.45 + r * 0.48, -0.02);
  box(warung, 2.7, 0.05, 0.24, darkWood, 0, 1.28, -0.02); box(warung, 2.7, 0.05, 0.24, darkWood, 0, 1.76, -0.02);
  const lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca7a",
    blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55 }));
  lampGlow.scale.setScalar(1.5); lampGlow.position.set(-0.4, 2.0, -0.7); warung.add(lampGlow);
  cyl(warung, 0.012, 0.012, 0.4, std("#2c3038", 0.5), -0.4, 2.22, -0.7);
  ball(warung, 0.07, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 2.6 }), -0.4, 2.0, -0.7).castShadow = false;
  const warm = new THREE.PointLight("#ffc98a", 14, 7, 1.9); warm.position.set(2.25, 2.1, 2.5); g.add(warm);
  plane(warung, 0.52, 0.7, new THREE.MeshStandardMaterial({ map: menuTex(), roughness: 0.7 }), 1.32, 1.35, -0.04, Math.PI);
  // bangku panjang warung (Bang Ojol duduk menempel) + meja kecil
  const bench = new THREE.Group(); bench.position.set(OJOL_BENCH.x, 0.12, OJOL_BENCH.z + 0.06); g.add(bench);
  box(bench, 1.7, 0.07, 0.46, wood, 0, 0.34, 0);                       // seat top 0.495 dunia
  box(bench, 1.7, 0.5, 0.06, darkWood, 0, 0.68, 0.26);
  for (const dx of [-0.76, 0.76]) for (const dz of [-0.17, 0.17]) cyl(bench, 0.03, 0.03, 0.34, darkWood, dx, 0.17, dz);
  const table = new THREE.Group(); table.position.set(1.38, 0.12, 1.92); g.add(table);
  cyl(table, 0.34, 0.34, 0.05, wood, 0, 0.62, 0); cyl(table, 0.04, 0.06, 0.6, darkWood, 0, 0.31, 0);
  cyl(table, 0.05, 0.04, 0.09, std("#d63a2e", 0.4), 0.12, 0.69, 0.05);
  ball(table, 0.08, std("#e8a13a", 0.6), -0.14, 0.68, -0.06);
  for (const [sx, sz] of [[2.75, 1.85], [-0.4, 1.8]] as const) {       // bangku plastik
    cyl(g, 0.21, 0.21, 0.06, std("#2f62c9", 0.65), sx, 0.46, sz);
    for (let i = 0; i < 3; i++) { const a = i * 2.1; cyl(g, 0.024, 0.024, 0.36, std("#24477e", 0.65), sx + Math.cos(a) * 0.14, 0.28, sz + Math.sin(a) * 0.14); }
  }
  // apotek: kaca, rak obat bercahaya, palang hijau, awning hijau
  box(apotek, 2.7, 1.95, 0.1, std("#17352a", 0.9), -0.1, 1.12, 0.02).castShadow = false;
  plane(apotek, 2.6, 1.85, new THREE.MeshPhysicalMaterial({ color: "#cfeee0", roughness: 0.08, transparent: true, opacity: 0.34, clearcoat: 1, envMapIntensity: 1.3 }), -0.1, 1.12, -0.05, Math.PI);
  for (let r = 0; r < 3; r++) {
    box(apotek, 2.4, 0.04, 0.2, std("#e8f2ec", 0.7), -0.1, 0.55 + r * 0.5, -0.01);
    for (let i = 0; i < 10; i++)
      box(apotek, 0.15, 0.26, 0.12, std(["#ffffff", "#bfe8d2", "#f6d8d2", "#dbe8fb"][i % 4], 0.7), -1.15 + i * 0.24, 0.7 + r * 0.5, -0.01);
  }
  const awn2 = box(apotek, 3.2, 0.06, 1.05, new THREE.MeshStandardMaterial({ map: awningTex("#0e7a4e", "#f2fbf5"), roughness: 0.85 }), 0, 2.28, -0.5);
  awn2.rotation.x = 0.32;
  plane(apotek, 0.62, 0.62, new THREE.MeshStandardMaterial({ map: crossTex(), emissive: "#ffffff", emissiveMap: crossTex(), emissiveIntensity: 0.35, roughness: 0.5 }), 1.28, 1.85, -0.06, Math.PI);
  const cool = new THREE.PointLight("#a8e8c8", 8, 6, 1.9); cool.position.set(-1.9, 1.9, 2.6); g.add(cool);
  // plakat logo Gen asli kecil di dinding antara toko
  const plaque = genPlaque(logoTex, 0.52); plaque.position.set(3.08, 2.02, 3.12); g.add(plaque);

  // ---- plang HATI-HATI MUSIM HUJAN melintang, utuh terbaca ----
  const banner = new THREE.Group(); banner.position.set(0, 3.62, 2.92); g.add(banner);
  for (const dx of [-1.78, 1.78]) cyl(banner, 0.035, 0.045, 3.9, std("#4a5560", 0.45, 0.6), dx, -1.75, 0.06);
  const cloth = plane(banner, 3.45, 0.62, new THREE.MeshStandardMaterial({ map: bannerTex(), roughness: 0.85,
    emissive: "#ffffff", emissiveMap: bannerTex(), emissiveIntensity: 0.14, side: THREE.DoubleSide }), 0, 0, 0, Math.PI);
  cloth.castShadow = true;
  box(banner, 3.5, 0.05, 0.05, darkWood, 0, 0.34, 0);

  // ---- gedung pastel belakang + seberang jalan (POV shot 5) ----
  const pastel = ["#f2c9c0", "#bcd6ea", "#f6e3b4", "#c8e6c9", "#e3cdea", "#f9d5a7"];
  for (let i = 0; i < 7; i++) {
    const bx = -7.5 + i * 2.55, bh = 4.6 + (i % 3) * 1.1;
    box(g, 2.3, bh, 1.2, pbr(wallSet, 1.1, bh * 0.4, pastel[i % 6], 0.94, 0.35), bx, bh / 2, 5.1).castShadow = false;
    for (let r = 0; r < Math.floor(bh / 1.1); r++) for (let c = 0; c < 3; c++)
      plane(g, 0.42, 0.58, new THREE.MeshStandardMaterial({ color: (r + c + i) % 3 ? "#5d7484" : "#ffd98f",
        emissive: (r + c + i) % 3 ? "#000000" : "#ffca66", emissiveIntensity: 0.7, roughness: 0.35 }),
        bx - 0.65 + c * 0.65, 0.95 + r * 1.1, 4.48, Math.PI);
  }
  for (let i = 0; i < 7; i++) {
    const bx = -7.5 + i * 2.55, bh = 4.2 + ((i + 1) % 3) * 1.2;
    box(g, 2.3, bh, 1.2, pbr(wallSet, 1.1, bh * 0.4, pastel[(i + 3) % 6], 0.94, 0.35), bx, bh / 2, -11.5).castShadow = false;
    for (let r = 0; r < Math.floor(bh / 1.1); r++) for (let c = 0; c < 3; c++)
      plane(g, 0.42, 0.58, new THREE.MeshStandardMaterial({ color: (r * 2 + c + i) % 3 ? "#5d7484" : "#ffd98f",
        emissive: (r * 2 + c + i) % 3 ? "#000000" : "#ffca66", emissiveIntensity: 0.7, roughness: 0.35 }),
        bx - 0.65 + c * 0.65, 0.95 + r * 1.1, -10.88, 0);
  }
  // awan mendung gelap
  const clouds = new THREE.Group(); g.add(clouds);
  const cloudMat = std("#9db0bf", 1); const cloudMat2 = std("#b4c4d0", 1);
  for (let i = 0; i < 0; i++) {
    const cx = -9 + (i % 8) * 2.6, cz = i < 8 ? 10 : -13, cy = 8.0 + (i % 3) * 0.7;
    const cl = ball(clouds, 1.5, i % 2 ? cloudMat : cloudMat2, cx, cy, cz, 0.42);
    cl.scale.x = 1.9; cl.castShadow = false;
    const cl2 = ball(clouds, 1.0, cloudMat2, cx + 1.3, cy + 0.35, cz, 0.45);
    cl2.scale.x = 1.7; cl2.castShadow = false;
  }
  const trees = [tree(g, -4.25, 2.35, 1.05), tree(g, 4.3, 2.3, 0.95), tree(g, -3.9, -3.0, 1.1), tree(g, 4.1, -3.05, 1.0), tree(g, -6.4, 2.4, 1.2), tree(g, 6.5, -3.0, 1.15)];
  // tiang lampu jalan
  for (const [lx, lz] of [[-3.3, 1.78], [3.35, 1.78], [-3.3, -2.62], [3.35, -2.62]] as const) {
    cyl(g, 0.04, 0.055, 3.1, std("#3c4650", 0.45, 0.6), lx, 1.67, lz);
    ball(g, 0.11, new THREE.MeshStandardMaterial({ color: "#ffe9b0", emissive: "#ffca66", emissiveIntensity: 2.0 }), lx, 3.28, lz).castShadow = false;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffca7a",
      blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.4 }));
    halo.scale.setScalar(0.95); halo.position.set(lx, 3.28, lz); g.add(halo);
  }
  // pot tanaman + karung + galon di trotoar (jauh dari jalur karakter)
  for (const [px, pz] of [[-3.15, 2.75], [3.2, 2.8]] as const) {
    cyl(g, 0.24, 0.3, 0.42, std("#9c5a44", 0.7), px, 0.33, pz);
    ball(g, 0.34, std("#386b42", 0.75), px, 0.78, pz, 0.85);
  }
  cyl(g, 0.17, 0.19, 0.52, new THREE.MeshPhysicalMaterial({ color: "#7fc4e8", roughness: 0.25, transparent: true, opacity: 0.75, clearcoat: 0.6 }), -3.25, 0.38, 2.0);
  ball(g, 0.3, std("#cbb894", 0.95), 3.05, 0.36, 2.05, 0.92);

  // ---- bus, motor, props dinamis ----
  const { bus, wheels: busWheels, wake, wakeMats } = buildBus(); g.add(bus);
  const { motor, beamMat, poolMat, lampMat } = buildMotor(); g.add(motor);
  const cup = new THREE.Group(); g.add(cup);
  cyl(cup, 0.055, 0.042, 0.1, std("#f7f1e2", 0.35), 0, 0, 0);
  cyl(cup, 0.05, 0.05, 0.012, std("#3a2412", 0.25), 0, 0.048, 0);
  mesh(cup, new THREE.TorusGeometry(0.038, 0.011, 8, 20), std("#f7f1e2", 0.35), 0.062, 0, 0);
  const steam = new THREE.Group(); cup.add(steam);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: "#ffffff",
      transparent: true, opacity: 0.35, depthWrite: false }));
    sp.scale.setScalar(0.16); sp.position.set((i - 1) * 0.03, 0.12 + i * 0.09, 0); steam.add(sp);
  }
  const helmetBench = helmet("#0e9a4e");
  helmetBench.position.set(-0.3, 0.56, OJOL_BENCH.z + 0.02); helmetBench.rotation.y = 0.5; g.add(helmetBench);
  const helmetWorn = helmet("#0e9a4e"); g.add(helmetWorn);
  // syal putih Pak Kopi: lingkaran leher + ekor melambai
  const scarf = new THREE.Group(); scarf.position.set(PAK_POS.x, 1.13, PAK_POS.z); g.add(scarf);
  const ring = mesh(scarf, new THREE.TorusGeometry(0.185, 0.062, 12, 28), std("#f7f3ea", 0.92), 0, 0, 0, Math.PI / 2);
  ring.scale.set(1, 1, 0.82);
  const scarfTail = new THREE.Group(); scarfTail.position.set(0.13, -0.04, -0.16); scarf.add(scarfTail);
  box(scarfTail, 0.11, 0.34, 0.04, std("#f7f3ea", 0.92), 0, -0.16, 0);
  box(scarfTail, 0.11, 0.06, 0.045, std("#d63a2e", 0.85), 0, -0.31, 0);

  // ---- hujan partikel garis miring ----
  const RAIN_N = 850;
  const rainPos = new Float32Array(RAIN_N * 6);
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: "#cfe2ee",
    transparent: true, opacity: 0.5, depthWrite: false }));
  rain.frustumCulled = false; rain.renderOrder = 8; g.add(rain);
  // ---- riak genangan ----
  const ripples: Dyn["ripples"] = [];
  for (let i = 0; i < 44; i++) {
    const onRoad = i < 34;
    const mat = new THREE.MeshBasicMaterial({ color: "#eaf6fb", transparent: true, opacity: 0.4, depthWrite: false });
    const m = mesh(g, new THREE.RingGeometry(0.8, 1, 26), mat,
      -5.5 + ((i * 197) % 1100) / 100, onRoad ? 0.09 : 0.135,
      onRoad ? -2.1 + ((i * 131) % 360) / 100 : 1.85 + ((i * 97) % 90) / 100, -Math.PI / 2);
    m.castShadow = false; m.receiveShadow = false; m.renderOrder = 4;
    ripples.push({ m, mat, ph: (i * 0.618) % 1 });
  }
  // ---- sampah mengambang ----
  const trash: Dyn["trash"] = [];
  const trashDefs: [number, number, string][] = [[-2.4, -1.5, "#d63a2e"], [-0.8, 0.9, "#f2f2f2"], [1.6, -1.9, "#2f62c9"],
    [2.8, 0.4, "#f7c948"], [-3.6, 0.2, "#0e9a4e"], [0.4, -2.0, "#e8e2d4"], [3.9, -1.2, "#c2337b"]];
  trashDefs.forEach(([tx, tz, col], i) => {
    const t = new THREE.Group(); t.position.set(tx, 0.09, tz); g.add(t);
    if (i % 3 === 0) { cyl(t, 0.045, 0.045, 0.26, std(col, 0.4), 0, 0, 0, Math.PI / 2.2); cyl(t, 0.02, 0.035, 0.09, std(col, 0.4), 0.15, 0.02, 0, Math.PI / 2.2); }
    else if (i % 3 === 1) { const b = ball(t, 0.13, new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, transparent: true, opacity: 0.85 }), 0, 0, 0, 0.55); b.scale.x = 1.4; }
    else box(t, 0.24, 0.03, 0.17, std(col, 0.9), 0, 0, 0, i * 0.7);
    trash.push({ g: t, x0: tx, z0: tz, ph: i * 1.37, spin: (i % 2 ? 1 : -1) * 0.12 });
  });
  for (const [ax, az, ar] of [[PAK_POS.x, PAK_POS.z, 0.5], [OJOL_BENCH.x, OJOL_BENCH.z, 0.8], [OJOL_MOTOR.x, OJOL_MOTOR.z, 0.7]] as const)
    contactShadow(g, ax, 0.135, az, ar, ar * 0.65, 0.35);
  return { group: g, dyn: { bus, busWheels, wake, wakeMats, rain, ripples, trash, cup, steam,
    helmetBench, helmetWorn, scarfTail, banner, trees, beamMat, beamPoolMat: poolMat,
    headlampMat: lampMat, busReflect, lampGlow, clouds } };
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
  const contact = contactShadow(g, fx, 0.04, fz - 0.04, 0.44, 0.34, 0.5);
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
    gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.06; gl.localClippingEnabled = true;
    scene.background = new THREE.Color("#8fa3b0");
  scene.traverse((o) => { if (o.renderOrder === -9) o.visible = false; });
    scene.fog = new THREE.Fog("#93a7b4", 13, 34);
    const L = mountLights(scene, gl);
    scene.traverse((o) => { if (o.renderOrder === -9) o.visible = false; }); // langit mendung abu, bukan biru cerah
    scene.add(new THREE.HemisphereLight("#dfe9f2", "#5d6a66", 0.55)); // mendung: bayangan lembut
    const logo = loadGenLogo(staticFile("logo-gen.png"));
    const world = buildWorld(logo.tex); scene.add(world.group);
    const chars = new THREE.Group(); chars.scale.setScalar(0.5); scene.add(chars);
    return { L, chars, dyn: world.dyn,
      load: async () => { await L.load(skyUrls(staticFile)); await texturesReady(); await logo.ready; } };
  }, [scene, gl]);
  const [handle] = useState(() => delayRender("skies and PBR textures"));
  useEffect(() => { (async () => { try { await W.load(); } catch (e) { console.error(e); }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(handle); }); })(); }, [W, handle, advance]);

  const s = cinemaCam(F);
  cam.position.set(...s.pos);
  cam.up.set(0, 1, 0); cam.lookAt(...s.target);
  cam.rotation.z += THREE.MathUtils.degToRad(s.roll);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  scene.updateMatrixWorld(true);
  W.L.blend("afternoon", "afternoon", 0);
  scene.background = new THREE.Color("#8fa3b0");
  scene.traverse((o) => { if (o.renderOrder === -9) o.visible = false; });
  W.L.light.move(new THREE.Vector3(...SUN_DIR));
  W.L.light.sun.color.set("#d8e2ea"); W.L.light.sun.intensity = 2.1; // matahari tertutup awan
  W.L.light.sun.shadow.radius = 3.2;
  W.L.light.sun.shadow.normalBias = 0.015; W.L.light.sun.shadow.bias = -0.0001;
  W.L.light.sky.intensity = 0.72;
  scene.environmentIntensity = 0.4;
  scene.fog = new THREE.Fog("#93a7b4", 13, 34);
  W.L.light.fit(cam, 12, 6); scene.userData.camera = cam;
  if (W.L.halo) W.L.halo.visible = false;

  const d = W.dyn;
  const shot = shotAt(F);
  // bus + roda + gelombang + refleksi
  const bx = busX(F);
  d.bus.position.x = bx;
  d.bus.position.y = 0.012 * Math.sin(F * 0.55) * (shot === 3 || shot === 4 ? 1 : 0.3);
  d.bus.rotation.z = 0.006 * Math.sin(F * 0.4);
  const wheelSpin = -bx / 0.36;
  d.busWheels.forEach((w) => { w.rotation.y = wheelSpin; });
  const wakeK = shot === 3 ? seg(F, 250, 300) : shot === 4 ? 0.85 : 0;
  d.wake.visible = wakeK > 0.02;
  d.wakeMats.forEach((m, i) => { m.opacity = wakeK * (0.34 + 0.3 * Math.abs(Math.sin(F * 0.16 + i * 1.1))); });
  d.wake.children.forEach((ring, i) => {
    const ph = ((F * 0.02 + i * 0.17) % 1);
    ring.scale.setScalar(0.75 + ph * 1.15);
  });
  d.busReflect.position.x = bx;
  (d.busReflect.material as THREE.MeshBasicMaterial).opacity = bx > -7 && bx < 7 ? 0.2 : 0;
  // hujan jatuh miring, deterministik per frame
  {
    const pos = d.rain.geometry.getAttribute("position") as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length / 6; i++) {
      const seedX = ((i * 197) % 1400) / 100 - 7;
      const seedZ = ((i * 131) % 1100) / 100 - 4.6;
      const speed = 0.32 + (i % 5) * 0.045;
      const y = 6.2 - ((F * speed + (i * 0.618) % 6.2) % 6.2);
      const x = seedX + (6.2 - y) * 0.06;
      arr[i * 6] = x; arr[i * 6 + 1] = y; arr[i * 6 + 2] = seedZ;
      arr[i * 6 + 3] = x - 0.035; arr[i * 6 + 4] = y - 0.24; arr[i * 6 + 5] = seedZ;
    }
    pos.needsUpdate = true;
  }
  // riak + sampah mengambang + pohon + awan + plang bergoyang
  d.ripples.forEach(({ m, mat, ph }) => {
    const cyc = (F / 46 + ph) % 1;
    m.scale.setScalar(0.05 + cyc * 0.3);
    mat.opacity = 0.5 * (1 - cyc);
  });
  d.trash.forEach(({ g: t, x0, z0, ph, spin }) => {
    t.position.set(x0 + 0.16 * Math.sin(F * 0.011 + ph) + F * 0.0006, 0.09 + 0.014 * Math.sin(F * 0.14 + ph), z0 + 0.05 * Math.cos(F * 0.013 + ph));
    t.rotation.y = ph + F * spin * 0.01;
    t.rotation.z = 0.08 * Math.sin(F * 0.12 + ph);
  });
  d.trees.forEach((t, i) => { t.rotation.z = 0.02 * Math.sin(F * 0.045 + i * 1.7); t.rotation.x = 0.014 * Math.sin(F * 0.037 + i); });
  d.clouds.position.x = 0.35 * Math.sin(F * 0.004);
  d.banner.rotation.z = 0.012 * Math.sin(F * 0.07);
  d.banner.rotation.x = 0.02 * Math.sin(F * 0.055 + 1);
  d.lampGlow.material.opacity = 0.5 + 0.07 * Math.sin(F * 0.23);
  d.scarfTail.rotation.z = 0.22 * Math.sin(F * 0.16) + 0.1 * Math.sin(F * 0.41);
  d.scarfTail.rotation.x = 0.14 * Math.sin(F * 0.13 + 2);
  // gelas kopi + uap (shot 5 gelas tertinggal di bangku)
  if (shot < 5) {
    d.cup.position.set(...cupPos(F));
    d.cup.rotation.z = 0.1 * Math.sin(F * 0.2);
  } else {
    d.cup.position.set(0.78, 0.56, OJOL_BENCH.z);
  }
  d.steam.children.forEach((sp, i) => {
    sp.position.y = 0.12 + ((F * 0.006 + i * 0.33) % 1) * 0.22;
    (sp as THREE.Sprite).material.opacity = 0.34 * (1 - ((F * 0.006 + i * 0.33) % 1));
  });
  // helm: di bangku shot 1-4, terpasang shot 5 mengikuti kepala ojol
  d.helmetBench.visible = shot < 5;
  d.helmetWorn.visible = shot === 5;
  if (shot === 5) {
    const vib = seg(F, 506, 522) * 0.008 * Math.sin(F * 1.7);
    d.helmetWorn.position.set(OJOL_MOTOR.x, 1.42 + vib, OJOL_MOTOR.z - 0.1 * seg(F, 530, 575));
    d.helmetWorn.rotation.y = 0.14 * Math.sin(F * 0.07) * (1 - seg(F, 530, 575));
    d.helmetWorn.rotation.x = 0.05 * seg(F, 530, 575);
  }
  // lampu motor menyala saat distarter
  const lampK = seg(F, 508, 524);
  d.beamMat.opacity = 0.07 * lampK * (0.9 + 0.1 * Math.sin(F * 1.3));
  d.beamPoolMat.opacity = 0.34 * lampK;
  d.headlampMat.emissiveIntensity = 0.15 + 2.4 * lampK;

  const camD = W.chars.worldToLocal(cam.position.clone());
  const keyD = new THREE.Vector3(-0.35, 0.6, -0.6).normalize();
  const env: Env = { cam: [camD.x, camD.y, camD.z], light: [keyD.x, keyD.y, keyD.z],
    shadow: "#1c2a33", shadowStrength: 0.24, shadowLength: 0.9, ground: 0.1 };
  const charList = [
    { cast: PAK_KOPI, pose: pakKopiPose(F), squash: pakSquash(F), hairLag: 0.12 * Math.sin(F * 0.3) },
    { cast: BANG_OJOL, pose: ojolPose(F), squash: ojolSquash(F), hairLag: shot === 5 ? 0 : 0.1 * Math.sin(F * 0.27 + 1) },
    { cast: SOPIR, pose: sopirPose(F), squash: sopirSquash(F), hairLag: 0.06 * Math.sin(F * 0.34) },
  ];
  useLayoutEffect(() => {
    const gs = charList.map((c) => addCharacter(W.chars, c.cast, c.pose, env, c.squash, c.hairLag));
    applySiteLight(W.chars, { color: "#eef4f8", ambient: "#c3d2dc", lamps: [] });
    invalidate();
    return () => gs.forEach((g) => { W.chars.remove(g); disposeCharacter(g); });
  });
  return null;
};

export const BanjirTrotoarB1: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#8fa3b0" }}>
    <ThreeCanvas width={WIDTH} height={HEIGHT} shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 54, near: 0.05, far: 2500 }}>
      <Inner />
    </ThreeCanvas>
    {/* grade mendung sinematik: dingin di atas, hangat lampu warung di bawah */}
    <AbsoluteFill style={{ background:
      "linear-gradient(180deg, rgba(70,96,120,0.20) 0%, rgba(0,0,0,0) 38%, rgba(255,170,80,0.07) 78%, rgba(20,44,62,0.20) 100%)",
      pointerEvents: "none" }} />
    <AbsoluteFill style={{ background:
      "radial-gradient(ellipse 86% 76% at 50% 46%, rgba(0,0,0,0) 60%, rgba(16,28,38,0.36) 100%)",
      pointerEvents: "none" }} />
  </AbsoluteFill>
);
export { FRAMES, SHOT_BOUNDS };
