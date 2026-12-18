// Kantor Ep.4 "Pulang Tepat Waktu Dibilang Tidak Loyal" · Bagian 1 (0-17 dtk)
// Gen3D. Dunia kantor fresh luas: aerial luar gedung -> parkir -> lobi ->
// lift/koridor -> ruang kerja jam 17.00. Narasi Kore natural (tempo asli,
// jeda visual): A f75-157, B f185-244, C f265-304, D f335-453.
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 510;
export const D_SCALE = 0.5;
export const SUN_DIR: [number, number, number] = [-0.54, 0.63, 0.56];
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
export const ANKLE_D = 0.034;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const hermite = (p0: number, p1: number, m0: number, m1: number, u: number) => {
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

// Beats (frame): pintu masuk terbuka, lift, jam 17.00, laptop tutup, papan,
// berdiri, tas, tepuk laptop, jalan keluar celah meja, balon bos, membeku.
export const BEATS = {
  entrance: [92, 118] as [number, number],
  lift: [122, 148] as [number, number],
  clock1700: 185,
  laptopClose: [195, 216] as [number, number],
  board: [238, 320] as [number, number],
  stand: [220, 252] as [number, number],
  bagGrab: [245, 272] as [number, number],
  patLaptop: [272, 300] as [number, number],
  walkSide: 308,          // stepWalk 3 langkah menyamping di belakang meja
  walkFront: 342,         // stepWalk 4 langkah ke depan lewat celah meja
  speech: [362, 438] as [number, number],
  freeze: 402,
};
export const BOARD = { lines: ["17.00", "TEPAT WAKTU"] as [string, string], bg: "#0e7a6e",
  pos: [0, 2.48, 0.3] as [number, number, number], w: 2.05 };
// Balon tepat di atas kepala pembicara: bos duduk di x=1.6, z=1.38,
// kepala atas ~y1.38; pusat balon x=1.55 (5 cm dari pusat bos, ekor tetap di atas kepalanya), ekor tengah bawah
// menunjuk lurus ke kepalanya. w diperkecil supaya balon utuh di bingkai
// saat kamera orbit dan bos masih dekat tepi kiri (f362-438).
export const SPEECH = { lines: ["Pulang cepat amat?", "Kurang loyal ya?"] as [string, string],
  pos: [1.55, 1.7, 1.2] as [number, number, number], w: 0.98 };
const easeOutBack = (x: number) => {
  const t = clamp01(x), c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  if (F > span[1] - 9) return ease((span[1] - F) / 9);
  return easeOutBack((F - span[0]) / 12);
};
/** Jam dinding: 16:56:30 -> tepat 17:00 di f185, lalu diam di 17:00. */
export const clockMinutes = (F: number): number =>
  16 * 60 + 56.5 + 3.5 * seg(F, 120, BEATS.clock1700);

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number; focus?: number; handheld?: number };
type CamSeg = { f0: number; f1: number; technique: string; kind: "flow" | "crash" | "whip"; from: Shot; to: Shot };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0, focus = 6): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll, focus, handheld: 1 });
// Satu gerakan utama per shot (kosakata 24 teknik), spline menyambung,
// kecepatan tidak pernah nol di luar jeda terkunci; papan/balon utuh di
// jendela tampilnya; jalur kamera bebas tabrakan (lorong tengah parkir,
// pintu lebar, lobi, koridor, di depan deretan meja).
export const CAMERA_SHOTS: CamSeg[] = [
  { f0: 0, f1: 55, technique: "aerial drone orbit + dive luar gedung sore", kind: "flow",
    from: S(11.5, 10.5, -35, 0, 3.2, -13.5, 56, 1.2, 24), to: S(5.2, 4.6, -25.5, 0, 2.2, -13.5, 54, 0.4, 14) },
  { f0: 55, f1: 102, technique: "FPV dive rendah menyusuri parkir ke pintu masuk", kind: "flow",
    from: S(5.2, 4.6, -25.5, 0, 2.2, -13.5, 54, 0.4, 14), to: S(1.1, 1.75, -16.2, 0, 1.6, -13, 52, -0.4, 6) },
  { f0: 102, f1: 142, technique: "tracking lobi melewati resepsionis menuju lift", kind: "flow",
    from: S(1.1, 1.75, -16.2, 0, 1.6, -13, 52, -0.4, 6), to: S(-1.15, 1.95, -10.9, -2.7, 1.6, -8.5, 52, 0.5, 4) },
  { f0: 142, f1: 175, technique: "whip pan lift ke koridor + FPV koridor", kind: "whip",
    from: S(-1.15, 1.95, -10.9, -2.7, 1.6, -8.5, 52, 0.5, 4), to: S(0.25, 1.9, -4.4, 0.1, 2.0, 0.6, 52, -0.3, 6) },
  { f0: 175, f1: 208, technique: "crash zoom jam dinding menuju 17.00", kind: "crash",
    from: S(0.25, 1.9, -4.4, 0.1, 2.0, 0.6, 52, -0.3, 6), to: S(0.38, 2.82, -1.05, 0.12, 3.08, 2.9, 44, 0.2, 4) },
  { f0: 208, f1: 268, technique: "orbit keluar jam ke Raka menutup laptop, papan pop", kind: "flow",
    from: S(0.38, 2.82, -1.05, 0.12, 3.08, 2.9, 44, 0.2, 4), to: S(-1.75, 2.0, -5.3, 0.1, 1.4, 0.8, 54, -0.5, 6) },
  { f0: 268, f1: 328, technique: "truck mengikuti Raka berdiri ambil tas tepuk laptop", kind: "flow",
    from: S(-1.75, 2.0, -5.3, 0.1, 1.4, 0.8, 54, -0.5, 6), to: S(1.45, 1.88, -5.1, 0.12, 1.38, 0.85, 55, 0.4, 6) },
  { f0: 328, f1: 430, technique: "orbit dua-shot Raka keluar meja, balon kata bos", kind: "flow",
    from: S(1.45, 1.88, -5.1, 0.12, 1.38, 0.85, 55, 0.4, 6), to: S(-1.85, 1.92, -4.65, 0.32, 1.48, 0.6, 54, -0.3, 5.5) },
  { f0: 430, f1: 510, technique: "dolly push close-up wajah membeku senyum kaku", kind: "flow",
    from: S(-1.85, 1.92, -4.65, 0.32, 1.48, 0.6, 54, -0.3, 5.5), to: S(-0.52, 1.56, -1.5, -0.84, 1.44, 0.05, 45, 0.1, 1.8) },
];
export const cameraTechniqueAt = (F: number) =>
  CAMERA_SHOTS.find((s) => F >= s.f0 && F < s.f1)?.technique ?? "dolly push";
type CamKey = { f: number } & Shot;
const CAM_KEYS: CamKey[] = (() => {
  const keys: CamKey[] = [];
  for (const segm of CAMERA_SHOTS) {
    if (!keys.length || keys[keys.length - 1].f !== segm.f0) keys.push({ f: segm.f0, ...segm.from });
    if (segm.kind === "crash") {
      const mixS = (a: Shot, b: Shot, t: number): Shot => ({
        pos: a.pos.map((v, i) => lerp(v, b.pos[i], t)) as Shot["pos"],
        target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Shot["target"],
        fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t),
        focus: lerp(a.focus ?? 6, b.focus ?? 6, t), handheld: 1 });
      keys.push({ f: segm.f0 + 8, ...mixS(segm.from, segm.to, -0.02) });
      keys.push({ f: segm.f0 + Math.round((segm.f1 - segm.f0) * 0.45), ...mixS(segm.from, segm.to, 0.48) });
      keys.push({ f: segm.f0 + Math.round((segm.f1 - segm.f0) * 0.8), ...mixS(segm.from, segm.to, 0.86) });
    }
    keys.push({ f: segm.f1, ...segm.to });
  }
  return keys;
})();
const CAM_KEY_FRAMES = CAM_KEYS.map((k) => k.f);
export const cinemaCam = (F: number): Shot => {
  const f = clampRange(F, 0, FRAMES - 1);
  const ks = CAM_KEY_FRAMES;
  const sp = (vals: number[], tension = 0.6) => splineAt(ks, vals, f, tension);
  const pos = [0, 1, 2].map((a) => sp(CAM_KEYS.map((k) => k.pos[a]))) as [number, number, number];
  const target = [0, 1, 2].map((a) => sp(CAM_KEYS.map((k) => k.target[a]))) as [number, number, number];
  // micro-drift hidup (mengecil saat aerial jauh), kamera tidak pernah mati
  const drift = f < 102 ? 0.35 : 1;
  pos[0] += drift * (0.04 * Math.sin(f * 0.11) + 0.009 * Math.sin(f * 0.31));
  pos[1] += drift * 0.014 * Math.sin(f * 0.083 + 1.7);
  target[0] += drift * 0.012 * Math.sin(f * 0.07 + 0.6);
  target[1] += drift * 0.01 * Math.sin(f * 0.09 + 0.4);
  const segm = CAMERA_SHOTS.find((x) => f >= x.f0 && f < x.f1);
  const whipKick = segm?.kind === "whip"
    ? 2.6 * Math.sin(clamp01((f - segm.f0) / Math.max(1, segm.f1 - segm.f0)) * Math.PI) : 0;
  return { pos, target, fov: clampRange(sp(CAM_KEYS.map((k) => k.fov), 0.82), 40, 60),
    roll: sp(CAM_KEYS.map((k) => k.roll), 0.82) + whipKick + 0.28 * Math.sin(f * 0.05),
    focus: sp(CAM_KEYS.map((k) => k.focus ?? 6), 0.82), handheld: 1 };
};
export const flashOpacity = (_F: number) => 0;
