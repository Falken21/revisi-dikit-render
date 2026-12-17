// Jangan Main Air di Trotoar Saat Banjir · Episode 1 Bagian 1 shot 1-5
// Gen3D kit kartu/telur dunia 3D (keluarga Stok Terbatas/Yang Paling Lucu).
// Suara Kore natural 14,14 dtk + jeda antarkalimat saja = 19,44 dtk.
// Batas shot mengikuti suara: 0 / 88 / 251 / 395 / 486 / 583 frame.
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 583;
export const D_SCALE = 0.5;
export const SUN_DIR: [number, number, number] = [-0.35, 0.75, -0.45];
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
export const SHOT_BOUNDS = [0, 88, 251, 395, 486, 583];
export const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const clamp01 = (x: number) => clampRange(x, 0, 1);
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hermite = (p0: number, p1: number, m0: number, m1: number, u: number) => {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
};
export function splineAt(keysF: number[], vals: number[], F: number, tension = 0.88): number {
  const n = keysF.length;
  const f = clampRange(F, keysF[0], keysF[n - 1]);
  let i = 0; while (i < n - 2 && f >= keysF[i + 1]) i++;
  const dt = Math.max(1, keysF[i + 1] - keysF[i]);
  const u = (f - keysF[i]) / dt;
  const tan = (k: number) => k <= 0 ? (vals[1] - vals[0]) / Math.max(1, keysF[1] - keysF[0])
    : k >= n - 1 ? (vals[n - 1] - vals[n - 2]) / Math.max(1, keysF[n - 1] - keysF[n - 2])
    : (vals[k + 1] - vals[k - 1]) / Math.max(1, keysF[k + 1] - keysF[k - 1]);
  return hermite(vals[i], vals[i + 1], tan(i) * dt * tension, tan(i + 1) * dt * tension, u);
}
export const shotAt = (F: number) => {
  for (let i = 0; i < 5; i++) if (F < SHOT_BOUNDS[i + 1]) return i + 1;
  return 5;
};
// Bus biru 12: masuk pelan shot 3, lanjut pelan shot 4, pergi sebelum shot 5.
export const busX = (F: number): number => {
  if (F < 235) return -8.6;
  if (F < 395) { const t = seg(F, 235, 395); return lerp(-8.6, 0.55, Math.pow(t, 0.92)); }
  if (F < 486) return lerp(0.55, 1.75, seg(F, 395, 486));
  return lerp(1.75, 9.5, seg(F, 486, 545));
};
export const BUS_Z = -0.55;
export const DRIVER_DX = 1.62; // sopir di jendela depan bus
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
// Satu gerakan utama per shot, potong antar-shot (storyboard), kamera tidak
// pernah diam monoton: handheld mikro + spline berbobot di tiap shot.
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll });
const mixShot = (a: Shot, b: Shot, t: number): Shot => ({
  pos: a.pos.map((v, i) => lerp(v, b.pos[i], t)) as Shot["pos"],
  target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Shot["target"],
  fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) });
export const CAMERA_TECHNIQUES = [
  "shot1 orbit+dolly warung Pak Kopi melambai",
  "shot2 truck close samping Bang Ojol menyeruput kopi lihat langit",
  "shot3 crane turun lebar seberang jalan Bus 12 lewat air bergelombang",
  "shot4 crash zoom wajah sopir bus menyipit",
  "shot5 orbit belakang Bang Ojol ke POV jalan banjir",
];
export function cinemaCam(F: number): Shot {
  const f = clampRange(F, 0, FRAMES - 1);
  const shot = shotAt(f);
  const f0 = SHOT_BOUNDS[shot - 1], f1 = SHOT_BOUNDS[shot];
  const u = clamp01((f - f0) / Math.max(1, f1 - f0));
  let s: Shot;
  if (shot === 1) {
    // orbit dari kiri warung sambil dolly mendekat ke Pak Kopi
    const a = S(3.2, 2.15, -7.0, 1.3, 1.35, 2.1, 55, -1.2);
    const b = S(0.85, 1.75, -5.9, 1.5, 1.25, 2.05, 50, 0.4);
    const mid = S(2.3, 1.95, -7.3, 1.4, 1.32, 2.1, 54, -0.5);
    s = u < 0.5 ? mixShot(a, mid, ease(u * 2)) : mixShot(mid, b, ease(u * 2 - 1));
  } else if (shot === 2) {
    // truck samping: profil Bang Ojol, warung + jalan banjir di latar
    const a = S(-2.55, 1.32, 0.35, 0.32, 0.98, 2.05, 47, -0.8);
    const b = S(-1.95, 1.58, -1.15, 0.3, 1.04, 2.0, 44, 0.5);
    s = mixShot(a, b, ease(u));
  } else if (shot === 3) {
    // crane turun + truck lebar: plang utuh, dua toko, bus melintas
    const a = S(-2.9, 3.55, -8.9, 0.1, 1.25, 1.4, 57, -0.8);
    const b = S(1.7, 2.55, -9.3, -0.15, 1.15, 1.1, 55, 0.5);
    const mid = S(0.6, 3.15, -9.6, 0, 1.2, 1.25, 58, 0.2);
    s = u < 0.5 ? mixShot(a, mid, ease(u * 2)) : mixShot(mid, b, ease(u * 2 - 1));
  } else if (shot === 4) {
    // crash zoom mengikuti sopir: antisipasi mundur tipis lalu menyambar
    const dx = busX(f) + DRIVER_DX;
    const head: [number, number, number] = [dx, 1.63, BUS_Z];
    const a = S(dx - 1.5, 1.95, BUS_Z - 4.9, ...head, 52, 0.6);
    const b = S(dx - 0.18, 1.74, BUS_Z - 2.35, ...head, 42, -0.4);
    const crash = u < 0.14 ? -0.035 * Math.sin((u / 0.14) * Math.PI)
      : Math.pow(ease((u - 0.14) / 0.86), 1.35);
    s = mixShot(a, b, crash);
  } else {
    // orbit dari samping motor ke belakang Bang Ojol, berakhir POV jalan banjir
    const a = S(-3.55, 1.55, -0.75, -1.35, 0.98, 1.35, 52, -0.8);
    const mid = S(-3.05, 1.7, 1.9, -1.35, 0.95, 1.1, 50, -0.2);
    const b = S(-1.82, 1.92, 3.04, -1.02, 0.55, -2.2, 55, 0.3);
    s = u < 0.34 ? mixShot(a, mid, ease(u / 0.34)) : u < 0.72 ? mixShot(mid, b, ease((u - 0.34) / 0.38)) : mixShot(b, S(-1.76, 1.84, 2.82, -1.0, 0.5, -2.4, 56, 0.2), ease((u - 0.72) / 0.28));
  }
  // handheld hidup, tidak pernah nol
  s.pos[0] += 0.022 * Math.sin(f * 0.11) + 0.009 * Math.sin(f * 0.043 + 1.3);
  s.pos[1] += 0.016 * Math.sin(f * 0.083 + 1.7) + 0.007 * Math.sin(f * 0.031);
  s.target[0] += 0.012 * Math.sin(f * 0.07 + 0.6);
  s.target[1] += 0.01 * Math.sin(f * 0.09 + 0.4);
  s.roll += 0.28 * Math.sin(f * 0.05);
  return s;
}
