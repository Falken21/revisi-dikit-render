// Bakau Ombak · Gen3D Bagian 1, 17 dtk / 510 frame / 30fps / 1080x1920.
// Satu dunia persisten pantai bakau + desa + laut (pola Setau Kita kapal
// kura-kura): kamera menjelajah dunia yang sama, 8 shot rata-rata 2,1 dtk,
// spline speed-ramp, tidak pernah diam tanpa alasan.
// Narasi Kore plain satu take mengalir: hook 0,3-2,4 · dulu ombak
// menghantam desa 3,0-6,6 · warga menanam ribuan bibit 7,1-9,9 ·
// akarnya menahan lumpur 10,5-12,0 · batangnya memecah ombak 12,4-13,6 ·
// ikan kecil berani pulang 13,9-15,5 · hero orbit 15,5-17,0.
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 510;
export const D_SCALE = 0.5;
export const SUN_DIR: [number, number, number] = [-0.45, 0.8, -0.4];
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
// papan klaim pop per frasa: [teks, frame mulai, frame selesai, posisi dunia]
export const BOARDS: { text: string; a: number; b: number; pos: [number, number, number]; bg: string; w?: number }[] = [
  { text: "OMBAK JADI JINAK?", a: 14, b: 62, pos: [0, 3.7, -1.0], bg: "#0e7a6e", w: 2.6 },
  { text: "OMBAK MENGHANTAM!", a: 78, b: 126, pos: [-1.95, 2.45, 1.3], bg: "#c22418" },
  { text: "TANAH TERKIKIS HABIS", a: 150, b: 194, pos: [1.55, 2.85, 1.8], bg: "#8a5a2e" },
  { text: "RIBUAN BIBIT", a: 226, b: 290, pos: [-0.35, 2.25, 0.9], bg: "#1e7a34" },
  { text: "AKAR MENAHAN LUMPUR", a: 314, b: 356, pos: [-0.55, 1.7, 1.1], bg: "#5d4630" },
  { text: "OMBAK PECAH!", a: 366, b: 408, pos: [1.5, 2.35, 1.9], bg: "#1466a8" },
  { text: "IKAN PULANG ✓", a: 414, b: 452, pos: [-0.1, 2.0, 0.9], bg: "#0e7a6e" },
];
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll });
const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], t)) as Shot["pos"],
  target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Shot["target"],
  fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) });
export const CAMERA_TECHNIQUES = [
  "shot1 aerial tracking laut ke pantai bakau+desa, foreground tajuk lewat",
  "shot2 push rendah ombak menghantam, warga terpeleset lumpur overshoot",
  "shot3 tracking menyusuri tebing terkikis+rumah panggung, warga melompat parit",
  "shot4 push-in menanam bibit + memalu patok, bibit berlipat instancing",
  "shot5 dive ke akar garis air, lumpur tertahan akar",
  "shot6 tracking samping ombak pecah di batang bakau",
  "shot7 push rendah ikan di sela akar, anak tertawa beda fase",
  "shot8 orbit pull-back hero satu dunia, semua melambai/tertawa",
];
export function cinemaCam(F: number): Shot {
  const f = clampRange(F, 0, FRAMES - 1);
  const shot = shotAt(f);
  const f0 = SHOT_BOUNDS[shot - 1], f1 = SHOT_BOUNDS[shot];
  const u = clamp01((f - f0) / Math.max(1, f1 - f0));
  // speed-ramp: menyambar di tengah, melambat mendarat pada kata kunci
  const ramp = Math.pow(ease(u), 1.15);
  let s: Shot;
  if (shot === 1) {
    const a = S(-3.8, 7.6, -10.6, 0.2, 0.8, 1.9, 56, -1.6);
    const mid = S(-0.9, 5.2, -9.4, 0.1, 0.9, 1.7, 54, -0.5);
    const b = S(1.7, 3.6, -8.4, -0.2, 1.0, 1.6, 52, 0.4);
    s = u < 0.5 ? mixShot(a, mid, ease(u * 2)) : mixShot(mid, b, ease(u * 2 - 1));
  } else if (shot === 2) {
    // kamera sisi desa menatap laut: ombak datang + warga terpeleset profil
    s = mixShot(S(-4.35, 2.2, 4.65, -1.65, 0.85, 0.4, 52, -0.8),
      S(-3.85, 1.85, 4.2, -1.7, 0.8, 0.5, 48, 0.5), ramp);
  } else if (shot === 3) {
    s = mixShot(S(4.8, 2.45, -5.0, 1.9, 0.95, 2.6, 52, 0.8),
      S(1.1, 2.05, -5.9, 1.65, 0.9, 2.5, 50, -0.5), ramp);
  } else if (shot === 4) {
    s = mixShot(S(2.3, 2.0, -5.6, 0.15, 0.65, 0.8, 52, -0.7),
      S(0.85, 1.35, -3.9, 0.05, 0.55, 0.75, 47, 0.4), ramp);
  } else if (shot === 5) {
    s = mixShot(S(-3.0, 1.15, -4.3, -0.5, 0.45, 0.4, 50, -0.6),
      S(-1.2, 0.75, -3.0, -0.35, 0.38, 0.35, 46, 0.4), ramp);
  } else if (shot === 6) {
    // sisi desa: ombak pecah di batang menghadap kamera
    s = mixShot(S(4.7, 2.15, 4.3, 1.0, 0.75, -0.2, 52, 0.7),
      S(4.1, 1.9, 3.9, 1.05, 0.72, -0.1, 49, -0.4), ramp);
  } else if (shot === 7) {
    s = mixShot(S(-0.55, 1.2, -4.4, 0.15, 0.72, 2.1, 50, -0.6),
      S(-0.25, 1.08, -3.5, 0.1, 0.68, 2.0, 47, 0.4), ramp);
  } else {
    const a = S(-3.0, 2.1, -6.4, 0.1, 0.9, 1.7, 54, -1.0);
    const mid = S(0.2, 2.9, -8.4, 0, 0.9, 1.7, 55, 0);
    const b = S(2.9, 3.6, -9.0, -0.1, 0.85, 1.8, 56, 0.8);
    s = u < 0.5 ? mixShot(a, mid, ease(u * 2)) : mixShot(mid, b, ease(u * 2 - 1));
  }
  // handheld hidup, tidak pernah nol (aerial/hero lebih tenang)
  const hh = shot === 1 || shot === 8 ? 0.4 : 1;
  s.pos[0] += hh * (0.02 * Math.sin(f * 0.11) + 0.008 * Math.sin(f * 0.043 + 1.3));
  s.pos[1] += hh * (0.015 * Math.sin(f * 0.083 + 1.7) + 0.006 * Math.sin(f * 0.031));
  s.target[0] += hh * 0.011 * Math.sin(f * 0.07 + 0.6);
  s.target[1] += hh * 0.009 * Math.sin(f * 0.09 + 0.4);
  s.roll += hh * 0.26 * Math.sin(f * 0.05);
  return s;
}
