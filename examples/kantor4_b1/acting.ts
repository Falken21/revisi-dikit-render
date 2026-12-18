// Kantor Ep.4 B1 · acting Gen3D: spline menyambung, antisipasi, overshoot,
// squash, dinamika sekunder (pola paling_lucu_b4). Raka mengetik -> tutup
// laptop -> berdiri (kursi mundur) -> ambil tas -> tepuk laptop -> jalan
// keluar lewat celah meja (kaki menapak, jalur bebas tabrakan) -> membeku
// senyum kaku kena sindiran bos. Bos & Sinta tetap duduk menempel kursi.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange, mix, mix3, stepWalk, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ANKLE_D, D_SCALE, FACE, FRAMES, BEATS, clampRange, seg, splineAt } from "./layout";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string }
export const RAKA: CastMember = { id: "raka", pants: "#2e3a46", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#26221f", theta: 0.72 },
    clothes: [{ t: "plain", color: "#0e9a8b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#0b6e63" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.34, color: "#f4f1e6" }] } };
export const BOS: CastMember = { id: "bos", pants: "#1d2740", shoes: "#3a2417",
  style: { ...BASE, width: 1.13, hat: null, hair: { color: "#b9bcc4", theta: 0.92 },
    mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#26355e" }, { t: "open", s0: 0.42, s1: 1.28, a0: 0.1, a1: 0.3, inner: "#f7f3e8" },
      { t: "tail", ang: 0, s0: 0.5, s1: 1.18, width: 0.13, color: "#d63a2e" },
      { t: "buttons", ang: 0.52, s0: 0.6, s1: 0.92, n: 2, r: 0.038, color: "#f2b92e" }] } };
export const SINTA: CastMember = { id: "sinta", pants: "#43304a", shoes: "#5d1636",
  style: { ...BASE, hat: null, hair: { color: "#33241c", theta: 0.8, fall: { phi: 0.7, width: 0.34, length: 0.5 } },
    ponytail: { color: "#33241c", band: "#f2b92e", az: -2.5, length: 0.52 }, earring: { side: 1, color: "#f2b92e" },
    clothes: [{ t: "plain", color: "#c2337b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#8f1f57" },
      { t: "panel", s0: 0.56, s1: 1.04, a: 0.3, color: "#ffd9ec" }] } };

export const FACES: Record<string, Face> = {
  neutral: { eyes: "O", mouth: "smile", eyesY: 0.02 },
  happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.55, brows: { ang: 0.14, height: 0.04 }, eyesY: 0.02 },
  focus: { eyes: "moon", lid: 0.3, mouth: "line", brows: { ang: -0.05, height: 0 }, eyesY: 0.03 },
  smug: { eyes: "moon", lid: 0.5, mouth: "smirk", brows: { ang: -0.1, height: 0 }, eyesY: 0.03 },
  stiff: { eyes: "O", mouth: "smile", mouthScale: 0.62, brows: { ang: 0.28, height: 0.1 }, eyesY: 0.03 },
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
      ? local([xD, ANKLE_D, zD], s.turn, 0.27 * side, 0, 0.72)
      : local([xD, ANKLE_D, zD], s.turn, 0.24 * side, 0, 0);
    return { p: base as V3, heading: s.turn - 0.13 * side, toe: 0 };
  };
  return {
    hips, turn: s.turn, lean: [0, 0], bend: [0, 0], coat: 0,
    head: { turn: s.headTurn ?? s.turn, tilt: (s.tilt ?? 0) * 0.4, dy: s.dy ?? 0, faceY: FACE.faceY },
    footR: foot(1), footL: foot(-1),
    handR: local(hips, s.turn, ...s.handR), handL: local(hips, s.turn, ...s.handL),
    elbowPoleR: dl(s.turn, 0.85, -0.35, -0.45), elbowPoleL: dl(s.turn, -0.85, -0.35, -0.45),
    kneePoleR: dl(s.turn, 0.15, s.seated ? 0.3 : -0.05, 1), kneePoleL: dl(s.turn, -0.15, s.seated ? 0.3 : -0.05, 1),
    face: s.face,
  };
}
export const mixPose = (a: Pose3, b: Pose3, t: number): Pose3 => ({
  hips: mix3(a.hips, b.hips, t), turn: mix(a.turn, b.turn, t), lean: [0, 0], bend: [0, 0], coat: 0,
  head: { turn: mix(a.head?.turn ?? a.turn, b.head?.turn ?? b.turn, t),
    tilt: mix(a.head?.tilt ?? 0, b.head?.tilt ?? 0, t), dy: mix(a.head?.dy ?? 0, b.head?.dy ?? 0, t), faceY: FACE.faceY },
  footR: { p: mix3(a.footR.p, b.footR.p, t), heading: mix(a.footR.heading, b.footR.heading, t), toe: mix(a.footR.toe ?? 0, b.footR.toe ?? 0, t) },
  footL: { p: mix3(a.footL.p, b.footL.p, t), heading: mix(a.footL.heading, b.footL.heading, t), toe: mix(a.footL.toe ?? 0, b.footL.toe ?? 0, t) },
  handR: mix3(a.handR, b.handR, t), handL: mix3(a.handL, b.handL, t),
  elbowPoleR: dl(mix(a.turn, b.turn, t), 0.85, -0.35, -0.45), elbowPoleL: dl(mix(a.turn, b.turn, t), -0.85, -0.35, -0.45),
  kneePoleR: dl(mix(a.turn, b.turn, t), 0.15, 0.1, 1), kneePoleL: dl(mix(a.turn, b.turn, t), -0.15, 0.1, 1),
  face: t < 0.5 ? a.face : b.face,
});
const spring = (F: number, at: number, amp: number, freq = 0.5, decay = 15) =>
  F < at ? 0 : amp * Math.exp(-(F - at) / decay) * Math.sin((F - at) * freq);
const antic = (F: number, at: number, amp: number, width = 8) =>
  amp * Math.exp(-Math.pow(F - at, 2) / (2 * width * width));

// ---------- RAKA ----------
const WALK_SIDE: StepPlan = { f0: BEATS.walkSide, origin: [0, 2.6], heading: -Math.PI / 2,
  L: 0.72, width: 0.17, steps: 3, height: 1.08, drop: 0.09 };
const WALK_FRONT: StepPlan = { f0: BEATS.walkFront, origin: [-1.58, 2.6], heading: Math.PI,
  L: 0.78, width: 0.17, steps: 4, height: 1.08, drop: 0.09 };
function rakaFace(F: number): Face {
  let face = faceChange(FACES.focus, FACES.happy, seg(F, 178, 198));       // 17.00, selesai
  face = faceChange(face, FACES.neutral, seg(F, 300, 330));                 // jalan keluar santai
  face = faceChange(face, FACES.stiff, seg(F, BEATS.freeze - 8, BEATS.freeze + 10)); // membeku
  const holdBlink = F >= 452 && F <= 466 ? Math.sin((F - 452) / 14 * Math.PI) * 0.9 : 0;
  return { ...face, blink: Math.max(blinkAt(F, [60, 150, 240, 330]), holdBlink, face.blink ?? 0) };
}
export const rakaSquash = (F: number) => clampRange(1
  + 0.008 * Math.sin(F * 0.11)
  - antic(F, 220, 0.035, 9) + spring(F, 254, -0.04, 0.5, 15)      // berdiri: antisipasi+overshoot
  + spring(F, 288, -0.025, 0.5, 13)                               // tepuk laptop
  + spring(F, BEATS.freeze, -0.045, 0.55, 16)                     // membeku kaget
  + 0.004 * Math.sin(F * 0.5) * seg(F, BEATS.freeze, BEATS.freeze + 30), 0.9, 1.1);
export const rakaHairLag = (F: number) => clampRange(
  0.1 * Math.sin(F * 0.22) * seg(F, 308, 340) * (1 - seg(F, 380, 410))
  + spring(F, BEATS.freeze, 0.12, 0.45, 18), -0.25, 0.25);

export function rakaPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const micro = (ph: number): V3 => [0.022 * Math.sin(f * 0.15 + ph), 0.03 * Math.sin(f * 0.19 + ph), 0.018 * Math.sin(f * 0.12 + ph)];
  const mR = micro(1), mL = micro(3);
  const tap = Math.sin(f * 0.85) * 0.035 * (1 - seg(f, 182, 196));
  const close = seg(f, BEATS.laptopClose[0], BEATS.laptopClose[1]);
  // duduk mengetik -> tangan kanan menutup lid laptop (mengikuti busur lid)
  const seated = makePose({
    x: 0, z: 1.38, turn: Math.PI + 0.03 * Math.sin(f * 0.05), seated: true,
    hipsY: 0.94 - antic(f, 220, 0.03, 9),
    hipsDX: 0.014 * Math.sin(f * 0.07), hipsDZ: 0.01 * Math.sin(f * 0.06 + 1),
    handR: [0.34 + mR[0] + 0.1 * close, 0.7 + tap + mR[1] + 0.42 * Math.sin(close * Math.PI) - 0.06 * close,
      0.92 + mR[2] + 0.14 * close],
    handL: [-0.34 + mL[0], 0.7 - tap + mL[1] + 0.18 * close, 0.92 + mL[2]],
    headTurn: Math.PI + 0.05 * Math.sin(f * 0.08) - 0.2 * seg(f, 168, 190) * (1 - seg(f, 205, 225)),
    tilt: 0.03 * Math.sin(f * 0.1), dy: -0.05 + 0.06 * seg(f, 178, 200),
    face: rakaFace(f), breathePhase: f,
  });
  if (f < BEATS.stand[0]) return seated;
  // berdiri: tangan terangkat "bukan bolos" lalu meraih tas di lantai kanan
  const grab = seg(f, BEATS.bagGrab[0], BEATS.bagGrab[1]);
  const innocent = seg(f, 224, 242) * (1 - seg(f, 248, 266));
  const pat = seg(f, BEATS.patLaptop[0], BEATS.patLaptop[0] + 12) * (1 - seg(f, BEATS.patLaptop[1] - 10, BEATS.patLaptop[1] + 8));
  const standing = makePose({
    x: 0, z: 1.3, turn: Math.PI + 0.06 * Math.sin(f * 0.06) + 0.1 * grab, seated: false,
    hipsY: 1.1 + spring(f, 254, 0.02, 0.5, 15),
    hipsDX: 0.05 * grab, hipsDZ: 0,
    handR: [0.52 + 0.34 * innocent + mR[0], 0.05 + 0.62 * innocent - 0.5 * grab + 0.42 * seg(f, 268, 292) + mR[1],
      0.34 + 0.3 * innocent + 0.1 * grab + mR[2]],
    handL: [-0.52 - 0.34 * innocent + mL[0], 0.05 + 0.62 * innocent + 0.5 * pat + mL[1],
      0.34 + 0.3 * innocent + 0.68 * pat + mL[2]],
    headTurn: Math.PI + 0.16 * Math.sin(f * 0.42) * innocent - 0.25 * grab + 0.1 * pat,
    tilt: 0.05 * Math.sin(f * 0.3) * innocent, dy: 0.01,
    face: rakaFace(f), breathePhase: f,
  });
  if (f < BEATS.walkSide) return mixPose(seated, standing, seg(f, BEATS.stand[0], BEATS.stand[1]));
  // jalan: menyamping di belakang meja (kursi sudah mundur), lalu ke depan
  // lewat celah antara meja Raka dan meja Sinta — bebas tabrakan
  const side = f < BEATS.walkFront;
  const w = stepWalk(side ? WALK_SIDE : WALK_FRONT, f);
  const turn = side ? mix(Math.PI, -Math.PI / 2 + Math.PI * 2, seg(f, 308, 330)) - Math.PI * 2 + Math.PI * 2 * 0
    : mix(3 * Math.PI / 2, Math.PI, seg(f, 342, 368));
  const wTurn = side ? mix(Math.PI, 3 * Math.PI / 2, seg(f, 308, 332)) : turn;
  const swing = 0.26 * w.forwardR;
  const walking: Pose3 = { hips: w.hips, turn: wTurn, lean: [0, 0], bend: [0, 0], coat: 0,
    head: { turn: mix(wTurn, Math.PI - 0.3, seg(f, 356, 392)), tilt: 0.02, dy: 0, faceY: FACE.faceY },
    footR: w.footR, footL: w.footL,
    handR: local(w.hips, wTurn, 0.56, -0.16, 0.3),                    // tas di tangan kanan, stabil
    handL: local(w.hips, wTurn, -0.54, -0.08, 0.32 + swing),
    elbowPoleR: dl(wTurn, 0.85, -0.35, -0.45), elbowPoleL: dl(wTurn, -0.85, -0.35, -0.45),
    kneePoleR: dl(wTurn, 0.15, -0.05, 1), kneePoleL: dl(wTurn, -0.15, -0.05, 1),
    face: rakaFace(f) };
  if (f < 386) return f < 320 ? mixPose(standing, walking, seg(f, 308, 320)) : walking;
  // membeku: berhenti di depan meja, menoleh ke bos, senyum kaku, gemetar halus
  const tremble = seg(f, BEATS.freeze, BEATS.freeze + 24);
  const frozen = makePose({
    x: -0.79, z: 0.06, turn: Math.PI - 0.34, seated: false,
    hipsY: 1.1 + spring(f, BEATS.freeze, -0.018, 0.55, 16),
    hipsDX: 0.006 * Math.sin(f * 0.85) * tremble, hipsDZ: 0,
    handR: [0.56 + 0.008 * Math.sin(f * 0.9) * tremble, -0.16, 0.3],
    handL: [-0.5, 0.12 + 0.3 * seg(f, 392, 408), 0.42 + 0.2 * seg(f, 392, 408)],
    headTurn: Math.PI - 0.48 + 0.01 * Math.sin(f * 0.7) * tremble,
    tilt: 0.06, dy: 0.015, face: rakaFace(f), breathePhase: f,
  });
  return mixPose(walking, frozen, seg(f, 386, BEATS.freeze));
}
/** Tas: di lantai samping kursi -> terangkat mengikuti tangan kanan Raka. */
export function rakaBag(F: number): { pos: [number, number, number]; rotZ: number } {
  const f = clampRange(F, 0, FRAMES - 1);
  const home: [number, number, number] = [0.58, 0.23, 1.42];
  if (f < BEATS.bagGrab[0] + 8) return { pos: home, rotZ: 0.04 };
  const p = rakaPose(f);
  const hand: [number, number, number] = [p.handR[0] * D_SCALE, p.handR[1] * D_SCALE - 0.3, p.handR[2] * D_SCALE];
  const t = seg(f, BEATS.bagGrab[0] + 8, BEATS.bagGrab[1] + 14);
  return { pos: [mix(home[0], hand[0], t), mix(home[1], hand[1], t) + Math.sin(t * Math.PI) * 0.12,
      mix(home[2], hand[2], t)],
    rotZ: 0.1 * Math.sin(f * 0.3) * seg(f, 308, 340) * (1 - seg(f, 386, 410)) + spring(f, BEATS.freeze, 0.06, 0.5, 16) };
}
/** Kursi Raka mundur + berputar saat ia berdiri (jalur menyamping bebas). */
export function rakaChair(F: number): { pos: [number, number, number]; ry: number } {
  const t = seg(F, 226, 258);
  return { pos: [0.12 * t, 0, 1.5 + 0.34 * t], ry: -0.42 * t };
}

// ---------- BOS & SINTA: tetap duduk menempel kursi, mengetik ----------
function seatedWorker(F: number, x: number, phase: number, look: number, lookSpan: [number, number],
  face: (f: number) => Face, point = 0): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const tap = Math.sin(f * 0.8 + phase) * 0.032;
  const glance = seg(f, lookSpan[0], lookSpan[0] + 22) * (1 - seg(f, lookSpan[1] - 18, lookSpan[1] + 14));
  const speak = point * seg(f, BEATS.speech[0] + 4, BEATS.speech[0] + 22) * (1 - seg(f, BEATS.speech[1] - 16, BEATS.speech[1] + 10));
  return makePose({
    x: x + 0.012 * Math.sin(f * 0.06 + phase), z: 1.38, turn: Math.PI + look * 0.35 * glance, seated: true,
    hipsY: 0.94 + 0.006 * Math.sin(f * 0.24 + phase),
    hipsDX: 0.016 * Math.sin(f * 0.07 + phase), hipsDZ: 0.008 * Math.sin(f * 0.05 + phase),
    handR: [0.34 + 0.5 * speak, 0.7 + tap + 0.34 * speak + 0.05 * Math.sin(f * 0.9) * speak, 0.92 + 0.1 * speak],
    handL: [-0.34, 0.7 - tap + 0.1 * speak, 0.92],
    headTurn: Math.PI + look * glance + 0.04 * Math.sin(f * 0.09 + phase),
    tilt: 0.04 * Math.sin(f * 0.11 + phase) - 0.05 * speak, dy: -0.04 + 0.05 * glance,
    face: face(f), breathePhase: f + phase * 20,
  });
}
export const bosPose = (F: number): Pose3 => seatedWorker(F, 1.6, 2.1, 0.48, [348, 470], (f) => {
  const speaking = f >= BEATS.speech[0] && f <= BEATS.speech[1];
  const face = speaking
    ? { ...FACES.smug, mouth: "laugh" as const, mouthOpen: Math.sin(f * 0.85) > 0 ? 0.62 : 0.18 }
    : faceChange(FACES.focus, FACES.smug, seg(f, 348, 372));
  return { ...face, blink: blinkAt(f, [80, 210, 340, 478]) };
}, 1);
export const sintaPose = (F: number): Pose3 => seatedWorker(F, -1.6, 4.4, -0.42, [330, 455], (f) => {
  const face = faceChange(FACES.neutral, FACES.focus, seg(f, 360, 392));
  return { ...face, blink: blinkAt(f, [55, 185, 315, 465]) };
});
export const workerSquash = (phase: number) => (F: number) =>
  clampRange(1 + 0.009 * Math.sin(F * 0.13 + phase) + 0.005 * Math.sin(F * 0.31 + phase), 0.95, 1.05);
export { splineAt };
