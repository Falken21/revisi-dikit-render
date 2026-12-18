// Kantor Ep.4 B2 · acting Gen3D (prompt Falken): Raka tetap duduk lembur
// pura-pura (scroll HP bawah meja, ketik dramatis, lelah malam), bapak
// berkumis kiri mengangguk + acung jempol lalu pulang, perempuan pink
// kanan berdiri merapikan tas lalu pulang. Duduk menempel kursi, jalur
// jalan bebas tabrakan, kaki menapak.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange, mix, mix3, stepWalk, type StepPlan } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { ANKLE_D, D_SCALE, FACE, FRAMES, BEATS, clampRange, seg, splineAt } from "./layout";

const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string; glasses?: boolean }
// RAKA: rompi hijau teal strip putih vertikal, kemeja putih (panel), celana gelap
export const RAKA: CastMember = { id: "raka", pants: "#2e3a46", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#26221f", theta: 0.72 },
    clothes: [{ t: "plain", color: "#0e9a8b" }, { t: "band", s0: 0.3, s1: 0.44, color: "#0b6e63" },
      { t: "panel", s0: 0.52, s1: 1.02, a: 0.34, color: "#f4f1e6" },
      { t: "tail", ang: 0, s0: 0.52, s1: 1.0, width: 0.1, color: "#ffffff" }] } };
// BAPAK: kumis, rambut putih, kacamata, jas gelap, dasi merah (meja kiri layar, x=+1.6)
export const BAPAK: CastMember = { id: "bapak", pants: "#1d2740", shoes: "#3a2417", glasses: true,
  style: { ...BASE, width: 1.13, hat: null, hair: { color: "#e8e8ec", theta: 0.92 },
    mark: { t: "mustache" },
    clothes: [{ t: "plain", color: "#26355e" }, { t: "open", s0: 0.42, s1: 1.28, a0: 0.1, a1: 0.3, inner: "#f7f3e8" },
      { t: "tail", ang: 0, s0: 0.5, s1: 1.18, width: 0.13, color: "#d63a2e" },
      { t: "buttons", ang: 0.52, s0: 0.6, s1: 0.92, n: 2, r: 0.038, color: "#f2b92e" }] } };
// PEREMPUAN: baju pink, rambut gelap (meja kanan layar, x=-1.6)
export const PEREMPUAN: CastMember = { id: "perempuan", pants: "#43304a", shoes: "#5d1636",
  style: { ...BASE, hat: null, hair: { color: "#33241c", theta: 0.8, fall: { phi: 0.7, width: 0.34, length: 0.5 } },
    ponytail: { color: "#33241c", band: "#f2b92e", az: -2.5, length: 0.52 }, earring: { side: 1, color: "#f2b92e" },
    clothes: [{ t: "plain", color: "#e87fae" }, { t: "band", s0: 0.3, s1: 0.44, color: "#c2337b" },
      { t: "panel", s0: 0.56, s1: 1.04, a: 0.3, color: "#ffd9ec" }] } };

export const FACES: Record<string, Face> = {
  neutral: { eyes: "O", mouth: "smile", eyesY: 0.02 },
  happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.55, brows: { ang: 0.14, height: 0.04 }, eyesY: 0.02 },
  focus: { eyes: "moon", lid: 0.3, mouth: "line", brows: { ang: -0.05, height: 0 }, eyesY: 0.03 },
  smug: { eyes: "moon", lid: 0.5, mouth: "smirk", brows: { ang: -0.1, height: 0 }, eyesY: 0.03 },
  stiff: { eyes: "O", mouth: "smile", mouthScale: 0.62, brows: { ang: 0.28, height: 0.1 }, eyesY: 0.03 },
  tired: { eyes: "moon", lid: 0.62, mouth: "line", brows: { ang: 0.18, height: 0.02 }, eyesY: 0.03 },
  serious: { eyes: "moon", lid: 0.22, mouth: "line", brows: { ang: -0.34, height: -0.03 }, eyesY: 0.03 },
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
function walkPose(plan: StepPlan, F: number, face: Face, bagSide: 1 | -1, headTurn?: number): Pose3 {
  const w = stepWalk(plan, F);
  const turn = plan.heading + Math.PI; // stepWalk heading: arah jalan; turn karakter menghadap kamera-nya
  const swing = 0.26 * w.forwardR;
  return { hips: w.hips, turn, lean: [0, 0], bend: [0, 0], coat: 0,
    head: { turn: headTurn ?? turn, tilt: 0.02, dy: 0, faceY: FACE.faceY },
    footR: w.footR, footL: w.footL,
    handR: local(w.hips, turn, 0.56, bagSide > 0 ? -0.16 : -0.08, 0.3 + (bagSide > 0 ? 0 : swing)),
    handL: local(w.hips, turn, -0.54, bagSide < 0 ? -0.16 : -0.08, 0.32 + (bagSide < 0 ? 0 : -swing)),
    elbowPoleR: dl(turn, 0.85, -0.35, -0.45), elbowPoleL: dl(turn, -0.85, -0.35, -0.45),
    kneePoleR: dl(turn, 0.15, -0.05, 1), kneePoleL: dl(turn, -0.15, -0.05, 1),
    face };
}

// ---------- RAKA: duduk sepanjang bagian ----------
function rakaFace(F: number): Face {
  let face = faceChange(FACES.focus, FACES.stiff, seg(F, 118, 140));            // senyum tipis kaku
  face = faceChange(face, FACES.neutral, seg(F, 190, 212));                     // scroll santai
  face = faceChange(face, FACES.serious, seg(F, 272, 292));                     // pura-pura serius
  face = faceChange(face, FACES.stiff, seg(F, 350, 368));                       // senyum gugup ke bapak
  face = faceChange(face, FACES.tired, seg(F, 408, 448));                       // lelah malam
  return { ...face, blink: Math.max(blinkAt(F, [55, 150, 235, 320, 405, 478]), face.blink ?? 0) };
}
export const rakaSquash = (F: number) => clampRange(1
  + 0.008 * Math.sin(F * 0.11)
  + spring(F, 330, -0.03, 0.5, 13)                                // betulkan posisi duduk
  + 0.005 * Math.sin(F * 0.42) * seg(F, 270, 300) * (1 - seg(F, 345, 375)) // ketik dramatis
  - 0.02 * seg(F, 408, 460), 0.9, 1.1);                           // merosot lelah
export const rakaHairLag = (F: number) => clampRange(
  0.05 * Math.sin(F * 0.3) * seg(F, 270, 300) * (1 - seg(F, 345, 380)), -0.25, 0.25);

export function rakaPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const micro = (ph: number): V3 => [0.02 * Math.sin(f * 0.15 + ph), 0.028 * Math.sin(f * 0.19 + ph), 0.016 * Math.sin(f * 0.12 + ph)];
  const mR = micro(1), mL = micro(3);
  const phoneT = seg(f, BEATS.phone[0], BEATS.phone[0] + 16) * (1 - seg(f, BEATS.phone[1] - 10, BEATS.phone[1] + 8));
  const typeT = seg(f, 268, 282) * (1 - seg(f, 344, 360));
  const tiredT = seg(f, 405, 455);
  const tapSlow = Math.sin(f * 0.8) * 0.032;
  const tapFast = Math.sin(f * 1.7) * 0.075 * typeT + Math.sin(f * 2.3 + 1) * 0.04 * typeT;
  const scroll = Math.sin(f * 0.55) * 0.045 * phoneT;
  // melirik jam (shot2), melirik kiri-kanan mengawasi (shot3), ke bapak (shot4c)
  const glanceClock = seg(f, 132, 150) * (1 - seg(f, 168, 184));
  const glanceAround = Math.sin(f * 0.09) * 0.16 * phoneT;
  const glanceBapak = seg(f, 348, 364) * (1 - seg(f, 384, 402));
  const nodTired = Math.max(0, Math.sin(f * 0.07)) * 0.05 * tiredT;
  return makePose({
    x: 0, z: 1.38, turn: Math.PI + 0.03 * Math.sin(f * 0.05), seated: true,
    hipsY: 0.94 - 0.035 * tiredT + spring(f, 330, 0.018, 0.5, 13),
    hipsDX: 0.014 * Math.sin(f * 0.07) + 0.03 * phoneT, hipsDZ: 0.01 * Math.sin(f * 0.06 + 1),
    // kedua tangan mengangkat HP sampai depan wajah (layar menghadap wajah,
    // scroll jempol kanan); lalu turun ketik dramatis
    handR: [0.34 + mR[0] - 0.02 * phoneT + 0.1 * typeT * Math.sin(f * 0.9),
      0.7 + tapSlow * (1 - phoneT) + tapFast + mR[1] + 0.52 * phoneT + scroll * 0.4 - 0.06 * tiredT,
      0.92 + mR[2] - 0.16 * phoneT + 0.06 * typeT],
    handL: [-0.34 + mL[0] + 0.02 * phoneT,
      0.7 - tapSlow * (1 - phoneT) - tapFast * 0.8 + mL[1] + 0.52 * phoneT - 0.06 * tiredT,
      0.92 + mL[2] - 0.16 * phoneT],
    headTurn: Math.PI + 0.05 * Math.sin(f * 0.08) - 0.34 * glanceClock + glanceAround + 0.4 * glanceBapak,
    tilt: 0.03 * Math.sin(f * 0.1) + 0.1 * phoneT + 0.06 * tiredT,
    dy: -0.05 + 0.09 * glanceClock + 0.02 * phoneT - 0.07 * tiredT - nodTired,
    face: rakaFace(f), breathePhase: f,
  });
}
/** HP di tangan kiri Raka saat shot 3 (dunia, meter). */
export function rakaPhone(F: number): { pos: [number, number, number]; visible: boolean } {
  const f = clampRange(F, 0, FRAMES - 1);
  const p = rakaPose(f);
  // HP tepat di depan wajah di antara kedua tangan
  return { pos: [p.handL[0] * D_SCALE + 0.16, p.handL[1] * D_SCALE + 0.08, p.handL[2] * D_SCALE - 0.02],
    visible: f >= BEATS.phone[0] - 6 && f <= BEATS.phone[1] + 8 };
}

// ---------- BAPAK (kiri): duduk, angguk, jempol, lalu pulang ----------
const BAPAK_WALK_SIDE: StepPlan = { f0: BEATS.bapakWalk, origin: [3.2, 2.76], heading: Math.PI / 2,
  L: 0.72, width: 0.17, steps: 4, height: 1.08, drop: 0.09 };
const BAPAK_WALK_FRONT: StepPlan = { f0: BEATS.bapakWalk + 42, origin: [5.5, 2.76], heading: Math.PI,
  L: 0.78, width: 0.17, steps: 6, height: 1.08, drop: 0.09 };
export function bapakPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const tap = Math.sin(f * 0.78 + 2.1) * 0.032;
  const nod = Math.max(0, Math.sin((f - BEATS.nod[0]) * 0.4)) *
    seg(f, BEATS.nod[0], BEATS.nod[0] + 10) * (1 - seg(f, BEATS.nod[1] - 8, BEATS.nod[1] + 8));
  const thumb = seg(f, BEATS.thumbsUp[0], BEATS.thumbsUp[0] + 14) * (1 - seg(f, BEATS.thumbsUp[1] - 6, BEATS.thumbsUp[1] + 10));
  const lookRaka = seg(f, 120, 142) * (1 - seg(f, 172, 190)) + seg(f, 344, 360) * (1 - seg(f, 386, 404));
  const face: Face = { ...(thumb > 0.4 || nod > 0.35 ? FACES.happy : FACES.focus),
    blink: blinkAt(f, [70, 200, 310, 440]) };
  const seated = makePose({
    x: 1.6, z: 1.38, turn: Math.PI + 0.3 * Math.min(1, lookRaka), seated: true,
    hipsY: 0.94 + 0.006 * Math.sin(f * 0.24 + 2.1),
    hipsDX: 0.016 * Math.sin(f * 0.07 + 2.1), hipsDZ: 0.008 * Math.sin(f * 0.05 + 2.1),
    handR: [0.34, 0.7 + tap, 0.92],
    // tangan kiri terangkat wajar di samping wajah ke arah Raka (tidak
    // tertutup monitornya), lengan utuh dari bahu, tanpa prop aneh
    handL: [-0.34 - 0.51 * thumb, 0.7 - tap + 0.65 * thumb + 0.05 * Math.sin(f * 0.8) * thumb, 0.92 - 0.37 * thumb],
    headTurn: Math.PI + 0.48 * Math.min(1, lookRaka) + 0.04 * Math.sin(f * 0.09 + 2.1),
    tilt: 0.04 * Math.sin(f * 0.11 + 2.1) + 0.14 * nod, dy: -0.04 - 0.17 * nod + 0.05 * Math.min(1, lookRaka),
    face, breathePhase: f + 42,
  });
  if (f < BEATS.bapakStand[0]) return seated;
  const standing = makePose({
    x: 1.6, z: 1.34, turn: Math.PI + 0.35, seated: false, hipsY: 1.1,
    handR: [0.52, -0.1, 0.3], handL: [-0.52, -0.08, 0.32],
    headTurn: Math.PI + 0.4, dy: 0.01, face: FACES.neutral, breathePhase: f + 42,
  });
  if (f < BEATS.bapakWalk) return mixPose(seated, standing, seg(f, BEATS.bapakStand[0], BEATS.bapakStand[1]));
  const walking = walkPose(f < BEATS.bapakWalk + 42 ? BAPAK_WALK_SIDE : BAPAK_WALK_FRONT, f, FACES.neutral, 1);
  return f < BEATS.bapakWalk + 14 ? mixPose(standing, walking, seg(f, BEATS.bapakWalk, BEATS.bapakWalk + 14)) : walking;
}

// ---------- PEREMPUAN (kanan): duduk -> berdiri rapikan tas -> pulang ----------
const WOMAN_WALK_SIDE: StepPlan = { f0: BEATS.womanWalkSide, origin: [-3.2, 2.76], heading: -Math.PI / 2,
  L: 0.72, width: 0.17, steps: 3, height: 1.08, drop: 0.09 };
const WOMAN_WALK_FRONT: StepPlan = { f0: BEATS.womanWalkFront, origin: [-4.78, 2.76], heading: Math.PI,
  L: 0.78, width: 0.17, steps: 6, height: 1.08, drop: 0.09 };
export function perempuanPose(F: number): Pose3 {
  const f = clampRange(F, 0, FRAMES - 1);
  const tap = Math.sin(f * 0.82 + 4.4) * 0.032;
  const seated = makePose({
    x: -1.6, z: 1.38, turn: Math.PI - 0.04 * Math.sin(f * 0.06 + 4), seated: true,
    hipsY: 0.94 + 0.006 * Math.sin(f * 0.26 + 4.4) - antic(f, BEATS.womanStand[0], 0.03, 8),
    hipsDX: 0.016 * Math.sin(f * 0.07 + 4.4), hipsDZ: 0.008 * Math.sin(f * 0.05 + 4.4),
    handR: [0.34, 0.7 + tap, 0.92], handL: [-0.34, 0.7 - tap, 0.92],
    headTurn: Math.PI - 0.3 * seg(f, 8, 22), tilt: 0.04 * Math.sin(f * 0.11 + 4.4), dy: -0.03,
    face: { ...FACES.happy, blink: blinkAt(f, [40, 130]) }, breathePhase: f + 88,
  });
  if (f < BEATS.womanStand[0]) return seated;
  const pack = seg(f, 30, 46) * (1 - seg(f, 48, 60)); // merapikan tas di meja
  const standing = makePose({
    x: -1.6, z: 1.34, turn: Math.PI - 0.18, seated: false,
    hipsY: 1.1 + spring(f, BEATS.womanStand[1], 0.02, 0.5, 14),
    handR: [0.5 + 0.1 * pack, -0.05 + 0.45 * pack + 0.06 * Math.sin(f * 0.9) * pack, 0.34 + 0.4 * pack],
    handL: [-0.5, -0.05 + 0.4 * pack, 0.34 + 0.42 * pack],
    headTurn: Math.PI - 0.22, tilt: 0.05, dy: 0.01 - 0.06 * pack,
    face: { ...FACES.happy, blink: blinkAt(f, [40, 130]) }, breathePhase: f + 88,
  });
  if (f < BEATS.womanWalkSide) return mixPose(seated, standing, seg(f, BEATS.womanStand[0], BEATS.womanStand[1]));
  const side = f < BEATS.womanWalkFront;
  const walking = walkPose(side ? WOMAN_WALK_SIDE : WOMAN_WALK_FRONT, f, FACES.happy, -1);
  if (f < BEATS.womanWalkSide + 14)
    return mixPose(standing, walking, seg(f, BEATS.womanWalkSide, BEATS.womanWalkSide + 14));
  return walking;
}
/** Tas perempuan: di lantai samping mejanya -> mengikuti tangan kanan. */
export function perempuanBag(F: number): { pos: [number, number, number]; rotZ: number } {
  const f = clampRange(F, 0, FRAMES - 1);
  const home: [number, number, number] = [-2.18, 0.23, 1.42];
  if (f < 44) return { pos: home, rotZ: 0.04 };
  const p = perempuanPose(f);
  const hand: [number, number, number] = [p.handR[0] * D_SCALE, p.handR[1] * D_SCALE - 0.3, p.handR[2] * D_SCALE];
  const t = seg(f, 44, 66);
  return { pos: [mix(home[0], hand[0], t), mix(home[1], hand[1], t) + Math.sin(t * Math.PI) * 0.14,
      mix(home[2], hand[2], t)],
    rotZ: 0.09 * Math.sin(f * 0.3) * seg(f, 60, 90) };
}
export const workerSquash = (phase: number) => (F: number) =>
  clampRange(1 + 0.009 * Math.sin(F * 0.13 + phase) + 0.005 * Math.sin(F * 0.31 + phase), 0.95, 1.05);
export { splineAt };
