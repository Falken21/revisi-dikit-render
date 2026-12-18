// Jalan Beton · SLOT SHOT pola Heimaey: film dibagi slot, tiap slot punya
// set (WORLD kampung persisten / CUT potongan jalan), kamera a->b, dan
// benda yang menyala tepat pada frame kata di timing.ts.
import { cue } from "./timing";
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 540;
export const D_SCALE = 0.5;
export const SUN_DIR: [number, number, number] = [0.55, 0.8, -0.3];
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
export const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const clamp01 = (x: number) => clampRange(x, 0, 1);
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll });

export interface Slot {
  id: number; set: "WORLD" | "CUT"; from: number; to: number;
  camA: Shot; camB: Shot; glow: "celah" | "matahari" | "bulan" | "retak" | "none";
  note: string;
}
export const SLOTS: Slot[] = [
  { id: 1, set: "WORLD", from: 0, to: cue("sengaja"), glow: "celah",
    camA: S(-5.2, 5.4, -11.2, 0, 0.8, 1.0, 56, -1.4), camB: S(1.6, 3.9, -9.8, -0.1, 0.75, 0.9, 53, 0.3),
    note: "hook: jalan kotak-kotak dari atas, celah menyala pada kata kotak-kotak" },
  { id: 2, set: "WORLD", from: cue("sengaja"), to: cue("karena"), glow: "celah",
    camA: S(-3.6, 2.4, -6.8, -0.3, 0.7, 0.7, 52, -0.7), camB: S(-1.9, 1.8, -5.6, -0.15, 0.6, 0.6, 48, 0.4),
    note: "tukang jongkok menyentuh celah: sengaja dipotong" },
  { id: 3, set: "CUT", from: cue("karena"), to: cue("malam"), glow: "matahari",
    camA: S(3.8, 3.5, -7.8, 0.1, 0.8, 0, 52, 0.7), camB: S(1.9, 2.9, -6.6, 0.05, 0.7, -0.1, 48, -0.4),
    note: "CUT potongan: siang memuai, slab mengembang, celah menyempit" },
  { id: 4, set: "WORLD", from: cue("malam"), to: cue("celah"), glow: "bulan",
    camA: S(5.4, 4.0, -10.4, 0, 1.0, 1.2, 54, 0.9), camB: S(-4.4, 3.3, -10.8, -0.1, 0.9, 1.1, 54, -0.7),
    note: "malam menyusut: langit gelap, celah melebar lagi" },
  { id: 5, set: "WORLD", from: cue("celah"), to: cue("tanpa"), glow: "celah",
    camA: S(-2.8, 4.6, -7.0, 0, 0.6, 0.7, 52, -0.6), camB: S(1.1, 3.8, -7.6, 0, 0.6, 0.7, 50, 0.5),
    note: "celah menyala emas: ruang napas" },
  { id: 6, set: "CUT", from: cue("tanpa"), to: cue("sampai"), glow: "none",
    camA: S(-4.6, 3.4, -7.6, 0, 0.85, 0, 52, -0.7), camB: S(-2.3, 2.8, -6.8, 0.05, 0.75, -0.1, 48, 0.4),
    note: "andaikan tanpa celah: garis hilang, slab saling mendorong di CUT" },
  { id: 7, set: "WORLD", from: cue("sampai"), to: cue("jadi2"), glow: "retak",
    camA: S(5.8, 3.3, -6.8, 0.2, 1.0, 0.7, 52, 0.7), camB: S(4.4, 2.9, -7.6, 0.1, 1.05, 0.7, 49, -0.4),
    note: "retak zigzag lalu slab tengah terangkat" },
  { id: 8, set: "WORLD", from: cue("jadi2"), to: FRAMES, glow: "celah",
    camA: S(-4.2, 3.2, -9.0, 0, 0.9, 1.0, 54, -1.0), camB: S(3.8, 4.8, -11.4, -0.05, 0.9, 1.05, 56, 0.8),
    note: "bukan rusak, penyelamat: celah kembali, motor lewat mulus, orbit pull-back" },
];
export const slotAt = (F: number): Slot =>
  SLOTS.find((s) => F >= s.from && F < s.to) ?? SLOTS[SLOTS.length - 1];

// STAGE pola Heimaey world(stage): satu angka keadaan dunia.
// 0,05 menyusut longgar · 0,30 napas normal · 0,45 memuai celah sempit ·
// 0,65 tanpa celah mendorong · 0,90 retak · 1,00 slab terangkat.
const STAGE_KEYS: [number, number][] = [
  [0, 0.18], [cue("sengaja"), 0.18], [cue("siang"), 0.22],
  [cue("memuai") + 24, 0.45], [cue("malam"), 0.45],
  [cue("menyusut") + 24, 0.05], [cue("celah"), 0.08],
  [cue("napasnya") + 10, 0.30], [cue("tanpa"), 0.30],
  [cue("celah2") + 12, 0.62], [cue("mendorong") + 14, 0.78],
  [cue("retak") + 10, 0.90], [cue("terangkat") + 18, 1.0],
  [cue("jadi2"), 1.0], [cue("bukan"), 0.55],
  [cue("penyelamat") + 8, 0.20], [FRAMES, 0.20],
];
export function stageAt(F: number): number {
  for (let i = 1; i < STAGE_KEYS.length; i++) {
    const [f1, v1] = STAGE_KEYS[i], [f0, v0] = STAGE_KEYS[i - 1];
    if (F <= f1) return lerp(v0, v1, ease((F - f0) / Math.max(1, f1 - f0)));
  }
  return STAGE_KEYS[STAGE_KEYS.length - 1][1];
}
// malam hanya slot 4 (kata malam -> celah), naik-turun halus
export const nightAt = (F: number): number =>
  seg(F, cue("malam"), cue("malam") + 26) * (1 - seg(F, cue("celah") - 24, cue("celah") + 8));

export const BOARDS: { text: string; a: number; b: number; pos: [number, number, number]; bg: string; w?: number }[] = [
  { text: "DIPOTONG KOTAK-KOTAK?", a: cue("kotak-kotak"), b: cue("karena") - 4, pos: [0, 2.85, 0.6], bg: "#c22418", w: 3.1 },
  { text: "SIANG: MEMUAI", a: cue("memuai"), b: cue("malam") - 4, pos: [0.6, 2.15, 0.1], bg: "#e07a1e" },
  { text: "MALAM: MENYUSUT", a: cue("menyusut"), b: cue("celah") - 4, pos: [-0.6, 2.8, 0.8], bg: "#2c4a96" },
  { text: "CELAH = RUANG NAPAS", a: cue("ruang"), b: cue("tanpa") - 4, pos: [0, 2.7, 0.5], bg: "#0e7a6e", w: 3.0 },
  { text: "TANPA CELAH...", a: cue("tanpa"), b: cue("sampai") - 4, pos: [-0.7, 2.1, 0.1], bg: "#8a3a8f" },
  { text: "RETAK & TERANGKAT!", a: cue("retak"), b: cue("jadi2") - 4, pos: [0.5, 2.6, 0.5], bg: "#c22418", w: 3.0 },
  { text: "BUKAN RUSAK!", a: cue("bukan"), b: cue("penyelamat") - 4, pos: [-0.8, 3.0, 0.6], bg: "#1466a8" },
  { text: "PENYELAMAT JALAN", a: cue("penyelamat"), b: FRAMES - 4, pos: [0, 3.05, 0.6], bg: "#0e7a6e", w: 3.0 },
];

const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], t)) as Shot["pos"],
  target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Shot["target"],
  fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) });

export function cinemaCam(F: number): Shot {
  const f = clampRange(F, 0, FRAMES - 1);
  const slot = slotAt(f);
  const u = clamp01((f - slot.from) / Math.max(1, slot.to - slot.from));
  // speed-ramp: menyambar di awal slot, melambat mendarat pada kata klaim
  const ramp = 1 - Math.pow(1 - u, 2.2);
  const s = mixShot(slot.camA, slot.camB, ramp);
  s.pos[0] += 0.018 * Math.sin(f * 0.11) + 0.007 * Math.sin(f * 0.043 + 1.3);
  s.pos[1] += 0.014 * Math.sin(f * 0.083 + 1.7);
  s.target[0] += 0.01 * Math.sin(f * 0.07 + 0.6);
  s.target[1] += 0.008 * Math.sin(f * 0.09 + 0.4);
  s.roll += 0.24 * Math.sin(f * 0.05);
  return s;
}
