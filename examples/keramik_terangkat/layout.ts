// Keramik Terangkat · Gen3D Bagian 1, 17 dtk / 510 frame.
// Satu dunia persisten ruang tamu + potongan lantai (cross-section depan):
// keramik, adukan, beton, tanah terlihat; kamera menjelajah dunia sama.
// Narasi Kore satu take mengalir ~0,3-15,1: hook terangkat sendiri,
// memuai-menyusut ikut panas, celah sempit, saling mendorong, terangkat.
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 510;
export const D_SCALE = 0.5;
export const SUN_DIR: [number, number, number] = [0.55, 0.75, -0.35];
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
export const SHOT_BOUNDS = [0, 66, 132, 198, 264, 330, 396, 450, 510];
export const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const clamp01 = (x: number) => clampRange(x, 0, 1);
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const shotAt = (F: number) => {
  for (let i = 0; i < 8; i++) if (F < SHOT_BOUNDS[i + 1]) return i + 1;
  return 8;
};
export const BOARDS: { text: string; a: number; b: number; pos: [number, number, number]; bg: string; w?: number }[] = [
  { text: "TERANGKAT SENDIRI?", a: 14, b: 62, pos: [0, 3.55, 0.6], bg: "#c22418", w: 2.7 },
  { text: "TAK! TAK! KOPONG", a: 92, b: 128, pos: [-1.35, 2.15, 0.4], bg: "#8a5a2e" },
  { text: "DI BAWAH LANTAI", a: 150, b: 194, pos: [0.9, 2.35, 0.2], bg: "#1466a8" },
  { text: "MEMUAI IKUT PANAS", a: 216, b: 262, pos: [-0.8, 2.9, 0.8], bg: "#e07a1e" },
  { text: "CELAH TERLALU SEMPIT", a: 282, b: 326, pos: [0.75, 2.3, 0.3], bg: "#8a3a8f" },
  { text: "SALING MENDORONG!", a: 348, b: 392, pos: [-0.85, 2.45, 0.4], bg: "#c22418" },
  { text: "KEHABISAN RUANG", a: 404, b: 446, pos: [0.85, 2.5, 0.4], bg: "#0e7a6e" },
  { text: "YANG KALAH TERANGKAT!", a: 458, b: 506, pos: [0, 3.3, 0.6], bg: "#c22418", w: 2.9 },
];
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll });
const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], t)) as Shot["pos"],
  target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Shot["target"],
  fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) });
export function cinemaCam(F: number): Shot {
  const f = clampRange(F, 0, FRAMES - 1);
  const shot = shotAt(f);
  const f0 = SHOT_BOUNDS[shot - 1], f1 = SHOT_BOUNDS[shot];
  const u = clamp01((f - f0) / Math.max(1, f1 - f0));
  const ramp = Math.pow(ease(u), 1.15);
  let s: Shot;
  if (shot === 1) { // wide ruang tamu push ke keramik terangkat tengah
    const a = S(-3.4, 4.6, -8.8, 0.1, 1.0, 1.2, 56, -1.4);
    const mid = S(-1.2, 3.2, -7.4, 0, 0.8, 0.9, 54, -0.4);
    const b = S(1.15, 2.15, -6.1, -0.1, 0.65, 0.8, 52, 0.4);
    s = u < 0.5 ? mixShot(a, mid, ease(u * 2)) : mixShot(mid, b, ease(u * 2 - 1));
  } else if (shot === 2) { // rendah menyusuri lantai, tokoh jongkok mengetuk
    s = mixShot(S(-4.1, 1.35, -3.4, -1.15, 0.55, 0.55, 52, -0.8),
      S(-2.9, 1.05, -3.9, -1.0, 0.5, 0.6, 48, 0.5), ramp);
  } else if (shot === 3) { // dive ke potongan lantai depan
    s = mixShot(S(2.9, 1.9, -5.2, 0.45, 0.35, 0.15, 52, 0.7),
      S(1.25, 1.15, -4.35, 0.25, 0.28, 0.1, 48, -0.4), ramp);
  } else if (shot === 4) { // matahari jendela, panas masuk, tracking
    s = mixShot(S(3.9, 2.7, -5.6, 1.3, 1.35, 1.5, 53, 0.8),
      S(1.6, 2.0, -6.2, 0.3, 0.9, 0.9, 50, -0.5), ramp);
  } else if (shot === 5) { // close celah antar keramik menyempit
    s = mixShot(S(-1.9, 1.25, -3.7, -0.25, 0.42, 0.45, 50, -0.6),
      S(-0.85, 0.92, -2.95, -0.12, 0.38, 0.45, 46, 0.4), ramp);
  } else if (shot === 6) { // samping: keramik saling dorong, tenda naik
    s = mixShot(S(4.35, 1.75, -3.2, 0.35, 0.62, 0.7, 52, 0.7),
      S(3.55, 1.5, -3.85, 0.25, 0.66, 0.7, 48, -0.4), ramp);
  } else if (shot === 7) { // potongan lebar, panah tekanan ke tengah
    s = mixShot(S(-3.2, 2.3, -6.6, 0, 0.72, 0.75, 54, -0.8),
      S(-0.7, 1.85, -6.9, 0.05, 0.75, 0.75, 52, 0.4), ramp);
  } else { // orbit pull-back hero
    const a = S(-2.8, 2.2, -6.3, 0, 0.95, 0.95, 54, -1.0);
    const mid = S(0.15, 3.0, -8.2, 0, 0.95, 1.0, 55, 0);
    const b = S(2.85, 3.7, -8.8, -0.05, 0.9, 1.05, 56, 0.8);
    s = u < 0.5 ? mixShot(a, mid, ease(u * 2)) : mixShot(mid, b, ease(u * 2 - 1));
  }
  const hh = shot === 1 || shot === 8 ? 0.4 : 1;
  s.pos[0] += hh * (0.02 * Math.sin(f * 0.11) + 0.008 * Math.sin(f * 0.043 + 1.3));
  s.pos[1] += hh * (0.015 * Math.sin(f * 0.083 + 1.7) + 0.006 * Math.sin(f * 0.031));
  s.target[0] += hh * 0.011 * Math.sin(f * 0.07 + 0.6);
  s.target[1] += hh * 0.009 * Math.sin(f * 0.09 + 0.4);
  s.roll += hh * 0.26 * Math.sin(f * 0.05);
  return s;
}
