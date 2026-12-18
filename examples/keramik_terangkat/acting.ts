// Acting keramik: jalan masuk, kaget melompat mundur, jongkok mengetuk
// keramik kopong, menunjuk celah, pegang kepala saat tenda naik.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { D_SCALE, FACE, FRAMES, clampRange, seg, shotAt } from "./layout";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string }
const plain = (color: string, panel: string, band: string) => [
  { t: "plain", color } as const, { t: "band", s0: 0.3, s1: 0.44, color: band } as const,
  { t: "panel", s0: 0.52, s1: 1.02, a: 0.32, color: panel } as const];
const straw = (band: string) => ({ t: "straw", color: "#e8cf8f", band } as const);

export const OWNER: CastMember = { id: "pemilik", pants: "#26303a", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#1e1a16", theta: 0.55 },
    clothes: plain("#0e7a6e", "#ffffff", "#0a5a50") } };
export const WIFE: CastMember = { id: "istri", pants: "#5b3a6e", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#3a2a1c", theta: 0.72, spikes: 3, tufts: 2 },
    clothes: plain("#f06ba8", "#ffe6f2", "#c94a82") } };
export const KID: CastMember = { id: "anak", pants: "#2f62c9", shoes: "#d63a2e",
  style: { ...BASE, hat: null, hair: { color: "#1e1a16", theta: 0.6, spikes: 4, tufts: 2 },
    clothes: plain("#f2b92e", "#fff6dc", "#c98a12") } };

export const FACES: Record<string, Face> = {
  smile: { eyes: "O", mouth: "smile", eyesY: 0.02 },
  happy: { eyes: "arc", mouth: "laugh", mouthOpen: 0.7, brows: { ang: 0.16, height: 0.05 }, eyesY: 0.02 },
  laugh: { eyes: "arc", mouth: "laugh", mouthOpen: 0.95, brows: { ang: 0.2, height: 0.06 }, eyesY: 0.02 },
  focus: { eyes: "moon", lid: 0.38, mouth: "line", brows: { ang: -0.22, height: -0.01 }, eyesY: 0.03 },
  scared: { eyes: "O", mouth: "o", mouthOpen: 0.75, brows: { ang: 0.42, height: 0.09 }, eyesY: 0.02 },
  watch: { eyes: "O", mouth: "line", brows: { ang: -0.05, height: 0.01 }, eyesY: 0.02 },
};
const dl = (turn: number, right: number, up: number, front: number): V3 => local([0, 0, 0], turn, right, up, front);
export interface PoseSpec {
  x: number; z: number; turn: number; hipsY: number;
  handR: V3; handL: V3; hipsDX?: number; hipsDZ?: number;
  headTurn?: number; tilt?: number; dy?: number; face: Face; breathePhase?: number;
  groundY?: number; lean?: [number, number]; bend?: [number, number];
  footR?: V3; footL?: V3; // offset lokal (right, up dari tanah, front) satuan D
}
export function makePose(s: PoseSpec): Pose3 {
  const xD = s.x / D_SCALE, zD = s.z / D_SCALE;
  const breathe = Math.sin((s.breathePhase ?? 0) * 0.11) * 0.009;
  const hips: V3 = [xD + (s.hipsDX ?? 0), s.hipsY + breathe, zD + (s.hipsDZ ?? 0)];
  const gY = ((s.groundY ?? 0) + 0.017) / D_SCALE;
  const foot = (side: 1 | -1, off?: V3) => {
    const o = off ?? [0.26 * side, 0, 0];
    return { p: local([xD, gY, zD], s.turn, o[0], o[1], o[2]) as V3,
      heading: s.turn - 0.1 * side, toe: 0 };
  };
  return {
    hips, turn: s.turn, lean: s.lean ?? [0, 0], bend: s.bend ?? [0, 0], coat: 0,
    head: { turn: s.headTurn ?? s.turn, tilt: (s.tilt ?? 0) * 0.4, dy: s.dy ?? 0, faceY: FACE.faceY },
    footR: foot(1, s.footR), footL: foot(-1, s.footL),
    handR: local(hips, s.turn, ...s.handR), handL: local(hips, s.turn, ...s.handL),
    elbowPoleR: dl(s.turn, 0.85, -0.35, -0.45), elbowPoleL: dl(s.turn, -0.85, -0.35, -0.45),
    kneePoleR: dl(s.turn, 0.14, -0.05, 1), kneePoleL: dl(s.turn, -0.14, -0.05, 1),
    face: s.face,
  };
}
const spring = (F: number, at: number, amp: number, freq = 0.5, decay = 15) =>
  F < at ? 0 : amp * Math.exp(-(F - at) / decay) * Math.sin((F - at) * freq);
const micro = (f: number, ph: number): V3 =>
  [0.03 * Math.sin(f * 0.17 + ph), 0.04 * Math.sin(f * 0.21 + ph), 0.025 * Math.sin(f * 0.13 + ph)];
const clampF = (F: number) => clampRange(F, 0, FRAMES - 1);

const FLOOR = 0.62; // permukaan keramik dunia
export function ownerPose(F: number): Pose3 {
  const f = clampF(F), shot = shotAt(f);
  if (shot === 1) {
    // jalan dari pintu kiri ke tengah, keramik pop f=48, lompat mundur kaget
    const walk = seg(f, 0, 46);
    const pop = seg(f, 48, 58);
    const stepPh = f * 0.55;
    const moving = 1 - pop;
    return makePose({
      x: -2.7 + 1.55 * walk - 0.45 * pop, z: 1.55, turn: Math.PI / 2 - 0.5 * pop,
      hipsY: 1.95 + 0.045 * Math.abs(Math.sin(stepPh)) * moving + 0.34 * Math.sin(pop * Math.PI) + spring(f, 58, -0.05, 0.6, 11),
      lean: [0.16 * moving - 0.34 * pop, 0], bend: [0.08 * moving, 0],
      footR: [0.26, 0.15 * Math.max(0, Math.sin(stepPh)) * moving + 0.2 * Math.sin(pop * Math.PI), 0.34 * Math.sin(stepPh) * moving - 0.25 * pop],
      footL: [-0.26, 0.15 * Math.max(0, -Math.sin(stepPh)) * moving + 0.2 * Math.sin(pop * Math.PI), -0.34 * Math.sin(stepPh) * moving + 0.18 * pop],
      handR: [0.55 + 0.28 * Math.sin(stepPh) * moving + 0.3 * pop, 0.32 + 0.85 * pop, 0.45],
      handL: [-0.55 - 0.28 * Math.sin(stepPh) * moving - 0.3 * pop, 0.32 + 0.75 * pop, 0.45],
      headTurn: Math.PI / 2 - 0.35 * pop, tilt: 0.18 * pop,
      face: { ...faceChange(FACES.smile, FACES.scared, pop), blink: blinkAt(f, [30, 90]) },
      breathePhase: f, groundY: FLOOR,
    });
  }
  if (shot <= 3) {
    // jongkok mengetuk keramik: tak tak siklus, lalu menunjuk potongan
    const kneel = seg(f, 66, 84);
    const tapCyc = ((f - 84) % 22) / 22;
    const tap = shot === 2 ? Math.pow(0.5 + 0.5 * Math.sin(tapCyc * Math.PI * 2 - Math.PI / 2), 1.6) : 0;
    const point = shot === 3 ? seg(f, 150, 172) : 0;
    return makePose({
      x: -1.35 + 0.25 * point, z: 1.15, turn: Math.PI + 0.55 - 0.4 * point,
      hipsY: 1.95 - 0.62 * kneel + 0.1 * point,
      lean: [0, -0.3 * kneel + 0.12 * point], bend: [0, -0.2 * kneel],
      footR: [0.34, 0, 0.34 * kneel], footL: [-0.34, 0, -0.22 * kneel],
      handR: [0.32, 0.25 - 0.85 * kneel - 0.3 * tap + 0.75 * point, 0.62],
      handL: [-0.42, 0.2 - 0.35 * kneel, 0.52],
      headTurn: Math.PI + 0.55, tilt: 0.07 * Math.sin(f * 0.22), dy: -0.05 * kneel,
      face: { ...faceChange(FACES.scared, FACES.focus, kneel), blink: blinkAt(f, [120, 185]) },
      breathePhase: f, groundY: FLOOR,
    });
  }
  if (shot <= 5) {
    // berdiri menunjuk matahari/celah, tangan mengikuti klaim
    const up = shot === 4 ? seg(f, 210, 232) * (1 - seg(f, 248, 264)) : 0;
    const down = shot === 5 ? seg(f, 276, 298) : 0;
    return makePose({
      x: -1.7, z: 1.7, turn: Math.PI + 0.35,
      hipsY: 1.95 + 0.025 * Math.abs(Math.sin(f * 0.3)),
      hipsDX: 0.04 * Math.sin(f * 0.3),
      handR: [0.5 + 0.3 * up, 0.35 + 0.95 * up - 0.55 * down, 0.55],
      handL: [-0.48, 0.3 + 0.2 * Math.sin(f * 0.3 + 1), 0.5],
      headTurn: Math.PI + 0.35 - 0.45 * up + 0.3 * down, tilt: 0.1 * Math.sin(f * 0.26),
      face: { ...FACES.watch, blink: blinkAt(f, [240, 310]) },
      breathePhase: f, groundY: FLOOR,
    });
  }
  // shot 6-8: pegang kepala kaget, lalu jongkok menatap tenda keramik
  const shock = seg(f, 340, 362);
  const kneel2 = seg(f, 438, 466);
  return makePose({
    x: -1.55 + 0.35 * kneel2, z: 1.45, turn: Math.PI + 0.45,
    hipsY: 1.95 + 0.05 * shock * (1 - kneel2) - 0.58 * kneel2,
    lean: [0, -0.26 * kneel2], bend: [0, -0.16 * kneel2],
    footR: [0.32, 0, 0.3 * kneel2], footL: [-0.32, 0, -0.2 * kneel2],
    handR: [0.42, 0.35 + 1.05 * shock * (1 - kneel2) - 0.75 * kneel2, 0.5],
    handL: [-0.42, 0.35 + 1.0 * shock * (1 - kneel2) - 0.45 * kneel2, 0.5],
    headTurn: Math.PI + 0.45, tilt: 0.16 * shock * (1 - kneel2), dy: -0.04 * kneel2,
    face: { ...faceChange(FACES.scared, FACES.watch, kneel2), blink: blinkAt(f, [380, 460]) },
    breathePhase: f, groundY: FLOOR,
  });
}
export function wifePose(F: number): Pose3 {
  const f = clampF(F), shot = shotAt(f);
  const bob = Math.abs(Math.sin(f * 0.4 + 2));
  const point = shot >= 6 ? seg(f, 348, 372) : seg(f, 54, 72) * (1 - seg(f, 120, 145));
  return makePose({
    x: 1.85, z: 2.15, turn: Math.PI - 0.45,
    hipsY: 1.93 + 0.04 * bob,
    hipsDX: 0.045 * Math.sin(f * 0.4 + 2),
    handR: [0.48 + 0.32 * point, 0.35 + 0.7 * point + 0.18 * bob, 0.52],
    handL: [-0.48, 0.32 + 0.55 * point, 0.5],
    headTurn: Math.PI - 0.45 - 0.25 * point, tilt: 0.13 * Math.sin(f * 0.4 + 2),
    face: { ...faceChange(FACES.watch, FACES.scared, point * 0.8), blink: blinkAt(f, [150, 300, 440]) },
    breathePhase: f + 30, groundY: FLOOR,
  });
}
export function kidPose(F: number): Pose3 {
  const f = clampF(F), shot = shotAt(f);
  const hop = shot >= 7 ? Math.pow(Math.max(0, Math.sin((f - 400) * 0.36)), 2) * 0.14 : 0;
  const bob = Math.abs(Math.sin(f * 0.48 + 4));
  return makePose({
    x: 2.65, z: 1.35, turn: Math.PI - 0.7,
    hipsY: 1.82 + 0.045 * bob + hop,
    hipsDX: 0.05 * Math.sin(f * 0.48 + 4),
    footR: [0.24, hop * 1.6, 0.05], footL: [-0.24, hop * 1.6, -0.04],
    handR: [0.48, 0.4 + 0.3 * bob + 0.5 * hop, 0.5],
    handL: [-0.48, 0.35 + 0.24 * Math.sin(f * 0.48 + 5), 0.5],
    headTurn: Math.PI - 0.7, tilt: 0.15 * Math.sin(f * 0.48 + 4),
    face: { ...faceChange(FACES.watch, FACES.happy, shot >= 7 ? 1 : 0.3), blink: blinkAt(f, [200, 420]) },
    breathePhase: f + 60, groundY: FLOOR,
  });
}
export const squashOf = (F: number, ph: number) => clampRange(
  1 + 0.018 * Math.sin(F * 0.27 + ph) + spring(F, 58, -0.05, 0.6, 11)
  + 0.01 * Math.sin(F * 0.11 + ph), 0.88, 1.12);
