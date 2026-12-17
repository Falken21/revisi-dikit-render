// Acting Gen3D banjir trotoar: spline menyambung, antisipasi, overshoot,
// squash, dinamika sekunder. Duduk sejati menempel bangku/motor.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { D_SCALE, FACE, FRAMES, SHOT_BOUNDS, busX, DRIVER_DX, BUS_Z, clampRange, seg, splineAt } from "./layout";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string }
// Pak Kopi: kuning, kumis di atas mulut, syal putih (properti 3D di scene)
export const PAK_KOPI: CastMember = { id: "pak-kopi", pants: "#4a3421", shoes: "#26221f",
  style: { ...BASE, width: 1.08, hat: null, hair: { color: "#3a2a1c", theta: 0.78 }, mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#f2b92e" }, { t: "band", s0: 0.3, s1: 0.44, color: "#c98a12" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.34, color: "#fff6dc" }] } };
// Bang Ojol: jaket hijau, helm hijau (properti 3D di scene)
export const BANG_OJOL: CastMember = { id: "bang-ojol", pants: "#26303a", shoes: "#1c1c20",
  style: { ...BASE, hat: null, hair: { color: "#1e1a16", theta: 0.7, spikes: 4, tufts: 2 },
    clothes: [{ t: "plain", color: "#0e9a4e" }, { t: "band", s0: 0.3, s1: 0.44, color: "#0b6e38" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.32, color: "#eafff1" }] } };
// Sopir bus: ungu, kumis, galak
export const SOPIR: CastMember = { id: "sopir", pants: "#33264a", shoes: "#26221f",
  style: { ...BASE, width: 1.12, hat: null, hair: { color: "#26221f", theta: 0.82 }, mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#7b3fa0" }, { t: "band", s0: 0.3, s1: 0.44, color: "#542a70" },
      { t: "panel", s0: 0.52, s1: 1.0, a: 0.32, color: "#f0e2ff" }] } };

export const FACES: Record<string, Face> = {
  smile: { eyes: "O", mouth: "smile", eyesY: 0.02 },
  happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.7, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 },
  sip: { eyes: "moon", lid: 0.55, mouth: "o", mouthOpen: 0.45, eyesY: 0.03 },
  lookUp: { eyes: "O", mouth: "line", brows: { ang: 0.2, height: 0.07 }, eyesY: -0.02 },
  watch: { eyes: "O", mouth: "line", brows: { ang: -0.05, height: 0.01 }, eyesY: 0.02 },
  galak: { eyes: "moon", lid: 0.62, mouth: "smirk", brows: { ang: -0.42, height: -0.02 }, eyesY: 0.03 },
  smug: { eyes: "moon", lid: 0.45, mouth: "smirk", brows: { ang: -0.08, height: 0 }, eyesY: 0.03 },
};

const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
export interface PoseSpec {
  x: number; z: number; turn: number;
  /** hips height in D units (world y = hipsY * 0.5) */
  hipsY: number;
  handR: V3; handL: V3; hipsDX?: number; hipsDZ?: number;
  headTurn?: number; tilt?: number; dy?: number; face: Face; breathePhase?: number;
  /** seated: feet forward; footY = ankle height in D, footFront in D */
  seated?: boolean; footY?: number; footFront?: number; footSide?: number;
  groundY?: number; // metres, standing ankle height
}
export function makePose(s: PoseSpec): Pose3 {
  const xD = s.x / D_SCALE, zD = s.z / D_SCALE;
  const breathe = Math.sin((s.breathePhase ?? 0) * 0.11) * 0.009;
  const hips: V3 = [xD + (s.hipsDX ?? 0), s.hipsY + breathe, zD + (s.hipsDZ ?? 0)];
  const foot = (side: 1 | -1) => {
    const base = s.seated
      ? local([xD, s.footY ?? 0.1, zD], s.turn, (s.footSide ?? 0.3) * side, 0, s.footFront ?? 0.66)
      : local([xD, ((s.groundY ?? 0) + 0.017) / D_SCALE, zD], s.turn, 0.26 * side, 0, 0);
    return { p: base as V3, heading: s.turn - 0.12 * side, toe: 0 };
  };
  return {
    hips, turn: s.turn, lean: [0, 0], bend: [0, 0], coat: 0,
    head: { turn: s.headTurn ?? s.turn, tilt: (s.tilt ?? 0) * 0.4, dy: s.dy ?? 0, faceY: FACE.faceY },
    footR: foot(1), footL: foot(-1),
    handR: local(hips, s.turn, ...s.handR), handL: local(hips, s.turn, ...s.handL),
    elbowPoleR: dl(s.turn, 0.85, -0.35, -0.45), elbowPoleL: dl(s.turn, -0.85, -0.35, -0.45),
    kneePoleR: dl(s.turn, 0.14, -0.05, 1), kneePoleL: dl(s.turn, -0.14, -0.05, 1),
    face: s.face,
  };
}
const spring = (F: number, at: number, amp: number, freq = 0.5, decay = 15) =>
  F < at ? 0 : amp * Math.exp(-(F - at) / decay) * Math.sin((F - at) * freq);
const antic = (F: number, at: number, amp: number, width = 8) =>
  amp * Math.exp(-Math.pow(F - at, 2) / (2 * width * width));
const micro = (f: number, ph: number): V3 =>
  [0.03 * Math.sin(f * 0.17 + ph), 0.04 * Math.sin(f * 0.21 + ph), 0.025 * Math.sin(f * 0.13 + ph)];

// ---------- Pak Kopi: melambai shot 1, idle hidup sesudahnya ----------
export const PAK_POS = { x: 1.55, z: 2.02 };
export function pakKopiPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const wave = seg(f, 6, 22) * (1 - seg(f, 78, 104)); // lambai shot 1
  const wob = Math.sin(f * 0.55) * wave;
  const m = micro(f, 1);
  return makePose({
    x: PAK_POS.x + 0.03 * Math.sin(f * 0.07), z: PAK_POS.z,
    turn: Math.PI + 0.14 * Math.sin(f * 0.06) + 0.1 * wave,
    hipsY: 1.34 + 0.022 * Math.abs(Math.sin(f * 0.28)) * (0.4 + wave) - antic(f, 22, 0.03, 6),
    hipsDX: 0.025 * Math.sin(f * 0.09),
    // tangan kanan melambai tinggi, kiri memegang lap di pinggang
    handR: [0.55 + 0.35 * wave + 0.3 * wob + m[0], 0.28 + 1.18 * wave + 0.1 * Math.cos(f * 0.55) * wave + m[1], 0.42 + 0.18 * wave + m[2]],
    handL: [-0.52 + m[0], 0.12 + 0.08 * Math.sin(f * 0.19) + m[1], 0.48 + m[2]],
    headTurn: Math.PI + 0.18 * Math.sin(f * 0.08) + 0.12 * wob,
    tilt: 0.1 * Math.sin(f * 0.16) + 0.08 * wob,
    dy: 0.02 * Math.sin(f * 0.24) * (0.5 + wave),
    face: { ...(wave > 0.4 ? FACES.happy : FACES.smile), blink: blinkAt(f, [40, 170, 320, 470]) },
    breathePhase: f, groundY: 0.12,
  });
}
export const pakSquash = (F: number) => clampRange(
  1 + 0.028 * Math.sin(F * 0.3) * seg(F, 6, 22) * (1 - seg(F, 78, 104))
  + spring(F, 104, -0.035, 0.5, 14) + 0.011 * Math.sin(F * 0.11), 0.9, 1.1);

// ---------- Bang Ojol: bangku warung (shot 1-4) lalu motor (shot 5) ----------
export const OJOL_BENCH = { x: 0.32, z: 2.08 };
export const OJOL_MOTOR = { x: -1.35, z: 1.42 };
export function ojolPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const m = micro(f, 3);
  if (f >= SHOT_BOUNDS[4]) {
    // duduk menempel jok motor, tangan di stang, gas dinyalakan ~frame 512
    const start = seg(f, 506, 522);
    const vib = start * 0.012 * Math.sin(f * 1.7);
    const lean = seg(f, 530, 575);
    return makePose({
      x: OJOL_MOTOR.x, z: OJOL_MOTOR.z - 0.1 * lean,
      turn: Math.PI, hipsY: 1.26 + vib - antic(f, 512, 0.035, 6) + spring(f, 522, 0.03, 0.55, 13),
      hipsDZ: 0.05 * lean,
      handR: [0.58 + m[0] * 0.4, 0.52 + vib * 2 + 0.05 * Math.sin(f * 0.9) * start, 0.78],
      handL: [-0.58 + m[0] * 0.4, 0.52 + vib * 2, 0.78],
      headTurn: Math.PI + 0.22 * Math.sin(f * 0.07) * (1 - lean),
      tilt: 0.05 * Math.sin(f * 0.2), dy: -0.02 * lean,
      face: { ...faceChange(FACES.watch, FACES.smug, seg(f, 520, 548)), blink: blinkAt(f, [500, 560]) },
      breathePhase: f, seated: true, footY: 0.62, footFront: 0.52, footSide: 0.42,
    });
  }
  // bangku: menyeruput kopi shot 2, menonton bus shot 3-4
  const sipK = splineAt([88, 128, 158, 196, 228, 251], [0, 0.15, 1, 1, 0.25, 0], f, 0.85);
  const lookSky = seg(f, 196, 222) * (1 - seg(f, 240, 262));
  const watchBus = seg(f, 258, 292);
  const headToBus = watchBus * clampRange((busX(f) + 1) / 6, -0.2, 1) * 0.85;
  return makePose({
    x: OJOL_BENCH.x + 0.02 * Math.sin(f * 0.06), z: OJOL_BENCH.z,
    turn: Math.PI - 0.55 + 0.1 * Math.sin(f * 0.05) + 0.3 * watchBus,
    hipsY: 0.95 + 0.014 * Math.sin(f * 0.23) - antic(f, 158, 0.025, 7) + spring(f, 228, 0.025, 0.5, 13),
    hipsDX: 0.02 * Math.sin(f * 0.08),
    // tangan kanan membawa gelas ke mulut saat menyeruput
    handR: [0.5 - 0.34 * sipK + m[0], 0.18 + 0.62 * sipK + m[1], 0.55 - 0.12 * sipK + m[2]],
    handL: [-0.5 + m[0], 0.1 + 0.05 * Math.sin(f * 0.18 + 1) + m[1], 0.5 + m[2]],
    headTurn: Math.PI - 0.3 * lookSky + headToBus + 0.06 * Math.sin(f * 0.09),
    tilt: 0.06 * Math.sin(f * 0.15) - 0.1 * sipK,
    dy: 0.045 * lookSky - 0.03 * sipK,
    face: { ...faceChange(faceChange(FACES.smile, FACES.sip, sipK), FACES.lookUp, lookSky),
      ...(watchBus > 0.5 ? FACES.watch : {}), blink: blinkAt(f, [60, 150, 300, 430]) },
    breathePhase: f + 40, seated: true, footY: 0.28, footFront: 0.66, footSide: 0.3,
  });
}
export const ojolSquash = (F: number) => clampRange(
  1 + 0.02 * Math.sin(F * 0.26 + 1) + spring(F, 228, -0.03, 0.5, 13)
  + spring(F, 522, -0.045, 0.55, 13) + 0.01 * Math.sin(F * 0.11 + 2), 0.9, 1.1);
// posisi gelas kopi di tangan kanan Bang Ojol (dunia, meter) untuk prop
export function cupPos(F: number): [number, number, number] {
  const f = clampRange(F, 0, FRAMES - 1);
  const sipK = splineAt([88, 128, 158, 196, 228, 251], [0, 0.15, 1, 1, 0.25, 0], f, 0.85);
  // hips dunia y=0.49; tangan kanan relatif (lihat ojolPose) -> dunia
  const hx = OJOL_BENCH.x + (0.5 - 0.34 * sipK) * D_SCALE;
  const hy = 0.475 + (0.18 + 0.62 * sipK) * D_SCALE;
  const hz = OJOL_BENCH.z - (0.55 - 0.12 * sipK) * D_SCALE;
  return [hx, hy, hz];
}

// ---------- Sopir bus: di jendela depan, galak menyipit shot 4 ----------
export function sopirPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const galak = seg(f, 402, 430);
  const shake = galak * 0.09 * Math.sin(f * 0.62) * (1 - seg(f, 462, 486));
  const m = micro(f, 5);
  return makePose({
    x: busX(f) + DRIVER_DX, z: BUS_Z - 0.3,
    turn: Math.PI / 2 - 0.55 * galak, // badan searah bus, menoleh ke kamera
    hipsY: 1.32 + 0.016 * Math.sin(f * 0.34) + 0.01 * Math.sin(f * 0.9),
    handR: [0.42 + m[0] * 0.5, 0.34 + m[1] * 0.5, 0.72],
    handL: [-0.42 + m[0] * 0.5, 0.34 + m[1] * 0.5, 0.72],
    headTurn: Math.PI / 2 + (Math.PI / 2) * galak + shake,
    tilt: 0.08 * Math.sin(f * 0.2) + 0.1 * galak,
    dy: -0.025 * galak,
    face: { ...faceChange(FACES.watch, FACES.galak, galak), blink: blinkAt(f, [330, 470]) },
    breathePhase: f + 80, seated: true, footY: 0.55, footFront: 0.6, footSide: 0.3,
  });
}
export const sopirSquash = (F: number) => clampRange(
  1 + 0.018 * Math.sin(F * 0.34 + 2) + spring(F, 430, -0.035, 0.52, 13), 0.9, 1.1);
