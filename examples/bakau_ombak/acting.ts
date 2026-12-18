// Acting Gen3D bakau ombak: kata kerja literal — menanam bibit, memalu
// patok, melompat parit, terpeleset lumpur overshoot, tertawa beda fase.
// Spline/antisipasi/overshoot/squash, kaki menapak, hadap searah gerak.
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

// A penanam utama: kaos teal + topi jerami
export const PLANTER: CastMember = { id: "penanam", pants: "#4a3421", shoes: "#26221f",
  style: { ...BASE, hat: straw("#0e7a6e"), hair: { color: "#1e1a16", theta: 0.5 },
    clothes: plain("#0e7a6e", "#e6fff8", "#0a5a50") } };
// B pemalu patok: kaos oranye, kumis
export const HAMMER: CastMember = { id: "pemalu", pants: "#26303a", shoes: "#17130f",
  style: { ...BASE, width: 1.08, hat: null, hair: { color: "#26221f", theta: 0.55 }, mark: { t: "mustache" },
    clothes: plain("#f28c28", "#fff2dc", "#c96a12") } };
// C penanam kedua: pink + topi jerami
export const PLANTER2: CastMember = { id: "penanam2", pants: "#5b3a6e", shoes: "#26221f",
  style: { ...BASE, hat: straw("#d63a8f"), hair: { color: "#3a2a1c", theta: 0.72, spikes: 3, tufts: 2 },
    clothes: plain("#f06ba8", "#ffe6f2", "#c94a82") } };
// D/E anak desa tertawa beda fase
export const KID1: CastMember = { id: "anak1", pants: "#2f62c9", shoes: "#d63a2e",
  style: { ...BASE, hat: null, hair: { color: "#1e1a16", theta: 0.6, spikes: 4, tufts: 2 },
    clothes: plain("#f2b92e", "#fff6dc", "#c98a12") } };
export const KID2: CastMember = { id: "anak2", pants: "#0e7a6e", shoes: "#26221f",
  style: { ...BASE, hat: straw("#2f62c9"), hair: { color: "#26221f", theta: 0.55 },
    clothes: plain("#2fb3c9", "#e6faff", "#1e7a8f") } };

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
const MUD = 0.02, BOARD = 0.34;

// ---------- A: terpeleset (shot2) · menanam (4-5) · tertawa/melambai (7-8) ----------
export function planterPose(F: number): Pose3 {
  const f = clampF(F), m = micro(f, 1), shot = shotAt(f);
  if (shot <= 2) {
    // lari menjauhi ombak ke +x, lalu terpeleset lumpur di f=104 overshoot
    const run = seg(f, 66, 104);
    const x = -2.9 + 1.25 * run;
    const slip = seg(f, 104, 116);
    const recover = seg(f, 118, 132);
    const stepPh = f * 0.62;
    const running = (1 - slip);
    return makePose({
      x, z: 1.55, turn: Math.PI / 2 - 0.55 * slip + 0.3 * recover,
      hipsY: 1.32 + 0.05 * Math.abs(Math.sin(stepPh)) * running - 0.34 * slip + 0.2 * recover
        + spring(f, 116, 0.05, 0.55, 12),
      hipsDX: 0.1 * slip,
      lean: [0.22 * running - 0.5 * slip + 0.3 * recover, 0],
      bend: [0.12 * running - 0.2 * slip, 0],
      // kaki kanan meluncur ke depan saat terpeleset, kiri tertinggal
      footR: [0.26, 0.16 * Math.max(0, Math.sin(stepPh)) * running, 0.34 * Math.sin(stepPh) * running + 0.62 * slip],
      footL: [-0.26, 0.16 * Math.max(0, -Math.sin(stepPh)) * running, -0.34 * Math.sin(stepPh) * running - 0.3 * slip],
      handR: [0.55 + 0.3 * Math.sin(stepPh) * running + 0.35 * slip, 0.35 + 0.85 * slip + 0.2 * Math.sin(f * 0.9) * slip, 0.45],
      handL: [-0.55 - 0.3 * Math.sin(stepPh) * running - 0.3 * slip, 0.35 + 0.7 * slip - 0.2 * Math.sin(f * 0.9) * slip, 0.45],
      headTurn: Math.PI / 2 - 0.9 * slip, tilt: 0.25 * slip, dy: -0.03 * slip,
      face: { ...faceChange(FACES.scared, FACES.laugh, recover * 0.85), blink: blinkAt(f, [80, 200]) },
      breathePhase: f, groundY: MUD,
    });
  }
  if (shot <= 6) {
    // jongkok menanam: tangan menekan bibit ke lumpur, siklus 20 frame
    const cyc = ((f - 198) % 40) / 40;
    const press = Math.pow(0.5 + 0.5 * Math.sin(cyc * Math.PI * 2 - Math.PI / 2), 1.4);
    const look = shot === 6 ? seg(f, 352, 380) : 0; // menoleh ombak pecah
    return makePose({
      x: 0.05, z: 0.95, turn: Math.PI + 0.25,
      hipsY: 0.98 - 0.07 * press + 0.3 * look,
      lean: [0, -0.34 * (1 - look)], bend: [0, -0.22 * (1 - look)],
      footR: [0.34, 0, 0.3], footL: [-0.34, 0, -0.18],
      handR: [0.3, -0.55 - 0.28 * press + 0.9 * look, 0.62],
      handL: [-0.3, -0.5 - 0.24 * press + 0.7 * look, 0.58],
      headTurn: Math.PI + 0.25 + 0.75 * look, tilt: 0.06 * Math.sin(f * 0.2), dy: -0.05 * (1 - look),
      face: { ...faceChange(FACES.focus, FACES.happy, look), blink: blinkAt(f, [230, 300, 370]) },
      breathePhase: f, groundY: MUD,
    });
  }
  // shot 7-8: berdiri di papan titian, tertawa lalu melambai ke kamera
  const wave = seg(f, 462, 486);
  const laughBob = Math.abs(Math.sin(f * 0.42));
  return makePose({
    x: -0.85, z: 2.75, turn: Math.PI - 0.15,
    hipsY: 1.98 + 0.045 * laughBob * (1 - wave * 0.4),
    hipsDX: 0.05 * Math.sin(f * 0.42),
    handR: [0.5, 0.3 + 0.25 * laughBob + 1.05 * wave, 0.5],
    handL: [-0.5, 0.3 + 0.2 * Math.sin(f * 0.42 + 1), 0.5],
    headTurn: Math.PI - 0.15 + 0.12 * Math.sin(f * 0.3), tilt: 0.14 * Math.sin(f * 0.42),
    face: { ...FACES.laugh, blink: blinkAt(f, [420, 480]) },
    breathePhase: f, groundY: BOARD,
  });
}
// ---------- B: melompat parit (3) · memalu patok (4-5) · tertawa (7-8) ----------
export function hammerPose(F: number): Pose3 {
  const f = clampF(F), m = micro(f, 3), shot = shotAt(f);
  if (shot <= 3) {
    // antisipasi jongkok 150-162, parabola 162-182 ke -x, mendarat squash
    const crouch = seg(f, 148, 162) * (1 - seg(f, 162, 170));
    const air = clampRange((f - 162) / 20, 0, 1);
    const jumpX = 3.05 - 1.35 * (f < 162 ? 0 : air);
    const jumpY = f < 162 || f > 182 ? 0 : Math.sin(air * Math.PI) * 0.62;
    const land = spring(f, 182, -0.09, 0.6, 11);
    return makePose({
      x: jumpX, z: 2.05, turn: -Math.PI / 2 + 0.2,
      hipsY: 1.34 - 0.3 * crouch + jumpY + land + 0.02 * Math.sin(f * 0.24),
      lean: [-0.18 * crouch - 0.3 * Math.sin(air * Math.PI), 0],
      footR: [0.26, jumpY * 1.7 + 0.1 * Math.sin(air * Math.PI), 0.42 * Math.sin(air * Math.PI) - 0.1 * crouch],
      footL: [-0.26, jumpY * 1.7, -0.3 * Math.sin(air * Math.PI) + 0.12 * crouch],
      handR: [0.55, 0.3 + 0.75 * Math.sin(air * Math.PI) + m[1], 0.4],
      handL: [-0.55, 0.3 + 0.6 * Math.sin(air * Math.PI), 0.4],
      headTurn: -Math.PI / 2 + 0.55, tilt: 0.08 * Math.sin(f * 0.25),
      face: { ...faceChange(FACES.focus, FACES.happy, seg(f, 182, 196)), blink: blinkAt(f, [140, 210]) },
      breathePhase: f, groundY: MUD,
    });
  }
  if (shot <= 6) {
    // memalu patok: angkat lambat, hantam cepat, siklus 24 frame
    const cyc = ((f - 198) % 24) / 24;
    const swing = cyc < 0.62 ? seg(cyc * 24, 0, 15) : 1 - Math.pow((cyc - 0.62) / 0.38, 0.6);
    const hit = cyc > 0.9 ? 1 : 0;
    const look = shot === 6 ? seg(f, 356, 384) : 0;
    return makePose({
      x: 1.55, z: 1.0, turn: Math.PI - 0.35,
      hipsY: 1.3 + 0.05 * swing - 0.06 * hit + spring(f, 222, 0.02, 0.6, 10),
      lean: [0, -0.16 - 0.2 * (1 - swing)],
      footR: [0.3, 0, 0.22], footL: [-0.3, 0, -0.2],
      handR: [0.42, 0.15 + 1.05 * swing * (1 - look) + 0.75 * look, 0.55 - 0.25 * swing],
      handL: [-0.45, 0.1 + 0.3 * swing, 0.5],
      headTurn: Math.PI - 0.35 - 0.7 * look, tilt: 0.05 * Math.sin(f * 0.3), dy: -0.04 * (1 - look),
      face: { ...faceChange(FACES.focus, FACES.laugh, look), blink: blinkAt(f, [240, 315, 385]) },
      breathePhase: f, groundY: MUD,
    });
  }
  const laughBob = Math.abs(Math.sin(f * 0.38 + 2.1));
  return makePose({
    x: 1.15, z: 2.75, turn: Math.PI + 0.2,
    hipsY: 1.98 + 0.05 * laughBob,
    hipsDX: 0.06 * Math.sin(f * 0.38 + 2.1),
    handR: [0.55, 0.45 + 0.3 * laughBob, 0.5],
    handL: [-0.45, 0.25 + 0.2 * Math.sin(f * 0.38 + 3), 0.52],
    headTurn: Math.PI + 0.2, tilt: -0.15 * Math.sin(f * 0.38 + 2.1),
    face: { ...FACES.laugh, blink: blinkAt(f, [430, 492]) },
    breathePhase: f + 40, groundY: BOARD,
  });
}
// ---------- C: menanam fase geser (4-6) · tertawa (7-8) ----------
export function planter2Pose(F: number): Pose3 {
  const f = clampF(F), shot = shotAt(f);
  if (shot <= 3) {
    // berdiri di titian menunjuk ombak, tangan di kepala
    const point = seg(f, 84, 104) * (1 - seg(f, 150, 172));
    return makePose({
      x: -0.7, z: 2.75, turn: Math.PI + 0.3,
      hipsY: 1.98 + 0.03 * Math.abs(Math.sin(f * 0.3)),
      handR: [0.5 + 0.35 * point, 0.4 + 0.75 * point, 0.55],
      handL: [-0.45, 0.35 + 0.65 * point, 0.5],
      headTurn: Math.PI + 0.3 - 0.4 * point, tilt: 0.1 * Math.sin(f * 0.26),
      face: { ...faceChange(FACES.watch, FACES.scared, point), blink: blinkAt(f, [110, 190]) },
      breathePhase: f + 20, groundY: BOARD,
    });
  }
  if (shot <= 6) {
    const cyc = ((f - 186) % 40) / 40;
    const press = Math.pow(0.5 + 0.5 * Math.sin(cyc * Math.PI * 2 - Math.PI / 2), 1.4);
    const look = shot === 6 ? seg(f, 360, 388) : 0;
    return makePose({
      x: -1.45, z: 0.8, turn: Math.PI - 0.3,
      hipsY: 0.98 - 0.07 * press + 0.3 * look,
      lean: [0, -0.32 * (1 - look)], bend: [0, -0.2 * (1 - look)],
      footR: [0.34, 0, -0.16], footL: [-0.34, 0, 0.3],
      handR: [0.3, -0.5 - 0.24 * press + 0.8 * look, 0.58],
      handL: [-0.3, -0.55 - 0.28 * press + 0.65 * look, 0.62],
      headTurn: Math.PI - 0.3 + 0.8 * look, tilt: -0.06 * Math.sin(f * 0.19), dy: -0.05 * (1 - look),
      face: { ...faceChange(FACES.focus, FACES.happy, look), blink: blinkAt(f, [255, 330, 392]) },
      breathePhase: f + 20, groundY: MUD,
    });
  }
  const laughBob = Math.abs(Math.sin(f * 0.46 + 4.2));
  return makePose({
    x: -1.95, z: 2.75, turn: Math.PI + 0.12,
    hipsY: 1.98 + 0.048 * laughBob,
    hipsDX: 0.055 * Math.sin(f * 0.46 + 4.2),
    handR: [0.48, 0.35 + 0.28 * laughBob, 0.52],
    handL: [-0.48, 0.3 + 0.22 * Math.sin(f * 0.46 + 5), 0.52],
    headTurn: Math.PI + 0.12, tilt: 0.16 * Math.sin(f * 0.46 + 4.2),
    face: { ...FACES.laugh, blink: blinkAt(f, [415, 475]) },
    breathePhase: f + 20, groundY: BOARD,
  });
}
// ---------- anak-anak: titian, tertawa beda fase, lompat kecil shot 8 ----------
export function kidPose(F: number, idx: number): Pose3 {
  const f = clampF(F), shot = shotAt(f);
  const xs = [0.15, 2.15];
  const ph = idx * 2.6;
  const laugh = shot >= 7 ? 1 : 0.35;
  const bob = Math.abs(Math.sin(f * (0.44 + idx * 0.05) + ph));
  const hop = shot === 8 ? Math.pow(Math.max(0, Math.sin((f - 452) * 0.34 + ph)), 2) * 0.16 : 0;
  const point = shot <= 3 ? seg(f, 90 + idx * 14, 112 + idx * 14) * (1 - seg(f, 160, 182)) : 0;
  return makePose({
    x: xs[idx] + 0.04 * Math.sin(f * 0.09 + ph), z: 2.75, turn: Math.PI + (idx ? -0.25 : 0.2),
    hipsY: 1.9 + 0.05 * bob * laugh + hop,
    hipsDX: 0.05 * Math.sin(f * 0.44 + ph) * laugh,
    footR: [0.24, hop * 1.6, 0.06], footL: [-0.24, hop * 1.6, -0.04],
    handR: [0.48 + 0.3 * point, 0.35 + 0.3 * bob * laugh + 0.7 * point, 0.5],
    handL: [-0.48, 0.3 + 0.24 * Math.sin(f * 0.44 + ph + 1) * laugh, 0.5],
    headTurn: Math.PI + (idx ? -0.25 : 0.2) + 0.14 * Math.sin(f * 0.27 + ph),
    tilt: 0.15 * Math.sin(f * 0.44 + ph) * laugh,
    face: { ...faceChange(FACES.watch, FACES.laugh, laugh), blink: blinkAt(f, [405 + idx * 22, 468 + idx * 18]) },
    breathePhase: f + idx * 55, groundY: BOARD,
  });
}
export const squashOf = (F: number, ph: number) => clampRange(
  1 + 0.02 * Math.sin(F * 0.27 + ph) + spring(F, 116, -0.045, 0.55, 12)
  + spring(F, 182, -0.05, 0.6, 11) + 0.01 * Math.sin(F * 0.11 + ph), 0.88, 1.12);
