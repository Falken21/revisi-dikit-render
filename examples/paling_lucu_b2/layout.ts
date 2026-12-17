// Yang Paling Lucu, Jarang Ditanya · Bagian 2 (12-32 dtk) semua DUDUK di kursi — gaya GEN (Gen3D)
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 510;
export const D_SCALE = 0.5;
export const PHRASES: [number, number][] = [[0, 300], [300, 600]];
export const SUN_DIR: [number, number, number] = [-0.42, 0.6, 0.68];
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
export const SHIRT_SLEEVES = false;
export const ANKLE_D = 0.034;
export const SHELF = { x: 0.72, z: 1.72, w: 1.9, heroY: 1.18 };
export const BOX_HOME: [number, number, number][] = [[0.48, 1.39, 1.6], [0.96, 1.39, 1.6]];
export const GRAB_F = 9999;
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
export const BOARDS = {
  tagihan: { span: [90, 124] as [number, number], lines: ["TAGIHAN", "PESAN DARI RUMAH"] as [string, string], bg: "#26355e" },
};
// Balon kata teman (Tio, kuning di kiri Raka): pop saat ia bilang
// "Tumben nggak lucu" (~12,7 dtk), ekor menunjuk ke Tio. Bukan papan pop.
export const SPEECH = { span: [382, 478] as [number, number],
  lines: ["Tumben", "nggak lucu!"] as [string, string],
  pos: [0.5, 1.7, 0.92] as [number, number, number], w: 1.32 };
export const easeOutBack = (x: number) => {
  const t = clamp01(x), c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  if (F > span[1] - 8) return ease((span[1] - F) / 8);
  return easeOutBack((F - span[0]) / 11);
};
export const BOARD_POS: [number, number, number] = [0, 2.02, 0.45];
export const BOARD_W = 1.5;
export const boardStateB1 = (F: number, name: string): { pos: [number, number, number]; scale: number } => {
  const def = BOARDS[name as keyof typeof BOARDS];
  const k = popScale(F, def.span);
  return { pos: [BOARD_POS[0], BOARD_POS[1] + 0.07 * k + 0.012 * Math.sin(F * 0.16), BOARD_POS[2]], scale: k };
};
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number; focus?: number; handheld?: number };
type CamSeg = { f0: number; f1: number; technique: string; kind: "flow" | "crash" | "whip"; from: Shot; to: Shot };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0, focus = 6): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll, focus, handheld: 1 });
export const CAMERA_SHOTS: CamSeg[] = [
  { f0: 0, f1: 55, technique: "orbit depan tongkrongan duduk", kind: "flow", from: S(0, 1.4, -6.1, 0, 1.05, 0.55, 54, 0), to: S(-2.1, 1.65, -5.5, 0, 1.05, 0.55, 52, 0.8) },
  { f0: 55, f1: 105, technique: "orbit melingkari pedestal ke HP", kind: "flow", from: S(-2.1, 1.65, -5.5, 0, 1.05, 0.55, 52, 0.8), to: S(-1.7, 1.05, -4.2, 0.1, 0.82, 0.15, 50, -1.0, 4.6) },
  { f0: 105, f1: 145, technique: "crash zoom HP wajah Raka", kind: "crash", from: S(-1.7, 1.05, -4.2, 0.1, 0.82, 0.15, 50, -1.0, 4.6), to: S(-0.42, 1.02, -2.25, 0.16, 0.8, 0.16, 40, 0.5, 2.6) },
  { f0: 145, f1: 192, technique: "orbit over shoulder masuk POV Raka", kind: "flow", from: S(-0.42, 1.02, -2.25, 0.16, 0.8, 0.16, 40, 0.5, 2.6), to: S(0.78, 1.58, 1.02, 0.16, 0.72, 0.2, 40, -0.6, 1.2) },
  { f0: 192, f1: 255, technique: "POV Raka melihat HP tagihan push in dekat", kind: "flow", from: S(0.78, 1.58, 1.02, 0.16, 0.72, 0.2, 40, -0.6, 1.2), to: S(0.66, 1.42, 0.86, 0.15, 0.72, 0.2, 38, 0.4, 1.05) },
  { f0: 255, f1: 308, technique: "orbit keluar POV whip ke depan", kind: "whip", from: S(0.66, 1.42, 0.86, 0.15, 0.72, 0.2, 38, 0.4, 1.05), to: S(-2.35, 1.18, -4.85, -0.25, 1.02, 0.55, 54, 1.2) },
  { f0: 308, f1: 362, technique: "truck rendah teman bercanda", kind: "flow", from: S(-2.35, 1.18, -4.85, -0.25, 1.02, 0.55, 54, 1.2), to: S(2.0, 1.02, -4.75, 0.25, 1.05, 0.55, 52, -1.2) },
  { f0: 362, f1: 420, technique: "dolly zoom Raka diam tumben", kind: "flow", from: S(2.0, 1.02, -4.75, 0.25, 1.05, 0.55, 52, -1.2), to: S(0.3, 1.28, -3.3, 0, 1.12, 0.55, 59, 0.2, 4.2) },
  { f0: 420, f1: 460, technique: "handheld crash telat tertawa", kind: "crash", from: S(0.3, 1.28, -3.3, 0, 1.12, 0.55, 59, 0.2, 4.2), to: S(-0.8, 1.48, -3.6, 0, 1.12, 0.55, 44, -1.8, 4.0) },
  { f0: 460, f1: 510, technique: "crane up out reveal", kind: "flow", from: S(-0.8, 1.48, -3.6, 0, 1.12, 0.55, 44, -1.8, 4.0), to: S(1.7, 3.0, -7.6, 0, 1.0, 0.65, 56, 0.8) },
];
export const cameraTechniqueAt = (F: number) => CAMERA_SHOTS.find((s) => F >= s.f0 && F < s.f1)?.technique ?? "crane up";
type CamKey = { f: number } & Shot;
const CAM_KEYS: CamKey[] = (() => {
  const keys: CamKey[] = [];
  for (const segm of CAMERA_SHOTS) {
    if (!keys.length || keys[keys.length - 1].f !== segm.f0) keys.push({ f: segm.f0, ...segm.from });
    if (segm.kind === "crash") {
      const mixS = (a: Shot, b: Shot, t: number): Shot => ({
        pos: a.pos.map((v, i) => lerp(v, b.pos[i], t)) as Shot["pos"],
        target: a.target.map((v, i) => lerp(v, b.target[i], t)) as Shot["target"],
        fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t), focus: lerp(a.focus ?? 6, b.focus ?? 6, t), handheld: 1 });
      keys.push({ f: segm.f0 + 9, ...mixS(segm.from, segm.to, -0.02) });
      keys.push({ f: segm.f0 + Math.round((segm.f1-segm.f0)*0.45), ...mixS(segm.from, segm.to, 0.48) });
      keys.push({ f: segm.f0 + Math.round((segm.f1-segm.f0)*0.8), ...mixS(segm.from, segm.to, 0.86) });
    }
    keys.push({ f: segm.f1, ...segm.to });
  }
  return keys;
})();

const EXTRA_KEYS: CamKey[] = [
  { f: 160, ...S(1.4, 1.38, -1.2, 0.08, 0.82, 0.2, 44, 1.2, 2.2) },
  { f: 177, ...S(1.08, 1.52, 0.38, 0.12, 0.74, 0.2, 41, 0.2, 1.5) },
  { f: 270, ...S(-2.4, 1.95, 0.3, 0.0, 0.9, 0.4, 47, -1.0, 3.4) },
  { f: 290, ...S(-2.75, 1.45, -2.1, -0.1, 1.0, 0.5, 52, 0.8, 4.5) },
];
CAM_KEYS.push(...EXTRA_KEYS); CAM_KEYS.sort((a, b) => a.f - b.f);
export const CAM_KEY_FRAMES = CAM_KEYS.map((k) => k.f);
export const cinemaCam = (F: number): Shot => {
  const f = clampRange(F, 0, FRAMES - 1);
  const ks = CAM_KEY_FRAMES;
  const sp = (vals: number[], tension = 0.6) => splineAt(ks, vals, f, tension);
  const pos = [0, 1, 2].map((a) => sp(CAM_KEYS.map((k) => k.pos[a]))) as [number, number, number];
  const target = [0, 1, 2].map((a) => sp(CAM_KEYS.map((k) => k.target[a]))) as [number, number, number];
  pos[0] += 0.045 * Math.sin(f * 0.11) + 0.01 * Math.sin(f * 0.31) + 0.008 * Math.sin(f * 0.043 + 1.3);
  pos[1] += 0.015 * Math.sin(f * 0.083 + 1.7) + 0.006 * Math.sin(f * 0.031);
  target[0] += 0.012 * Math.sin(f * 0.07 + 0.6); target[1] += 0.01 * Math.sin(f * 0.09 + 0.4);
  const segm = CAMERA_SHOTS.find((x) => f >= x.f0 && f < x.f1);
  const whipKick = segm?.kind === "whip" ? 2.4 * Math.sin(clamp01((f - segm.f0) / Math.max(1, segm.f1 - segm.f0)) * Math.PI) : 0;
  return { pos, target, fov: clampRange(sp(CAM_KEYS.map((k) => k.fov), 0.82), 42, 60),
    roll: sp(CAM_KEYS.map((k) => k.roll), 0.82) + whipKick + 0.3 * Math.sin(f * 0.05), focus: sp(CAM_KEYS.map((k) => k.focus ?? 6), 0.82), handheld: 1 };
};
export const doorOpenB1 = (_F: number) => 0;
export const flashOpacity = (_F: number) => 0;
