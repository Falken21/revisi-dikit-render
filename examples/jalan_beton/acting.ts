// Acting jalan beton: tukang jalan masuk, jongkok menyentuh celah,
// menunjuk matahari/bulan, tangan membuka ruang napas, kaget slab terangkat.
import { local, type Pose3, type V3, type Face } from "../../kit/character/skeleton";
import { blinkAt, faceChange } from "../../kit/character/motion";
import type { Style3 } from "../../kit/character/build";
import { D_SCALE, FACE, FRAMES, clampRange, seg, slotAt } from "./layout";
import { cue } from "./timing";
const BASE = { stripeA: "#E54826", stripeB: "#F9F0E7", bandana: "#E13525", dots: "#FBEDE6",
  skin: "#FFF3E3", skinShade: [0.82, 0.78, 0.94] as [number, number, number] };
export interface CastMember { id: string; style: Style3; pants: string; shoes: string }
const plain = (color: string, panel: string, band: string) => [
  { t: "plain", color } as const, { t: "band", s0: 0.3, s1: 0.44, color: band } as const,
  { t: "panel", s0: 0.52, s1: 1.02, a: 0.32, color: panel } as const];
const straw = (band: string) => ({ t: "straw", color: "#e8cf8f", band } as const);

export const TUKANG: CastMember = { id: "tukang", pants: "#26303a", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#1e1a16", theta: 0.55 },
    clothes: plain("#e07a1e", "#fff3dc", "#b85a12") } };
export const WARGA: CastMember = { id: "warga", pants: "#5b3a6e", shoes: "#26221f",
  style: { ...BASE, hat: null, hair: { color: "#3a2a1c", theta: 0.72, spikes: 3, tufts: 2 },
    clothes: plain("#2f62c9", "#e6f0ff", "#1f4a9e") } };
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

const ROAD = 0.62; // permukaan slab beton dunia
export function tukangPose(F: number): Pose3 {
  const f = clampF(F), slot = slotAt(f).id;
  if (slot === 1) { // jalan masuk dari kiri menyusuri jalan
    const walk = seg(f, 0, cue("sengaja"));
    const stepPh = f * 0.55;
    return makePose({
      x: -3.4 + 2.1 * walk, z: 0.55, turn: Math.PI / 2,
      hipsY: 1.95 + 0.045 * Math.abs(Math.sin(stepPh)),
      lean: [0.16, 0], bend: [0.08, 0],
      footR: [0.26, 0.15 * Math.max(0, Math.sin(stepPh)), 0.34 * Math.sin(stepPh)],
      footL: [-0.26, 0.15 * Math.max(0, -Math.sin(stepPh)), -0.34 * Math.sin(stepPh)],
      handR: [0.55 + 0.28 * Math.sin(stepPh), 0.32, 0.45],
      handL: [-0.55 - 0.28 * Math.sin(stepPh), 0.32, 0.45],
      headTurn: Math.PI / 2 - 0.3, face: { ...FACES.smile, blink: blinkAt(f, [30, 80]) },
      breathePhase: f, groundY: ROAD,
    });
  }
  if (slot === 2) { // jongkok, jari menyusuri celah
    const kneel = seg(f, cue("sengaja"), cue("sengaja") + 20);
    const trace = 0.5 + 0.5 * Math.sin((f - cue("dipotong")) * 0.16);
    return makePose({
      x: -1.3, z: 0.75, turn: Math.PI + 0.5,
      hipsY: 1.95 - 0.48 * kneel,
      lean: [0, -0.32 * kneel], bend: [0, -0.2 * kneel],
      footR: [0.34, 0, 0.34 * kneel], footL: [-0.34, 0, -0.22 * kneel],
      handR: [0.32, 0.25 - 0.9 * kneel, 0.55 + 0.25 * trace * kneel],
      handL: [-0.42, 0.2 - 0.35 * kneel, 0.52],
      headTurn: Math.PI + 0.5, tilt: 0.07 * Math.sin(f * 0.22), dy: -0.05 * kneel,
      face: { ...faceChange(FACES.smile, FACES.watch, kneel), blink: blinkAt(f, [120]) },
      breathePhase: f, groundY: ROAD,
    });
  }
  if (slot <= 4) { // berdiri menunjuk matahari (slot3) lalu bulan (slot4)
    const up = seg(f, cue("siang"), cue("memuai")) * (1 - seg(f, cue("malam"), cue("menyusut")));
    const up2 = slot === 4 ? seg(f, cue("malam") + 8, cue("menyusut")) : 0;
    const raise = Math.max(up, up2);
    return makePose({
      x: -1.75, z: 1.15, turn: Math.PI + 0.35,
      hipsY: 1.95 + 0.025 * Math.abs(Math.sin(f * 0.3)),
      hipsDX: 0.04 * Math.sin(f * 0.3),
      handR: [0.5 + 0.42 * raise, 0.35 + 1.38 * raise, 0.55],
      handL: [-0.48, 0.3 + 0.2 * Math.sin(f * 0.3 + 1), 0.5],
      headTurn: Math.PI + 0.35 - 0.4 * raise, tilt: 0.1 * Math.sin(f * 0.26),
      face: { ...FACES.watch, blink: blinkAt(f, [170, 240]) },
      breathePhase: f, groundY: ROAD,
    });
  }
  if (slot === 5) { // dua tangan membuka: ruang napas
    const open = seg(f, cue("ruang"), cue("napasnya") + 12);
    const breathe = 0.5 + 0.5 * Math.sin((f - cue("celah")) * 0.14);
    return makePose({
      x: -1.55, z: 1.0, turn: Math.PI + 0.3,
      hipsY: 1.95 + 0.03 * breathe * open,
      handR: [0.5 + 0.55 * open, 0.35 + 0.55 * open + 0.12 * breathe, 0.5],
      handL: [-0.5 - 0.55 * open, 0.35 + 0.55 * open + 0.12 * breathe, 0.5],
      headTurn: Math.PI + 0.3, tilt: 0.08 * Math.sin(f * 0.2),
      face: { ...faceChange(FACES.watch, FACES.happy, open), blink: blinkAt(f, [290]) },
      breathePhase: f, groundY: ROAD,
    });
  }
  if (slot <= 7) { // mundur, pegang kepala saat retak/terangkat
    const shock = seg(f, cue("retak"), cue("terangkat") + 10);
    const back = seg(f, cue("tanpa"), cue("mendorong"));
    return makePose({
      x: -1.55 - 0.35 * back, z: 1.0, turn: Math.PI + 0.45,
      hipsY: 1.95 + 0.06 * shock + spring(f, cue("terangkat") + 14, -0.05, 0.6, 11),
      footR: [0.3, 0.12 * shock, -0.2 * back], footL: [-0.3, 0.12 * shock, 0.15 * back],
      handR: [0.45, 0.35 + 1.05 * shock, 0.5],
      handL: [-0.45, 0.35 + 1.0 * shock, 0.5],
      headTurn: Math.PI + 0.45, tilt: 0.16 * shock,
      face: { ...faceChange(FACES.watch, FACES.scared, Math.max(back * 0.5, shock)), blink: blinkAt(f, [360, 440]) },
      breathePhase: f, groundY: ROAD,
    });
  }
  // slot 8: melambai motor lewat, senyum
  const wave = 0.5 + 0.5 * Math.sin((f - cue("penyelamat")) * 0.42);
  return makePose({
    x: -1.7, z: 1.05, turn: Math.PI + 0.25,
    hipsY: 1.95 + 0.035 * Math.abs(Math.sin(f * 0.34)),
    handR: [0.62, 0.9 + 0.45 * wave, 0.5],
    handL: [-0.48, 0.32, 0.5],
    headTurn: Math.PI + 0.25 - 0.3 * seg(f, cue("penyelamat"), FRAMES - 20),
    tilt: 0.1 * Math.sin(f * 0.3),
    face: { ...FACES.happy, blink: blinkAt(f, [500]) },
    breathePhase: f, groundY: ROAD,
  });
}
export function wargaPose(F: number): Pose3 {
  const f = clampF(F), slot = slotAt(f).id;
  const bob = Math.abs(Math.sin(f * 0.4 + 2));
  const point = slot >= 6 ? seg(f, cue("tanpa"), cue("mendorong")) : seg(f, cue("kotak-kotak"), cue("karena")) * (1 - seg(f, cue("karena"), cue("memuai")));
  const shock = seg(f, cue("retak"), cue("terangkat") + 10) * (1 - seg(f, cue("bukan"), cue("penyelamat")));
  return makePose({
    x: 1.75, z: 1.5, turn: Math.PI - 0.45,
    hipsY: 1.93 + 0.04 * bob + 0.08 * shock,
    hipsDX: 0.045 * Math.sin(f * 0.4 + 2),
    handR: [0.48 + 0.32 * point, 0.35 + 0.7 * point + 0.18 * bob + 0.6 * shock, 0.52],
    handL: [-0.48, 0.32 + 0.55 * point + 0.6 * shock, 0.5],
    headTurn: Math.PI - 0.45 - 0.25 * point, tilt: 0.13 * Math.sin(f * 0.4 + 2),
    face: { ...faceChange(FACES.watch, FACES.scared, Math.max(point * 0.7, shock)), blink: blinkAt(f, [150, 300, 440]) },
    breathePhase: f + 30, groundY: ROAD,
  });
}
export function kidPose(F: number): Pose3 {
  const f = clampF(F), slot = slotAt(f).id;
  const hop = slot === 8 ? Math.pow(Math.max(0, Math.sin((f - cue("penyelamat")) * 0.36)), 2) * 0.16 : 0;
  const bob = Math.abs(Math.sin(f * 0.48 + 4));
  return makePose({
    x: 2.55, z: 0.85, turn: Math.PI - 0.7,
    hipsY: 1.82 + 0.045 * bob + hop,
    hipsDX: 0.05 * Math.sin(f * 0.48 + 4),
    footR: [0.24, hop * 1.6, 0.05], footL: [-0.24, hop * 1.6, -0.04],
    handR: [0.48, 0.4 + 0.3 * bob + 0.5 * hop, 0.5],
    handL: [-0.48, 0.35 + 0.24 * Math.sin(f * 0.48 + 5) + 0.5 * hop, 0.5],
    headTurn: Math.PI - 0.7, tilt: 0.15 * Math.sin(f * 0.48 + 4),
    face: { ...faceChange(FACES.watch, FACES.happy, slot === 8 ? 1 : 0.3), blink: blinkAt(f, [200, 420]) },
    breathePhase: f + 60, groundY: ROAD,
  });
}
export const squashOf = (F: number, ph: number) => clampRange(
  1 + 0.018 * Math.sin(F * 0.27 + ph) + spring(F, cue("terangkat") + 14, -0.05, 0.6, 11)
  + 0.01 * Math.sin(F * 0.11 + ph), 0.88, 1.12);
