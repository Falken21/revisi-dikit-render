// Yang Paling Lucu · acting Gen3D: spline menyambung, antisipasi, overshoot,
// squash, dinamika sekunder. Raka tertawa -> mendadak datar (0-3 dtk),
// lalu melucu lagi; teman tertawa fase tidak seragam mengelilinginya.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange, mix, mix3, stepWalk, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ANKLE_D, D_SCALE, FACE, FRAMES, clampRange, seg, splineAt } from "./layout";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string }
export const RAKA: CastMember = { id: "raka", pants: "#2e3a46", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#26221f", theta: 0.72 },
    clothes: [{ t: "plain", color: "#0e9a8b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#0b6e63" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.34, color: "#f4f1e6" }] } };
export const DIMAS: CastMember = { id: "dimas", pants: "#4a3421", shoes: "#3a2417",
  style: { ...BASE, width: 1.1, hat: null, hair: { color: "#6e5a44", theta: 0.85 }, mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#e07b1e" }, { t: "panel", s0: 0.4, s1: 1.1, a: 0.4, color: "#f7ead2" },
      { t: "band", s0: 0.3, s1: 0.42, color: "#8a4a12" }] } };
export const BIMA: CastMember = { id: "bima", pants: "#37415c", shoes: "#e8e4da",
  style: { ...BASE, hat: null, hair: { color: "#3a2a1c", theta: 0.62, spikes: 6, tufts: 2 },
    clothes: [{ t: "plain", color: "#2f62c9" }, { t: "band", s0: 0.3, s1: 0.44, color: "#1d4488" },
      { t: "panel", s0: 0.52, s1: 1.0, a: 0.3, color: "#dbe8fb" }] } };
export const SINTA: CastMember = { id: "sinta", pants: "#43304a", shoes: "#5d1636",
  style: { ...BASE, hat: null, hair: { color: "#33241c", theta: 0.8, fall: { phi: 0.7, width: 0.34, length: 0.5 } },
    ponytail: { color: "#33241c", band: "#f2b92e", az: -2.5, length: 0.52 }, earring: { side: 1, color: "#f2b92e" },
    clothes: [{ t: "plain", color: "#c2337b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#8f1f57" },
      { t: "panel", s0: 0.56, s1: 1.04, a: 0.3, color: "#ffd9ec" }] } };
export const TIO: CastMember = { id: "tio", pants: "#31402e", shoes: "#e8e4da",
  style: { ...BASE, hat: null, hair: { color: "#1e1a16", theta: 0.66, spikes: 4, tufts: 3 },
    clothes: [{ t: "plain", color: "#d9a441" }, { t: "band", s0: 0.3, s1: 0.44, color: "#9a6e1e" },
      { t: "panel", s0: 0.52, s1: 1.0, a: 0.3, color: "#fdf3d8" }] } };
export const CAST: Record<string, CastMember> = { raka: RAKA, dimas: DIMAS, bima: BIMA, sinta: SINTA, tio: TIO };

export const FACES: Record<string, Face> = {
  neutral: { eyes: "O", mouth: "smile", eyesY: 0.02 },
  flat: { eyes: "moon", lid: 0.45, mouth: "line", brows: { ang: -0.06, height: 0 }, eyesY: 0.03 },
  happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.85, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 },
  laughBig: { eyes: "arc", mouth: "laugh", mouthOpen: 1, brows: { ang: 0.22, height: 0.08 }, eyesY: 0.01 },
  smug: { eyes: "moon", lid: 0.5, mouth: "smirk", brows: { ang: -0.1, height: 0 }, eyesY: 0.03 },
};

const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
export interface PoseSpec {
  x: number; z: number; turn: number; hipsY?: number;
  handR: V3; handL: V3; hipsDX?: number; hipsDZ?: number;
  headTurn?: number; tilt?: number; dy?: number; face: Face; breathePhase?: number; seated?: boolean;
}
export function makePose(s: PoseSpec): Pose3 {
  const xD = s.x / D_SCALE, zD = s.z / D_SCALE;
  const breathe = Math.sin((s.breathePhase ?? 0) * 0.11) * 0.009;
  const hips: V3 = [xD + (s.hipsDX ?? 0), (s.hipsY ?? 1.1) + breathe, zD + (s.hipsDZ ?? 0)];
  const foot = (side: 1 | -1) => {
    const base = s.seated
      ? local([xD, 0.1, zD], s.turn, 0.3 * side, 0, 0.66)
      : local([xD, ANKLE_D, zD], s.turn, 0.26 * side, 0, 0);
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

// Raka spline keys: tertawa besar -> datar -> melucu lagi (gestur punchline)
const KF = [0, 28, 52, 68, 92, 130, 185, 240, 292, 330, 359];
const K = {
  x:     [0, 0.04, -0.03, 0, 0.02, -0.08, 0.1, -0.06, 0.08, 0.02, 0],
  hipsY: [1.1, 1.16, 1.08, 1.05, 1.07, 1.13, 1.09, 1.15, 1.1, 1.14, 1.1],
  turn:  [3.0, 3.15, 2.9, 3.05, 3.1, 2.75, 3.3, 2.8, 3.25, 3.05, 3.1],
  head:  [3.1, 3.3, 2.85, 3.1, 3.15, 2.8, 3.35, 2.85, 3.3, 3.1, 3.15],
  hrx:   [0.55, 0.9, 0.6, 0.45, 0.5, 0.95, 0.55, 0.9, 0.6, 0.85, 0.6],
  hry:   [0.35, 0.85, 0.4, 0.05, 0.15, 0.8, 0.35, 0.9, 0.4, 0.75, 0.45],
  hrz:   [0.4, 0.5, 0.42, 0.3, 0.35, 0.55, 0.42, 0.55, 0.45, 0.5, 0.45],
  hlx:   [-0.55, -0.85, -0.6, -0.45, -0.5, -0.55, -0.95, -0.55, -0.9, -0.6, -0.6],
  hly:   [0.35, 0.8, 0.38, 0.02, 0.12, 0.4, 0.85, 0.35, 0.8, 0.45, 0.45],
  hlz:   [0.4, 0.48, 0.4, 0.3, 0.35, 0.45, 0.55, 0.42, 0.5, 0.45, 0.45],
  tilt:  [0.05, 0.16, -0.1, 0, 0.03, -0.14, 0.15, -0.12, 0.13, 0.05, 0.04],
};
const sp = (vals: number[], F: number, tension = 0.88) => splineAt(KF, vals, F, tension);
export const rakaSquash = (F: number) => clampRange(1
  + 0.03 * Math.sin(F * 0.42) * (1 - seg(F, 52, 68))          // laugh bounce
  - antic(F, 68, 0.04, 7) + spring(F, 92, -0.04, 0.5, 14)     // flat settle
  + 0.025 * Math.sin(F * 0.38 + 1) * seg(F, 110, 150)         // joke bounce back
  + spring(F, 292, -0.05, 0.5, 15) + 0.012 * Math.sin(F * 0.11), 0.88, 1.12);
export const rakaHairLag = (F: number) => clampRange(
  0.18 * Math.sin(F * 0.3) * (1 - seg(F, 52, 68)) + 0.14 * Math.sin(F * 0.27 + 2) * seg(F, 110, 150), -0.3, 0.3);

function rakaFace(F: number): Face {
  let face = faceChange(FACES.laughBig, FACES.flat, seg(F, 54, 70));   // mendadak datar
  face = faceChange(face, FACES.happy, seg(F, 112, 140));              // melucu lagi
  face = faceChange(face, FACES.laughBig, seg(F, 268, 292));           // punchline
  return { ...face, blink: Math.max(blinkAt(F, [36, 160, 250, 335]), face.blink ?? 0) };
}
export function rakaPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const laugh = (1 - seg(f, 52, 68)) + seg(f, 110, 150);
  const microR: V3 = [0.03 * Math.sin(f * 0.17 + 1), 0.04 * Math.sin(f * 0.21), 0.025 * Math.sin(f * 0.13 + 2)];
  const microL: V3 = [0.03 * Math.sin(f * 0.15 + 3), 0.04 * Math.sin(f * 0.19 + 1.4), 0.025 * Math.sin(f * 0.12)];
  const hs = spring(f, 92, 0.07, 0.5, 14) + spring(f, 292, 0.09, 0.48, 15);
  return makePose({
    x: sp(K.x, f, 0.92), z: 0.55, turn: sp(K.turn, f, 0.85),
    hipsY: sp(K.hipsY, f, 0.9) - antic(f, 68, 0.05, 7) + 0.018 * Math.sin(f * 0.42) * laugh,
    hipsDX: 0.03 * Math.sin(f * 0.09) * laugh + spring(f, 92, 0.025, 0.5, 14),
    hipsDZ: 0.018 * Math.sin(f * 0.07 + 1),
    handR: [sp(K.hrx, f, 0.8) + microR[0], sp(K.hry, f, 0.8) + microR[1] + hs, sp(K.hrz, f, 0.8) + microR[2]],
    handL: [sp(K.hlx, f, 0.8) + microL[0], sp(K.hly, f, 0.8) + microL[1] + hs * 0.85, sp(K.hlz, f, 0.8) + microL[2]],
    headTurn: sp(K.head, f, 0.85) + 0.04 * Math.sin(f * 0.11),
    tilt: sp(K.tilt, f, 0.85) + 0.05 * Math.sin(f * 0.34) * laugh,
    dy: 0.02 * Math.sin(f * 0.3) * laugh - 0.03 * seg(f, 54, 70) * (1 - seg(f, 110, 140)),
    face: rakaFace(f), breathePhase: f,
  });
}

export interface FriendCfg { cast: CastMember; x: number; z: number; turn: number; phase: number; freq: number; amp: number }
export const FRIENDS: FriendCfg[] = [
  { cast: DIMAS, x: -1.18, z: 0.32, turn: 2.65, phase: 0, freq: 0.21, amp: 1 },
  { cast: SINTA, x: 1.18, z: 0.36, turn: 3.45, phase: 2.1, freq: 0.24, amp: 0.9 },
  { cast: BIMA, x: -0.82, z: 1.28, turn: 2.8, phase: 4.0, freq: 0.19, amp: 0.8 },
  { cast: TIO, x: 0.88, z: 1.32, turn: 3.3, phase: 1.2, freq: 0.23, amp: 0.85 },
];
export const friendSquash = (F: number, c: FriendCfg) =>
  clampRange(1 + 0.035 * c.amp * Math.sin(F * c.freq + c.phase) + 0.012 * Math.sin(F * 0.11 + c.phase), 0.9, 1.1);
export function friendPose(F: number, c: FriendCfg): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const laugh = Math.sin(f * c.freq + c.phase);
  const laugh2 = Math.sin(f * c.freq * 0.83 + c.phase + 1.7);
  // friends laugh through; brief hush when Raka goes flat, then louder
  const energy = (0.75 + 0.25 * seg(f, 110, 160)) * (1 - 0.45 * seg(f, 54, 70) * (1 - seg(f, 95, 125)));
  return makePose({
    x: c.x + 0.03 * Math.sin(f * 0.08 + c.phase), z: c.z,
    turn: c.turn + 0.09 * Math.sin(f * 0.09 + c.phase),
    hipsY: 1.1 + 0.035 * c.amp * energy * Math.abs(laugh) - antic(f, 292, 0.03, 8),
    hipsDX: 0.035 * Math.sin(f * c.freq * 0.5 + c.phase) * energy,
    hipsDZ: 0.02 * Math.sin(f * 0.07 + c.phase),
    handR: [0.55 + 0.3 * laugh2 * energy, 0.35 + 0.42 * Math.max(0, laugh) * energy, 0.45],
    handL: [-0.55 - 0.28 * laugh * energy, 0.35 + 0.4 * Math.max(0, laugh2) * energy, 0.45],
    headTurn: c.turn + 0.12 * Math.sin(f * 0.1 + c.phase),
    tilt: 0.14 * laugh * energy,
    dy: 0.025 * laugh * energy,
    face: { ...(energy > 0.55 ? FACES.laughBig : FACES.happy),
      blink: blinkAt(f, [40 + c.phase * 20, 170 + c.phase * 15, 300]) },
    breathePhase: f + c.phase * 30,
  });
}
export { mix };

// ===== Bagian 2: SEMUA DUDUK menempel kursi, tertawa sambil duduk =====
const KF2 = [0, 60, 105, 160, 215, 265, 330, 400, 455, 520, 599];
const K2 = {
  hipsY: [0.75, 0.79, 0.74, 0.73, 0.75, 0.74, 0.73, 0.73, 0.8, 0.76, 0.74],
  turn:  [3.05, 3.2, 3.08, 3.12, 3.0, 3.15, 2.95, 2.98, 2.4, 3.02, 3.1],
  head:  [3.1, 3.3, 3.1, 3.12, 3.0, 3.18, 2.9, 2.98, 2.34, 3.06, 3.12],
  hrx:   [0.58, 0.7, 0.42, 0.34, 0.32, 0.62, 0.48, 0.46, 0.72, 0.6, 0.56],
  hry:   [0.28, 0.42, 0.22, 0.18, 0.28, 0.38, 0.12, 0.1, 0.48, 0.32, 0.26],
  hrz:   [0.5, 0.55, 0.72, 0.74, 0.6, 0.55, 0.5, 0.5, 0.55, 0.52, 0.5],
  hlx:   [-0.58, -0.7, -0.5, -0.34, -0.32, -0.64, -0.5, -0.48, -0.72, -0.6, -0.56],
  hly:   [0.28, 0.4, 0.2, 0.18, 0.3, 0.37, 0.12, 0.1, 0.46, 0.32, 0.26],
  hlz:   [0.5, 0.55, 0.62, 0.62, 0.56, 0.55, 0.5, 0.5, 0.55, 0.52, 0.5],
  tilt:  [0.04, 0.09, 0.02, 0, -0.04, 0.05, -0.02, 0, 0.1, 0.04, 0.02],
  dy:    [0, 0.02, -0.05, -0.09, -0.09, -0.02, -0.04, -0.04, 0.03, 0, 0],
};
const sp2 = (vals: number[], F: number, t = 0.88) => splineAt(KF2, vals, F, t);
export const rakaSquash2 = (F: number) => clampRange(1
  + 0.016 * Math.sin(F * 0.24) * (1 - seg(F, 80, 120))
  - 0.014 * seg(F, 120, 180) * (1 - seg(F, 240, 300))
  + 0.018 * Math.sin(F * 0.26 + 1) * seg(F, 445, 480) * (1 - seg(F, 540, 590))
  + spring(F, 455, -0.025, 0.42, 16), 0.92, 1.08);
export const rakaHairLag2 = (F: number) => clampRange(
  0.09 * Math.sin(F * 0.2) * (1 - seg(F, 80, 120)) + 0.1 * Math.sin(F * 0.22 + 2) * seg(F, 445, 485), -0.2, 0.2);
function rakaFace2(F: number): Face {
  let face = faceChange(FACES.laughBig, FACES.flat, seg(F, 92, 125));       // lihat HP
  face = faceChange(face, FACES.smug, seg(F, 258, 288));                    // senyum dipaksa
  face = faceChange(face, FACES.flat, seg(F, 305, 350));                    // diam, telat
  face = faceChange(face, FACES.laughBig, seg(F, 428, 452));                // menengok ke Tio, tertawa lagi
  face = faceChange(face, FACES.happy, seg(F, 482, 505));
  const laughAmt = (1 - seg(F, 80, 120)) + seg(F, 435, 465) * (1 - seg(F, 530, 575));
  return { ...face, mouthOpen: face.mouth === "laugh"
      ? 0.62 + 0.38 * (0.5 + 0.5 * Math.sin(F * 0.26 + 0.6)) * Math.min(1, laughAmt) : face.mouthOpen,
    blink: Math.max(blinkAt(F, [50, 190, 360, 500]), face.blink ?? 0) };
}
export function rakaPose2(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const laugh = (1 - seg(f, 80, 120)) + seg(f, 445, 480) * (1 - seg(f, 545, 590));
  const micro = (ph: number): V3 => [0.03 * Math.sin(f * 0.17 + ph), 0.04 * Math.sin(f * 0.21 + ph), 0.025 * Math.sin(f * 0.13 + ph)];
  const mR = micro(1), mL = micro(3);
  return makePose({
    x: 0.03 * Math.sin(f * 0.07), z: 0.55, turn: sp2(K2.turn, f, 0.85), seated: true,
    hipsY: sp2(K2.hipsY, f, 0.9) + 0.008 * Math.sin(f * 0.26) * laugh + 0.004 * Math.sin(f * 0.52 + 1) * laugh,
    hipsDX: 0.025 * Math.sin(f * 0.09) * laugh + 0.12 * seg(f, 398, 435) * (1 - seg(f, 472, 505)), hipsDZ: 0.014 * Math.sin(f * 0.07 + 1),
    handR: [sp2(K2.hrx, f, 0.8) + mR[0], sp2(K2.hry, f, 0.8) + mR[1], sp2(K2.hrz, f, 0.8) + mR[2]],
    handL: [sp2(K2.hlx, f, 0.8) + mL[0], sp2(K2.hly, f, 0.8) + mL[1], sp2(K2.hlz, f, 0.8) + mL[2]],
    headTurn: sp2(K2.head, f, 0.85) + 0.035 * Math.sin(f * 0.11),
    tilt: sp2(K2.tilt, f, 0.85) + 0.035 * Math.sin(f * 0.23) * laugh,
    dy: sp2(K2.dy, f, 0.85), face: rakaFace2(f), breathePhase: f,
  });
}
export const friendSquash2 = (F: number, c: FriendCfg) =>
  clampRange(1 + 0.016 * c.amp * Math.sin(F * c.freq + c.phase) + 0.006 * Math.sin(F * 0.09 + c.phase), 0.94, 1.06);
export function friendPose2(F: number, c: FriendCfg): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const laugh = Math.sin(f * c.freq + c.phase), laugh2 = Math.sin(f * c.freq * 0.83 + c.phase + 1.7);
  const joke = seg(f, 332, 382) * (1 - seg(f, 448, 488));       // Tio bercanda, balon kata pop
  const energy = 0.8 + 0.35 * joke + 0.25 * seg(f, 430, 470);
  const point = c.cast.id === "tio" ? joke : joke * 0.35;
  const speaking = c.cast.id === "tio" && f >= 382 && f <= 442;
  return makePose({
    x: c.x + 0.025 * Math.sin(f * 0.08 + c.phase), z: c.z, seated: true,
    turn: c.turn + 0.09 * Math.sin(f * 0.09 + c.phase) + (c.x < 0 ? 0.22 : -0.22) * joke,
    hipsY: 0.74 + 0.011 * c.amp * energy * (0.5 + 0.5 * laugh) + 0.004 * Math.sin(f * 0.5 + c.phase) * energy,
    hipsDX: 0.02 * Math.sin(f * c.freq * 0.6 + c.phase) * energy,
    hipsDZ: 0.01 * Math.sin(f * 0.06 + c.phase),
    handR: [0.54 + 0.11 * laugh2 * energy + 0.32 * point, 0.26 + 0.15 * Math.max(0, laugh) * energy + 0.26 * point, 0.54 + 0.28 * point],
    handL: [-0.54 - 0.1 * laugh * energy, 0.26 + 0.14 * Math.max(0, laugh2) * energy, 0.54],
    headTurn: c.turn + 0.07 * Math.sin(f * 0.08 + c.phase) + (c.x < 0 ? 0.3 : -0.3) * joke,
    tilt: 0.07 * laugh * energy, dy: 0.012 * laugh * energy,
    face: { ...(speaking ? (Math.sin(f * 0.85) > 0 ? FACES.happy : FACES.smug)
        : joke > 0.5 && c.cast.id === "tio" ? FACES.smug
        : { ...FACES.laughBig, mouthOpen: 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(f * c.freq + c.phase + 0.5)) }),
      blink: blinkAt(f, [60 + c.phase * 20, 260 + c.phase * 15, 470]) },
    breathePhase: f + c.phase * 30,
  });
}

// ===== Bagian 3: senyum dipaksa melucu lagi -> teman pulang -> kamar gelap =====
const KF3 = [0, 45, 85, 130, 180, 225, 270, 330, 400, 479];
const K3 = {
  hipsY: [0.74, 0.76, 0.8, 0.78, 0.76, 0.74, 0.73, 0.73, 0.74, 0.73],
  turn:  [3.05, 3.0, 3.25, 2.85, 3.2, 3.08, 3.12, 3.14, 3.05, 3.12],
  head:  [3.0, 2.95, 3.35, 2.8, 3.3, 3.1, 3.12, 3.0, 2.95, 3.08],
  hrx:   [0.5, 0.62, 0.95, 0.7, 0.9, 0.6, 0.48, 0.42, 0.45, 0.44],
  hry:   [0.18, 0.3, 0.85, 0.45, 0.8, 0.35, 0.16, 0.1, 0.12, 0.1],
  hrz:   [0.52, 0.55, 0.6, 0.58, 0.6, 0.55, 0.52, 0.55, 0.56, 0.55],
  hlx:   [-0.5, -0.6, -0.85, -0.65, -0.8, -0.58, -0.48, -0.42, -0.45, -0.44],
  hly:   [0.18, 0.28, 0.7, 0.4, 0.65, 0.32, 0.16, 0.1, 0.12, 0.1],
  hlz:   [0.52, 0.55, 0.6, 0.58, 0.6, 0.55, 0.52, 0.55, 0.56, 0.55],
  tilt:  [0, 0.05, 0.13, -0.1, 0.11, 0.03, 0, -0.04, -0.03, 0],
  dy:    [-0.04, -0.02, 0.03, 0.02, 0.02, -0.02, -0.07, -0.11, -0.09, -0.1],
};
const sp3 = (vals: number[], F: number, t = 0.88) => splineAt(KF3, vals, F, t);
export const rakaSquash3 = (F: number) => clampRange(1
  + 0.018 * Math.sin(F * 0.27) * seg(F, 55, 95) * (1 - seg(F, 190, 240))
  - 0.012 * seg(F, 240, 300) + 0.005 * Math.sin(F * 0.09), 0.93, 1.07);
export const rakaHairLag3 = (F: number) => clampRange(
  0.1 * Math.sin(F * 0.24) * seg(F, 55, 95) * (1 - seg(F, 190, 250)), -0.2, 0.2);
function rakaFace3(F: number): Face {
  let face = faceChange(FACES.flat, FACES.smug, seg(F, 18, 48));       // senyum dipaksa
  face = faceChange(face, FACES.laughBig, seg(F, 62, 100));             // melucu lagi
  face = faceChange(face, FACES.happy, seg(F, 175, 215));
  face = faceChange(face, FACES.flat, seg(F, 228, 278));                // senyum memudar, sendiri
  const laughAmt = seg(F, 62, 100) * (1 - seg(F, 185, 235));
  return { ...face, mouthOpen: face.mouth === "laugh"
      ? 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(F * 0.27 + 0.6)) * laughAmt : face.mouthOpen,
    blink: Math.max(blinkAt(F, [40, 150, 300, 420]), face.blink ?? 0) };
}
const dl3 = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
const mixPose3 = (a: Pose3, b: Pose3, t: number): Pose3 => ({
  hips: mix3(a.hips, b.hips, t), turn: mix(a.turn, b.turn, t), lean: [0, 0], bend: [0, 0], coat: 0,
  head: { turn: mix(a.head?.turn ?? a.turn, b.head?.turn ?? b.turn, t),
    tilt: mix(a.head?.tilt ?? 0, b.head?.tilt ?? 0, t), dy: mix(a.head?.dy ?? 0, b.head?.dy ?? 0, t), faceY: FACE.faceY },
  footR: { p: mix3(a.footR.p, b.footR.p, t), heading: mix(a.footR.heading, b.footR.heading, t), toe: 0 },
  footL: { p: mix3(a.footL.p, b.footL.p, t), heading: mix(a.footL.heading, b.footL.heading, t), toe: 0 },
  handR: mix3(a.handR, b.handR, t), handL: mix3(a.handL, b.handL, t),
  elbowPoleR: dl3(mix(a.turn, b.turn, t), 0.85, -0.35, -0.45), elbowPoleL: dl3(mix(a.turn, b.turn, t), -0.85, -0.35, -0.45),
  kneePoleR: dl3(mix(a.turn, b.turn, t), 0.14, -0.05, 1), kneePoleL: dl3(mix(a.turn, b.turn, t), -0.14, -0.05, 1),
  face: t < 0.5 ? a.face : b.face,
});
// Masuk rumah: pintu belakang-kanan (dunia 2.5, 2.62) -> depan sofa (0.3, 0.42).
// Koordinat pose = D (dunia / D_SCALE). Kaki menapak planted via stepWalk.
const HOME_WALK: StepPlan = { f0: 292, origin: [2.5 / D_SCALE, 2.62 / D_SCALE],
  heading: Math.atan2((0.3 - 2.5) / D_SCALE, (0.42 - 2.62) / D_SCALE),
  L: 0.82, width: 0.17, steps: 8, height: 1.08, drop: 0.09 };
export function rakaPose3(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const laugh = seg(f, 55, 95) * (1 - seg(f, 190, 240));
  const micro = (ph: number): V3 => [0.028 * Math.sin(f * 0.17 + ph), 0.038 * Math.sin(f * 0.21 + ph), 0.022 * Math.sin(f * 0.13 + ph)];
  const mR = micro(1), mL = micro(3);
  const wave = seg(f, 205, 225) * (1 - seg(f, 248, 270));               // melambai teman pulang
  const cafeSeated = makePose({
    x: 0.025 * Math.sin(f * 0.07), z: 0.55, turn: sp3(K3.turn, f, 0.85), seated: true,
    hipsY: sp3(K3.hipsY, f, 0.9) + 0.009 * Math.sin(f * 0.27) * laugh,
    hipsDX: 0.022 * Math.sin(f * 0.09) * laugh, hipsDZ: 0.013 * Math.sin(f * 0.07 + 1),
    handR: [sp3(K3.hrx, f, 0.8) + mR[0] + 0.25 * wave, sp3(K3.hry, f, 0.8) + mR[1] + 0.55 * wave + 0.12 * Math.sin(f * 0.55) * wave, sp3(K3.hrz, f, 0.8) + mR[2]],
    handL: [sp3(K3.hlx, f, 0.8) + mL[0], sp3(K3.hly, f, 0.8) + mL[1], sp3(K3.hlz, f, 0.8) + mL[2]],
    headTurn: sp3(K3.head, f, 0.85) + 0.03 * Math.sin(f * 0.1),
    tilt: sp3(K3.tilt, f, 0.85) + 0.04 * Math.sin(f * 0.25) * laugh,
    dy: sp3(K3.dy, f, 0.85), face: rakaFace3(f), breathePhase: f,
  });
  if (f < 238) return cafeSeated;
  // berdiri dari kursi kafe, melangkah maju selagi drone naik aerial
  const standing = makePose({
    x: 0, z: 0.2, turn: 3.1, seated: false, hipsY: 1.1,
    handR: [0.72, 0.55 + 0.14 * Math.sin(f * 0.55) * wave, 0.4], handL: [-0.52, -0.05, 0.32],
    headTurn: 3.05, tilt: 0.02, dy: -0.05, face: rakaFace3(f), breathePhase: f,
  });
  if (f < 292) return mixPose3(cafeSeated, standing, seg(f, 238, 264));
  // masuk rumah: jalan menapak dari pintu ke sofa, tangan berayun lelah
  const w = stepWalk(HOME_WALK, f);
  const wTurn = HOME_WALK.heading;
  const swing = 0.3 * w.forwardR;
  const walking: Pose3 = { hips: w.hips, turn: wTurn, lean: [0, 0], bend: [0, 0], coat: 0,
    head: { turn: wTurn + 0.35, tilt: -0.03, dy: -0.09, faceY: FACE.faceY },
    footR: w.footR, footL: w.footL,
    handR: local(w.hips, wTurn, 0.54, -0.12, 0.3 - swing),
    handL: local(w.hips, wTurn, -0.54, -0.12, 0.3 + swing),
    elbowPoleR: dl3(wTurn, 0.85, -0.35, -0.45), elbowPoleL: dl3(wTurn, -0.85, -0.35, -0.45),
    kneePoleR: dl3(wTurn, 0.14, -0.05, 1), kneePoleL: dl3(wTurn, -0.14, -0.05, 1),
    face: { ...FACES.flat, blink: blinkAt(f, [320, 372]) } };
  if (f < 378) return walking;
  // duduk di SOFA (bukan kursi): pinggul di bantalan sofa, paha ke depan,
  // kaki menapak lantai, tangan di pangkuan/sandaran, badan mengendap
  const settleBounce = spring(f, 404, -0.03, 0.45, 14);
  const sofa = makePose({
    x: 0, z: 0.95, turn: Math.PI + 0.04 * Math.sin(f * 0.05), seated: true,
    hipsY: 0.8 + settleBounce + 0.005 * Math.sin(f * 0.09),
    hipsDX: 0.012 * Math.sin(f * 0.06), hipsDZ: 0,
    handR: [0.62, 0.02, 0.42], handL: [-0.5, 0.08, 0.58],
    headTurn: Math.PI + 0.05 * Math.sin(f * 0.07), tilt: -0.03 + 0.02 * Math.sin(f * 0.08),
    dy: -0.1, face: { ...FACES.flat, blink: blinkAt(f, [420, 462]) }, breathePhase: f,
  });
  return mixPose3(walking, sofa, seg(f, 378, 406));
}
// Revisi Falken: teman TIDAK berjalan pulang aneh keluar frame. Mereka tetap
// duduk melambai, lalu memudar dalam transisi orbit-whip + redup cahaya;
// Raka menetap duduk di kursi kamar gelap.
const WAVE_AT: Record<string, number> = { dimas: 200, sinta: 210, bima: 220, tio: 230 };
export const friendSquash3 = (F: number, c: FriendCfg) =>
  clampRange(1 + 0.016 * c.amp * Math.sin(F * c.freq + c.phase) * (1 - seg(F, 215, 260)), 0.94, 1.06);
export const friendOpacity3 = (F: number) => (F < 292 ? 1 : 0); // hilang di titik tergelap transisi drone, bukan fade hantu
export function friendPose3(F: number, c: FriendCfg): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const laugh = Math.sin(f * c.freq + c.phase), laugh2 = Math.sin(f * c.freq * 0.83 + c.phase + 1.7);
  const energy = (0.55 + 0.65 * seg(f, 70, 120)) * (1 - 0.75 * seg(f, 195, 245));
  const wave = seg(f, WAVE_AT[c.cast.id], WAVE_AT[c.cast.id] + 14) * (1 - seg(f, 252, 272));
  const pose = makePose({
    x: c.x + 0.025 * Math.sin(f * 0.08 + c.phase), z: c.z, seated: true,
    turn: c.turn + 0.08 * Math.sin(f * 0.09 + c.phase),
    hipsY: 0.74 + 0.012 * c.amp * energy * (0.5 + 0.5 * laugh),
    hipsDX: 0.02 * Math.sin(f * c.freq * 0.6 + c.phase) * energy,
    hipsDZ: 0.01 * Math.sin(f * 0.06 + c.phase),
    handR: [0.54 + 0.11 * laugh2 * energy + 0.3 * wave, 0.26 + 0.15 * Math.max(0, laugh) * energy + 0.62 * wave + 0.13 * Math.sin(f * 0.55 + c.phase) * wave, 0.54],
    handL: [-0.54 - 0.1 * laugh * energy, 0.26 + 0.14 * Math.max(0, laugh2) * energy, 0.54],
    headTurn: c.turn + 0.07 * Math.sin(f * 0.08 + c.phase),
    tilt: 0.07 * laugh * energy, dy: 0.012 * laugh * energy,
    face: { ...(wave > 0.4 ? FACES.happy : { ...FACES.laughBig,
        mouthOpen: 0.6 + 0.4 * (0.5 + 0.5 * Math.sin(f * c.freq + c.phase + 0.5)) * Math.min(1, energy) }),
      blink: blinkAt(f, [60 + c.phase * 20, 240]) },
    breathePhase: f + c.phase * 30,
  });
  return pose;
}

// ===== Bagian 4: HP menyala -> baca pesan POV -> mata berkaca tersenyum =====
// HP di bantalan sofa samping kanan Raka, tengkurap gelap. Notif f48,
// diambil f78-118, dibaca lama, diturunkan ke pangkuan f232-262.
export const NOTIF_F = 48;
export function phoneState4(F: number) {
  const f = clampRange(F, 0, FRAMES - 1);
  const lift = seg(f, 78, 118), lower = seg(f, 232, 262);
  const arc = Math.sin(lift * Math.PI) * 0.16;
  const tremble = seg(f, 150, 190) * (1 - seg(f, 225, 255));
  const vib = f >= NOTIF_F && f < NOTIF_F + 14 ? Math.sin((f - NOTIF_F) * 2.4) * 0.006 * (1 - (f - NOTIF_F) / 14) : 0;
  const pos: [number, number, number] = [
    0.48 + (0.12 - 0.48) * lift + (0.10 - 0.12) * lower + vib + 0.004 * Math.sin(f * 0.5) * tremble,
    0.425 + (0.78 - 0.425) * lift + arc * (1 - lower) + (0.52 - 0.78) * lower + 0.006 * Math.sin(f * 0.23) * lift * (1 - lower),
    0.72 + (0.55 - 0.72) * lift + (0.52 - 0.55) * lower,
  ];
  // tengkurap (layar ke bawah, tampilan tidak muncul) -> dibalik menghadap
  // Raka saat kamera orbit ke samping/POV; overshoot kecil saat flip
  const flip = seg(f, 84, 122);
  const rot: [number, number, number] = [
    -Math.PI / 2 + (Math.PI / 2 - 0.42) * flip + 0.1 * Math.sin(flip * Math.PI) + 0.16 * lower,
    Math.PI * flip + 0.04 * Math.sin(f * 0.07) * lift,
    0.18 * (1 - flip) + 0.05 * Math.sin(f * 0.09) * lift * (1 - lower),
  ];
  return { pos, rot,
    screen: seg(f, 100, 128),                       // layar tampil hanya saat kamera menyoroti HP
    glow: seg(f, NOTIF_F, NOTIF_F + 6) * (1 - seg(f, 96, 130)) };
}
const KF4 = [0, 48, 78, 118, 170, 232, 262, 310, 359];
const K4 = {
  hrx: [0.62, 0.60, 0.92, 0.48, 0.47, 0.47, 0.34, 0.32, 0.32],
  hry: [0.02, 0.06, 0.10, 0.60, 0.61, 0.60, 0.34, 0.33, 0.32],
  hrz: [0.42, 0.44, 0.48, 0.72, 0.73, 0.73, 0.72, 0.70, 0.69],
  hlx: [-0.50, -0.50, -0.46, -0.28, -0.30, -0.30, -0.26, -0.27, -0.27],
  hly: [0.08, 0.08, 0.10, 0.48, 0.52, 0.51, 0.30, 0.29, 0.28],
  hlz: [0.58, 0.58, 0.56, 0.74, 0.76, 0.76, 0.70, 0.69, 0.68],
  head: [3.14, 3.10, 2.62, 3.02, 3.03, 3.03, 3.10, 3.13, 3.14],
  dy: [-0.10, -0.10, -0.08, -0.13, -0.13, -0.12, -0.04, 0.01, 0.02],
  tilt: [-0.03, -0.02, 0.05, -0.02, -0.015, -0.02, 0.02, 0.035, 0.04],
};
const sp4 = (vals: number[], F: number, t = 0.88) => splineAt(KF4, vals, F, t);
export const rakaSquash4 = (F: number) => clampRange(1
  + spring(F, NOTIF_F + 2, -0.028, 0.55, 12)          // kaget kecil notif
  - antic(F, 78, 0.02, 9) + spring(F, 122, -0.02, 0.45, 16)
  + 0.006 * Math.sin(F * 0.1) + 0.01 * Math.sin(F * 0.16) * seg(F, 245, 300), 0.94, 1.06);
export const rakaHairLag4 = (F: number) => clampRange(
  0.08 * Math.sin(F * 0.3) * seg(F, 60, 90) * (1 - seg(F, 140, 180))
  + 0.05 * Math.sin(F * 0.2 + 1) * seg(F, 240, 290), -0.2, 0.2);
// menahan tangis sambil tersenyum kecil: kelopak agak berat, alis dalam
// terangkat (sedih), senyum mungil — bukan wajah tertawa
const FACE_TEARY: Face = { eyes: "moon", lid: 0.34, mouth: "smile", mouthScale: 0.7,
  brows: { ang: 0.3, height: 0.09 }, eyesY: 0.035, teary: 1 };
function rakaFace4(F: number): Face {
  let face = faceChange(FACES.flat, { eyes: "O", mouth: "o", mouthOpen: 0.5, brows: { ang: 0.25, height: 0.08 }, eyesY: 0.02 }, seg(F, 50, 64));
  face = faceChange(face, FACES.flat, seg(F, 86, 112));            // fokus membaca
  face = faceChange(face, FACE_TEARY, seg(F, 238, 276));           // berkaca + senyum kecil
  // air mata lahir dari kelopak: genangan mulai terisi saat membaca pesan
  // (f205, kamera POV), penuh saat orbit balik ke depan; jejak pipi turun
  // pelan sesudahnya. Digambar di kanvas wajah — bukan tempelan di dunia.
  const teary = seg(F, 205, 288);
  const tearSlide = seg(F, 296, 350);
  // kedip menahan: dua kedip pelan, genangan tertekan kelopak tiap kedip
  const hold1 = F >= 284 && F <= 298 ? Math.sin((F - 284) / 14 * Math.PI) * 0.92 : 0;
  const hold2 = F >= 324 && F <= 336 ? Math.sin((F - 324) / 12 * Math.PI) * 0.78 : 0;
  return { ...face, teary, tearSlide, tearPhase: F * 0.09,
    blink: Math.max(blinkAt(F, [26, 140]), hold1, hold2, face.blink ?? 0) };
}
export function rakaPose4(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const micro = (ph: number): V3 => [0.02 * Math.sin(f * 0.15 + ph), 0.026 * Math.sin(f * 0.19 + ph), 0.016 * Math.sin(f * 0.12 + ph)];
  const mR = micro(1), mL = micro(3);
  const reach = seg(f, 52, 78) * (1 - seg(f, 100, 130));
  return makePose({
    x: 0, z: 0.95, turn: Math.PI + 0.035 * Math.sin(f * 0.045), seated: true,
    hipsY: 0.8 - antic(f, 78, 0.025, 10) + spring(f, 124, -0.015, 0.45, 16) + 0.005 * Math.sin(f * 0.09),
    hipsDX: 0.012 * Math.sin(f * 0.06) + 0.07 * reach, hipsDZ: 0.01 * Math.sin(f * 0.05 + 1),
    handR: [sp4(K4.hrx, f, 0.82) + mR[0], sp4(K4.hry, f, 0.82) + mR[1], sp4(K4.hrz, f, 0.82) + mR[2]],
    handL: [sp4(K4.hlx, f, 0.82) + mL[0], sp4(K4.hly, f, 0.82) + mL[1], sp4(K4.hlz, f, 0.82) + mL[2]],
    headTurn: sp4(K4.head, f, 0.85) + 0.025 * Math.sin(f * 0.08),
    tilt: sp4(K4.tilt, f, 0.85) + 0.015 * Math.sin(f * 0.1),
    dy: sp4(K4.dy, f, 0.85), face: rakaFace4(f), breathePhase: f,
  });
}
