// Stok Terbatas · acting: pure functions of frame. Card characters upright
// (lean/bend locked 0), feet planted or gaited by real travel speed, faces
// centred (faceY band), NO shirt sleeves (scene adds trousers+shoes only).
// Raka's Bagian 1 motion is a Catmull-Rom Hermite spline through keys with
// anticipation (wind-back before the stop / crouch before the panic jump /
// pull-back before the grab) and overshoot-settle after each accent.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange, mix, mix3 } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ANKLE_D, BOX_HOME, D_SCALE, FACE, FRAMES, GRAB_F, clampRange, seg, splineAt, type Shot } from "./layout";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string }
export const RAKA: CastMember = { id: "raka", pants: "#2e3a46", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#26221f", theta: 0.72 },
    clothes: [{ t: "plain", color: "#0e9a8b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#0b6e63" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.34, color: "#f4f1e6" }] } };
export const PENJUAL: CastMember = { id: "penjual", pants: "#4a3421", shoes: "#3a2417",
  style: { ...BASE, width: 1.1, hat: null, hair: { color: "#6e5a44", theta: 0.85 },
    mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#e07b1e" }, { t: "panel", s0: 0.4, s1: 1.1, a: 0.4, color: "#f7ead2" },
      { t: "band", s0: 0.3, s1: 0.42, color: "#8a4a12" }] } };
export const KARYAWAN: CastMember = { id: "karyawan", pants: "#37415c", shoes: "#e8e4da",
  style: { ...BASE, hat: null, hair: { color: "#3a2a1c", theta: 0.62, spikes: 6, tufts: 2 },
    clothes: [{ t: "plain", color: "#2f62c9" }, { t: "band", s0: 0.3, s1: 0.44, color: "#1d4488" },
      { t: "panel", s0: 0.52, s1: 1.0, a: 0.3, color: "#dbe8fb" }] } };
export const PEMBELI: CastMember = { id: "pembeli", pants: "#43304a", shoes: "#5d1636",
  style: { ...BASE, hat: null, hair: { color: "#33241c", theta: 0.8, fall: { phi: 0.7, width: 0.34, length: 0.5 } },
    ponytail: { color: "#33241c", band: "#f2b92e", az: -2.5, length: 0.52 },
    earring: { side: 1, color: "#f2b92e" },
    clothes: [{ t: "plain", color: "#c2337b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#8f1f57" },
      { t: "panel", s0: 0.56, s1: 1.04, a: 0.3, color: "#ffd9ec" }] } };
export const CAST: Record<string, CastMember> = { raka: RAKA, penjual: PENJUAL, karyawan: KARYAWAN, pembeli: PEMBELI };

export const FACES: Record<string, Face> = {
  neutral: { eyes: "O", mouth: "smile", eyesY: 0.02 },
  surprise: { eyes: "big", mouth: "o", mouthOpen: 0.9, brows: { ang: 0.22, height: 0.08 }, eyesY: 0.01 },
  worried: { eyes: "O", mouth: "wavy", brows: { ang: -0.3, height: 0.03 }, eyesY: 0.03 },
  panic: { eyes: "big", mouth: "teeth", mouthOpen: 0.85, brows: { ang: -0.38, height: 0.06 }, eyesY: 0.01 },
  determined: { eyes: "O", mouth: "teeth", mouthOpen: 0.55, brows: { ang: -0.18, height: -0.01 }, eyesY: 0.02 },
  smug: { eyes: "moon", lid: 0.5, mouth: "smirk", brows: { ang: -0.1, height: 0 }, eyesY: 0.03 },
  happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.8, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 },
  think: { eyes: "moon", lid: 0.35, mouth: "line", brows: { ang: -0.14, height: 0.01 }, eyesY: 0.03 },
};

const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
export interface PoseSpec {
  x: number; z: number; turn: number; hipsY?: number; // metres x/z, rad, D hipsY
  handR: V3; handL: V3; // local [right, up, front] D from hips
  hipsDX?: number; hipsDZ?: number; // D: weight shift of hips OVER planted feet
  headTurn?: number; tilt?: number; dy?: number; face: Face;
  walkPhase?: number; walkAmp?: number; coat?: number; breathePhase?: number;
}
/** Upright grounded pose: hips over feet midpoint, soles flat when standing,
 *  gait offsets along heading when walking (stride tied to travel speed). */
export function makePose(s: PoseSpec): Pose3 {
  const xD = s.x / D_SCALE, zD = s.z / D_SCALE;
  const breathe = Math.sin((s.breathePhase ?? 0) * 0.11) * 0.009;
  const hips: V3 = [xD + (s.hipsDX ?? 0), (s.hipsY ?? 1.1) + breathe, zD + (s.hipsDZ ?? 0)];
  const amp = s.walkAmp ?? 0, ph = s.walkPhase ?? 0;
  const front: V3 = [Math.sin(s.turn), 0, Math.cos(s.turn)];
  const foot = (side: 1 | -1, phase: number) => {
    const stride = Math.sin(phase) * amp;
    const lift = Math.max(0, -Math.cos(phase)) * amp * 0.45;
    const base = local([xD, ANKLE_D, zD], s.turn, 0.26 * side, 0, 0);
    return { p: [base[0] + front[0] * stride, ANKLE_D + lift, base[2] + front[2] * stride] as V3,
      heading: s.turn - 0.12 * side, toe: amp > 0.02 ? Math.sin(phase) * 0.35 * Math.min(1, amp * 3) : 0 };
  };
  return {
    hips, turn: s.turn, lean: [0, 0], bend: [0, 0], coat: s.coat ?? 0,
    head: { turn: s.headTurn ?? s.turn, tilt: (s.tilt ?? 0) * 0.4, dy: s.dy ?? 0, faceY: FACE.faceY },
    footR: foot(1, ph), footL: foot(-1, ph + Math.PI),
    handR: local(hips, s.turn, ...s.handR), handL: local(hips, s.turn, ...s.handL),
    elbowPoleR: dl(s.turn, 0.85, -0.35, -0.45), elbowPoleL: dl(s.turn, -0.85, -0.35, -0.45),
    kneePoleR: dl(s.turn, 0.14, -0.05, 1), kneePoleL: dl(s.turn, -0.14, -0.05, 1),
    face: s.face,
  };
}

// ---------- Raka Bagian 1: spline keys (x/z metres, hands local D) ----------
const KF = [0, 34, 64, 84, 98, 114, 171, 208, 244, 261, 284, 304, 326, 351, 378, 398, 416, 440];
const K = {
  x:     [-1.35, -0.95, -0.55, -0.5, -0.28, -0.34, -0.32, -0.3, -0.28, -0.32, -0.36, -0.3, -0.34, -0.3, 0.0, 0.3, 0.12, 0.02],
  z:     [-0.55, -0.35, -0.14, -0.1, -0.02, -0.05, -0.04, 0.02, 0.05, 0.02, 0.0, 0.04, 0.02, 0.06, 0.5, 0.84, 0.6, 0.42],
  hipsY: [1.12, 1.1, 1.11, 1.04, 1.16, 1.1, 1.1, 1.08, 1.1, 1.09, 1.0, 1.24, 1.06, 1.11, 1.09, 1.05, 1.15, 1.1],
  turn:  [1.85, 1.95, 2.25, 2.5, 2.72, 2.66, 2.6, 2.5, 2.58, 2.66, 2.72, 2.6, 2.68, 2.55, 2.2, 2.05, 2.75, 2.92],
  head:  [2.2, 2.35, 2.75, 2.95, 3.05, 2.95, 2.8, 2.45, 2.6, 2.9, 3.0, 2.95, 2.9, 2.7, 2.3, 2.2, 2.95, 3.05],
  hrx:   [0.5, 0.52, 0.55, 0.72, 0.85, 0.62, 0.78, 0.95, 0.8, 0.72, 0.42, 0.55, 0.48, 0.6, 0.95, 1.05, 0.42, 0.44],
  hry:   [-0.3, -0.32, -0.2, 0.25, 0.72, 0.35, 0.55, 0.95, 0.6, 0.55, 0.95, 1.05, 0.9, 0.45, 0.55, 0.62, 0.28, 0.3],
  hrz:   [0.15, 0.3, 0.2, 0.35, 0.45, 0.4, 0.45, 0.55, 0.45, 0.4, 0.35, 0.4, 0.38, 0.45, 0.7, 0.85, 0.62, 0.6],
  hlx:   [-0.5, -0.52, -0.55, -0.72, -0.85, -0.62, -0.55, -0.5, -0.52, -0.72, -0.42, -0.55, -0.48, -0.6, -0.35, 0.1, -0.42, -0.44],
  hly:   [-0.3, -0.28, -0.18, 0.25, 0.72, 0.35, 0.1, -0.05, 0.05, 0.55, 0.95, 1.05, 0.9, 0.45, 0.4, 0.55, 0.28, 0.3],
  hlz:   [0.15, 0.05, 0.2, 0.35, 0.45, 0.4, 0.3, 0.25, 0.3, 0.4, 0.35, 0.4, 0.38, 0.45, 0.65, 0.8, 0.62, 0.6],
  tilt:  [0, 0.04, 0.08, 0.12, -0.1, 0.05, 0.1, -0.12, 0.06, 0.1, -0.14, 0.12, -0.06, 0.05, -0.08, 0.1, -0.05, 0.04],
};
const sp = (vals: number[], F: number, tension = 0.88) => splineAt(KF, vals, F, tension);
export const rakaPos = (F: number): [number, number] => [sp(K.x, F, 0.92), sp(K.z, F, 0.92)];
/** gait phase integrated from real travel distance (stride x cadence = speed) */
const PHASE: number[] = (() => {
  const out = [0]; let prev = rakaPos(0);
  for (let f = 1; f < FRAMES; f++) {
    const p = rakaPos(f);
    const distD = Math.hypot(p[0] - prev[0], p[1] - prev[1]) / D_SCALE;
    out.push(out[f - 1] + distD / 0.34); prev = p;
  }
  return out;
})();
export const rakaSpeed = (F: number) => {
  const a = rakaPos(Math.max(0, F - 2)), b = rakaPos(Math.min(FRAMES - 1, F + 2));
  return Math.hypot(b[0] - a[0], b[1] - a[1]) / 4 / D_SCALE; // D/frame
};

/** Damped spring after an accent (overshoot -> settle, kucing pattern). */
const spring = (F: number, at: number, amp: number, freq = 0.5, decay = 15) =>
  F < at ? 0 : amp * Math.exp(-(F - at) / decay) * Math.sin((F - at) * freq);
/** Anticipation dip/bulge just BEFORE an accent (gaussian wind-back). */
const antic = (F: number, at: number, amp: number, width = 8) =>
  amp * Math.exp(-Math.pow(F - at, 2) / (2 * width * width));
export interface RakaDynamics {
  vx: number; vz: number; speed: number; squash: number;
  handLag: number; headLag: number; headBob: number; hairLag: number;
  bagSwing: number; bagBob: number; weightShift: number;
}
/** Secondary dynamics from Raka's REAL spline velocity (follow-through):
 *  hands/hair/bag trail the travel, body squashes on landings and
 *  stretches on the panic jump + grab lift, weight shifts while standing. */
export const rakaDynamics = (F: number): RakaDynamics => {
  const f = clampRange(F, 0, FRAMES - 1);
  const a = rakaPos(Math.max(0, f - 3)), b = rakaPos(Math.min(FRAMES - 1, f + 3));
  const vx = (b[0] - a[0]) / 6, vz = (b[1] - a[1]) / 6;
  const speed = Math.hypot(vx, vz);
  const hipsVel = (sp(K.hipsY, Math.min(FRAMES - 1, f + 3), 0.9) - sp(K.hipsY, Math.max(0, f - 3), 0.9)) / 6;
  const squash = clampRange(1
    + hipsVel * 1.15                                   // stretch rising, squash falling
    - antic(f, 284, 0.055, 7) - antic(f, 378, 0.05, 8) // crouch anticipation
    + spring(f, 98, -0.045, 0.55, 13)                  // stop landing
    + spring(f, 326, -0.075, 0.5, 16)                  // panic-jump landing
    + spring(f, 416, -0.05, 0.5, 15)                   // grab settle
    + 0.012 * Math.sin(f * 0.11), 0.86, 1.12);         // breathing
  return { vx, vz, speed, squash,
    handLag: clampRange(-vx * 2.6 - vz * 1.2, -0.16, 0.16),
    headLag: clampRange(-vx * 1.8, -0.14, 0.14),
    headBob: clampRange(hipsVel * 0.5, -0.06, 0.06) + spring(f, 326, 0.035, 0.5, 14),
    hairLag: clampRange(-vx * 5.2 - hipsVel * 0.8, -0.34, 0.34),
    bagSwing: clampRange(-vx * 4.2, -0.5, 0.5) + 0.16 * Math.sin(f * 0.16) * clampRange(speed * 26, 0.15, 1)
      + spring(f, 98, 0.3, 0.42, 20) + spring(f, 326, 0.22, 0.42, 18),
    bagBob: clampRange(-hipsVel * 0.9, -0.12, 0.12) + 0.02 * Math.sin(f * 0.21),
    weightShift: clampRange(1 - speed * 22, 0, 1) * Math.sin(f * 0.045) * 0.035 };
};
/** Squash for the supporting cast (breathing + counting bob / peek spring). */
export const penjualSquash = (F: number) =>
  clampRange(1 + 0.014 * Math.sin(F * 0.11 + 1) + 0.02 * Math.sin(F * 0.55), 0.95, 1.05);
export const karyawanSquash = (F: number) =>
  clampRange(1 + spring(F, 436, -0.05, 0.5, 13) + 0.012 * Math.sin(F * 0.11 + 2), 0.9, 1.08);

function rakaFace(F: number): Face {
  const blink = blinkAt(F, [40, 150, 240, 380]);
  let face = faceChange(FACES.neutral, FACES.surprise, seg(F, 70, 92));
  face = faceChange(face, FACES.worried, seg(F, 196, 218));
  face = faceChange(face, FACES.panic, seg(F, 268, 290));
  face = faceChange(face, FACES.determined, seg(F, 360, 384));
  face = faceChange(face, FACES.happy, seg(F, 412, 432));
  return { ...face, blink: Math.max(blink, face.blink ?? 0) };
}
export function rakaPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const [x, z] = rakaPos(f);
  const speed = rakaSpeed(f);
  const dyn = rakaDynamics(f);
  const amp = clampRange((speed - 0.004) * 6.5, 0, 0.24); // deadzone: standing = soles planted
  const standing = clampRange(1 - speed * 22, 0, 1);
  // anticipation: crouch dips before panic jump / grab; overshoot springs
  // after stop / landing / grab — body never just arrives and freezes
  const hipsDip = -antic(f, 284, 0.07, 7) - antic(f, 378, 0.06, 8) - antic(f, 84, 0.035, 6)
    + spring(f, 98, 0.035, 0.55, 13) + spring(f, 326, 0.05, 0.5, 16) + spring(f, 416, 0.04, 0.5, 15);
  // living hands: asymmetric micro-motion + follow-through lag + accent springs
  const microR: V3 = [0.028 * Math.sin(f * 0.13 + 1), 0.035 * Math.sin(f * 0.17), 0.025 * Math.sin(f * 0.09 + 2)];
  const microL: V3 = [0.028 * Math.sin(f * 0.11 + 3), 0.035 * Math.sin(f * 0.15 + 1.4), 0.025 * Math.sin(f * 0.1)];
  const handSpring = spring(f, 98, 0.09, 0.5, 14) + spring(f, 326, 0.11, 0.48, 16) + spring(f, 416, 0.07, 0.5, 14);
  return makePose({
    x, z, turn: sp(K.turn, f, 0.85), hipsY: sp(K.hipsY, f, 0.9) + hipsDip,
    hipsDX: dyn.weightShift + spring(f, 98, 0.03, 0.5, 14),
    hipsDZ: standing * 0.02 * Math.sin(f * 0.037 + 1) + antic(f, 378, 0.03, 8),
    handR: [sp(K.hrx, f, 0.8) + microR[0], sp(K.hry, f, 0.8) + microR[1] + handSpring,
      sp(K.hrz, f, 0.8) + dyn.handLag + microR[2]],
    handL: [sp(K.hlx, f, 0.8) + microL[0], sp(K.hly, f, 0.8) + microL[1] + handSpring * 0.85,
      sp(K.hlz, f, 0.8) + dyn.handLag * 1.15 + microL[2]],
    headTurn: sp(K.head, f, 0.85) + dyn.headLag + 0.03 * Math.sin(f * 0.07),
    tilt: sp(K.tilt, f, 0.85) + dyn.weightShift * 1.4 + spring(f, 326, 0.06, 0.5, 14),
    dy: 0.02 * Math.sin(f * 0.14) + dyn.headBob
      + 0.05 * seg(f, 284, 304) * (1 - seg(f, 304, 326)),
    face: rakaFace(f), walkPhase: PHASE[Math.floor(f)], walkAmp: amp,
    coat: clampRange(-speed * 6, -0.7, 0.7) + 0.08 * Math.sin(f * 0.09) + dyn.bagSwing * 0.25,
    breathePhase: f,
  });
}
/** Penjual behind the kasir, counting money, smug smile (Bagian 1 + story). */
export function penjualPose(F: number, x = -1.92, z = 1.5): Pose3 {
  const count = Math.sin(F * 0.55), count2 = Math.sin(F * 0.55 + 1.9);
  return makePose({ x, z, turn: Math.PI + 0.3 + 0.05 * Math.sin(F * 0.05), hipsY: 1.1 + 0.012 * Math.sin(F * 0.55),
    hipsDX: 0.03 * Math.sin(F * 0.045 + 2), hipsDZ: 0.015 * Math.sin(F * 0.037),
    handR: [0.34 + 0.05 * count2, 0.32 + 0.1 * count, 0.55 + 0.04 * count],
    handL: [-0.3 - 0.05 * count, 0.3 - 0.1 * count2, 0.55 - 0.04 * count2],
    headTurn: Math.PI + 0.15 + 0.09 * Math.sin(F * 0.06 + 1), tilt: 0.08 * Math.sin(F * 0.07) + 0.03 * count,
    dy: 0.015 * Math.sin(F * 0.55 + 0.8),
    face: { ...FACES.smug, blink: blinkAt(F, [60, 210, 360]) }, breathePhase: F + 30 });
}
/** Karyawan peeking from the gudang crack late in Bagian 1 (hook, samar). */
export function karyawanPeekPose(F: number): Pose3 {
  const t = seg(F, 402, 436);
  const over = spring(F, 436, 0.05, 0.5, 13); // peek overshoot-settle
  return makePose({ x: mix(2.08, 1.84, t) - over, z: 2.42, turn: Math.PI - 0.35 + 0.06 * Math.sin(F * 0.08),
    hipsY: 1.08 + 0.015 * Math.sin(F * 0.13), hipsDX: 0.02 * Math.sin(F * 0.05),
    handR: [0.42, 0.15 + 0.05 * Math.sin(F * 0.17), 0.4], handL: [-0.42, -0.1 + 0.05 * Math.sin(F * 0.15 + 2), 0.3],
    headTurn: Math.PI - 0.2 + 0.08 * Math.sin(F * 0.09), tilt: 0.1 * Math.sin(F * 0.07),
    face: { ...FACES.neutral, blink: blinkAt(F, [420]) }, breathePhase: F + 60 });
}
export const karyawanVisibleB1 = (F: number) => F >= 402;

/** Hero boxes: on the shelf until the grab, then arc to Raka's chest with
 *  an overshoot bob and settle (secondary dynamics). */
export function boxPosB1(F: number, i: number): [number, number, number] {
  const home = BOX_HOME[i];
  if (F < GRAB_F) { // anticipation tremble as hands close in (f378+)
    const tr = antic(F, 392, 0.012, 10) * Math.sin(F * 0.9 + i * 2);
    return [home[0] + tr, home[1] + Math.abs(tr) * 0.6, home[2]];
  }
  const p = rakaPose(F);
  const hx = p.hips[0] * D_SCALE, hz = p.hips[2] * D_SCALE;
  const front: [number, number] = [Math.sin(p.turn), Math.cos(p.turn)];
  const right: [number, number] = [-Math.cos(p.turn), Math.sin(p.turn)];
  const side = i === 0 ? -0.25 : 0.25;
  const settle = Math.sin((F - GRAB_F) * 0.32) * 0.05 * Math.exp(-(F - GRAB_F) / 16);
  const chest: [number, number, number] = [
    hx + front[0] * 0.36 + right[0] * side, 1.04 + settle, hz + front[1] * 0.36 + right[1] * side];
  const t = seg(F, GRAB_F, GRAB_F + 17);
  const arc = Math.sin(t * Math.PI) * 0.22;
  return [mix(home[0], chest[0], t), mix(home[1], chest[1], t) + arc, mix(home[2], chest[2], t)];
}

// ---------- Storyboard: 20 representative stills (NOT Bagian 2-4 final) ----------
export interface StoryChar { id: string; x: number; z: number; turn: number; hipsY?: number;
  handR: V3; handL: V3; headTurn?: number; face: string }
export interface StorySpec {
  board: [string, string] | null; bg: string; cam: Shot;
  chars: StoryChar[]; shelfBoxes: 0 | 2 | 6; held: 0 | 2 | 4; holder?: number;
  door: number; stacks: number; home?: boolean; brain?: boolean;
  calendar?: boolean; phone?: boolean; money?: boolean; cta?: boolean; signGlow?: boolean;
}
const C = (id: string, x: number, z: number, turn: number, face: string,
  handR: V3, handL: V3, extra: Partial<StoryChar> = {}): StoryChar =>
  ({ id, x, z, turn, face, handR, handL, ...extra });
const CAM = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov = 52): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll: 0 });
const R = (x: number, z: number, face: string, hr: V3, hl: V3, turn = 2.75): StoryChar =>
  C("raka", x, z, turn, face, hr, hl, { headTurn: 2.95 });
const DOWN: [V3, V3] = [[0.5, -0.3, 0.18], [-0.5, -0.3, 0.18]];
const CHEEK: [V3, V3] = [[0.45, 0.92, 0.38], [-0.45, 0.92, 0.38]];
const HOLD: [V3, V3] = [[0.44, 0.3, 0.62], [-0.44, 0.3, 0.62]];
const POINT: [V3, V3] = [[0.95, 0.95, 0.55], [-0.5, -0.15, 0.25]];

export const STORY: StorySpec[] = [
  // 1 hook: sign + 2 boxes, Raka entering, stopped by the board
  { board: ["SISA 2", "LAGI!"], bg: "#d63a2e", cam: CAM(1.4, 2.0, -6.1, -0.2, 1.45, 0.7, 55),
    chars: [R(-0.5, -0.1, "surprise", [0.8, 0.6, 0.45], [-0.8, 0.6, 0.45], 2.45)], shelfBoxes: 2, held: 0, door: 0.08, stacks: 0, signGlow: true },
  // 2 stopped mid-step, staring at the small writing
  { board: ["BERHENTI", "MELANGKAH"], bg: "#e07b1e", cam: CAM(0.4, 1.8, -5.6, -0.35, 1.4, 0.5),
    chars: [R(-0.62, -0.05, "surprise", ...POINT)], shelfBoxes: 2, held: 0, door: 0.08, stacks: 0, signGlow: true },
  // 3 shelf close: only 2 boxes in a sea of empty shelf
  { board: ["CUMA 2", "DI RAK"], bg: "#e07b1e", cam: CAM(-1.3, 1.75, -5.0, 0.4, 1.35, 0.9, 50),
    chars: [R(-0.58, 0.05, "worried", ...POINT)], shelfBoxes: 2, held: 0, door: 0.08, stacks: 0 },
  // 4 panic, hands to cheeks
  { board: ["TAKUT", "KEHABISAN!"], bg: "#8f2c5f", cam: CAM(-0.55, 1.5, -4.6, -0.3, 1.32, 0.35, 48),
    chars: [R(-0.62, 0.0, "panic", ...CHEEK)], shelfBoxes: 2, held: 0, door: 0.08, stacks: 0 },
  // 5 grabs both, holds them at his chest
  { board: ["LANGSUNG", "AMBIL 2!"], bg: "#0e7a6e", cam: CAM(0.7, 1.95, -5.5, 0.1, 1.35, 0.6),
    chars: [R(0.05, 0.45, "determined", ...HOLD, 2.9)], shelfBoxes: 0, held: 2, door: 0.12, stacks: 0 },
  // 6 home: doubtful at the table, boxes unopened (flashback kemarin)
  { board: ["BUTUH?", "YAKIN?"], bg: "#5d6e3a", cam: CAM(0.9, 1.9, -5.6, -0.2, 1.3, 0.5),
    chars: [R(-0.55, 0.1, "think", [0.55, 0.55, 0.5], [-0.35, 0.85, 0.4])], shelfBoxes: 0, held: 0, door: 0, stacks: 0, home: true },
  // 7 kasir: penjual counts Raka's money, smug
  { board: ["DI KASIR", "UANG PINDAH"], bg: "#b98a1e", cam: CAM(-0.5, 1.85, -5.4, -0.9, 1.35, 0.9),
    chars: [C("penjual", -1.92, 1.5, Math.PI + 0.3, "smug", [0.4, 0.45, 0.6], [-0.35, 0.35, 0.6], { headTurn: Math.PI + 0.15 }),
            R(-0.95, 0.35, "worried", ...HOLD, 2.4)], shelfBoxes: 0, held: 2, holder: 1, door: 0.1, stacks: 0, money: true },
  // 8 Raka gone, gudang door slowly opens
  { board: ["PINTU GUDANG", "TERBUKA..."], bg: "#37415c", cam: CAM(-0.9, 1.9, -5.6, 0.7, 1.45, 1.2),
    chars: [C("karyawan", 1.5, 2.2, Math.PI - 0.3, "neutral", [0.45, 0.3, 0.45], [-0.45, 0.0, 0.3], { headTurn: Math.PI - 0.15 })],
    shelfBoxes: 0, held: 0, door: 0.75, stacks: 0.35 },
  // 9 karyawan refills the empty shelf
  { board: ["RAK DIISI", "LAGI"], bg: "#2f62c9", cam: CAM(-1.2, 1.85, -5.3, 0.45, 1.35, 0.95),
    chars: [C("karyawan", 0.15, 0.75, 2.2, "happy", [0.7, 0.55, 0.7], [-0.2, 0.45, 0.7], { headTurn: 2.6 })],
    shelfBoxes: 2, held: 2, door: 0.55, stacks: 0.4 },
  // 10 exactly 2 again — always displayed
  { board: ["SELALU", "DIPAJANG 2"], bg: "#8f2c5f", cam: CAM(0.2, 1.8, -5.5, 0.35, 1.4, 0.9),
    chars: [C("penjual", -1.92, 1.5, Math.PI + 0.3, "smug", ...POINT, { headTurn: Math.PI + 0.2 })],
    shelfBoxes: 2, held: 0, door: 0.25, stacks: 0.3, signGlow: true },
  // 11 warehouse stacks tower to the ceiling
  { board: ["GUDANG", "PENUH!"], bg: "#d63a2e", cam: CAM(-1.5, 2.2, -6.0, 0.8, 1.7, 1.3, 56),
    chars: [C("karyawan", 1.15, 1.1, 2.7, "happy", [0.85, 1.0, 0.4], [-0.5, -0.1, 0.25], { headTurn: 2.9 })],
    shelfBoxes: 2, held: 0, door: 1, stacks: 1 },
  // 12 the sign never decreases (calendar pages fly, sign unchanged)
  { board: ["TIDAK PERNAH", "BERKURANG"], bg: "#37415c", cam: CAM(0.5, 1.95, -5.5, 0.2, 1.45, 0.8),
    chars: [R(-0.7, 0.15, "surprise", ...POINT)], shelfBoxes: 2, held: 0, door: 0.3, stacks: 0.5, signGlow: true, calendar: true },
  // 13 artificial scarcity named
  { board: ["KELANGKAAN", "BUATAN"], bg: "#d63a2e", cam: CAM(0.3, 1.9, -5.7, -0.1, 1.45, 0.6, 54),
    chars: [R(-0.75, 0.1, "determined", ...POINT),
            C("penjual", -1.92, 1.5, Math.PI + 0.3, "smug", ...DOWN, { headTurn: Math.PI + 0.15 })],
    shelfBoxes: 2, held: 0, door: 0.4, stacks: 0.6 },
  // 14 brain fears loss
  { board: ["TAKUT", "KEHILANGAN"], bg: "#8f2c5f", cam: CAM(0.6, 1.85, -5.2, -0.35, 1.5, 0.4, 50),
    chars: [R(-0.55, 0.05, "panic", ...CHEEK)], shelfBoxes: 2, held: 0, door: 0.15, stacks: 0.2, brain: true },
  // 15 real stock lasts weeks (calendar + full shelf)
  { board: ["STOK CUKUP", "BERMINGGU-MINGGU"], bg: "#0e7a6e", cam: CAM(-0.8, 2.0, -5.8, 0.35, 1.5, 0.9),
    chars: [R(-0.8, 0.2, "think", [0.6, 0.7, 0.5], [-0.5, 0.1, 0.3])],
    shelfBoxes: 6, held: 0, door: 0.6, stacks: 0.8, calendar: true },
  // 16 next day: another buyer reads the same sign
  { board: ["BESOKNYA...", "PAPAN SAMA"], bg: "#e07b1e", cam: CAM(1.2, 1.9, -5.7, -0.15, 1.4, 0.6),
    chars: [C("pembeli", -0.7, 0.0, 2.55, "surprise", [0.8, 0.65, 0.45], [-0.8, 0.65, 0.45], { headTurn: 2.85 })],
    shelfBoxes: 2, held: 0, door: 0.1, stacks: 0.2, signGlow: true },
  // 17 she panics too, buys more than needed (4 boxes)
  { board: ["PANIK JUGA!", "BELI BANYAK"], bg: "#c2337b", cam: CAM(0.5, 1.9, -5.5, -0.1, 1.35, 0.6),
    chars: [C("pembeli", -0.1, 0.45, 2.9, "panic", ...HOLD, { headTurn: 3.0 })],
    shelfBoxes: 0, held: 4, door: 0.15, stacks: 0.3 },
  // 18 ask first: need or fear?
  { board: ["BUTUH ATAU", "TAKUT?"], bg: "#0e7a6e", cam: CAM(0.4, 1.85, -5.3, -0.3, 1.45, 0.45),
    chars: [R(-0.55, 0.1, "think", [0.5, 0.9, 0.4], [-0.55, 0.15, 0.35])],
    shelfBoxes: 2, held: 0, door: 0.2, stacks: 0.4 },
  // 19 check other prices, sleep on it (phone + moon calendar)
  { board: ["CEK HARGA", "SEMALAM DULU"], bg: "#37415c", cam: CAM(0.9, 1.85, -5.4, -0.3, 1.4, 0.45),
    chars: [R(-0.55, 0.1, "happy", [0.35, 0.55, 0.65], [-0.35, 0.55, 0.65])],
    shelfBoxes: 2, held: 0, door: 0.15, stacks: 0.3, phone: true, calendar: true },
  // 20 closing question + CTA pill on the safe line
  { board: ["PERNAH KENA", "SISA 2?"], bg: "#d63a2e", cam: CAM(0.25, 1.95, -5.8, -0.05, 1.45, 0.6, 54),
    chars: [R(-0.7, 0.15, "happy", [0.9, 0.85, 0.45], [-0.55, 0.2, 0.35]),
            C("pembeli", 0.55, 0.35, 2.95, "surprise", ...CHEEK, { headTurn: 3.0 })],
    shelfBoxes: 2, held: 0, door: 0.35, stacks: 0.55, signGlow: true, cta: true },
];
export function storyPose(spec: StorySpec, c: StoryChar, idx: number): Pose3 {
  return makePose({ x: c.x, z: c.z, turn: c.turn, hipsY: c.hipsY ?? 1.1,
    handR: c.handR, handL: c.handL, headTurn: c.headTurn ?? c.turn,
    face: { ...FACES[c.face], blink: 0 }, breathePhase: idx * 23 + c.x * 10 });
}
/** Held-box chest positions for a storyboard spec (metres). */
export function storyHeldPos(spec: StorySpec, i: number): [number, number, number] {
  const c = spec.chars[spec.holder ?? 0];
  const front: [number, number] = [Math.sin(c.turn), Math.cos(c.turn)];
  const right: [number, number] = [-Math.cos(c.turn), Math.sin(c.turn)];
  const col = i % 2 === 0 ? -0.25 : 0.25, row = Math.floor(i / 2);
  return [c.x + front[0] * 0.37 + right[0] * col, 1.0 + row * 0.44, c.z + front[1] * 0.37 + right[1] * col];
}
export { mix3 };
