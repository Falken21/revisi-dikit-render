// Kantor Ep.4 Bagian 2 (prompt Falken 18 Des 2026) · 17 dtk, 5 shot.
// Narasi Kore natural jeda 0,3 dtk antarkalimat:
//  S1 0,25-2,74 | S2 3,05-6,27 | S3 6,57-9,53 | S4 9,83-13,45 | S5 13,75-15,81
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
export const BEATS = {
  text1: [8, 80] as [number, number],
  womanStand: [22, 48] as [number, number],
  womanWalkSide: 52, womanWalkFront: 82,
  nod: [148, 188] as [number, number],
  phone: [182, 268] as [number, number],
  typing: [270, 345] as [number, number],
  thumbsUp: [364, 402] as [number, number],
  bapakStand: [400, 424] as [number, number],
  bapakWalk: 428,
  night: [318, 438] as [number, number],
  text2: [428, 502] as [number, number],
  fadeOut: [492, 510] as [number, number],
};
export const BOARD = { lines: ["KEESOKAN", "HARINYA"] as [string, string], bg: "#26355e",
  pos: [0, 2.12, -0.3] as [number, number, number], w: 1.65 };
export const BOARD2 = { lines: ["Yang penting", "kelihatan lembur."] as [string, string], bg: "#0e7a6e",
  pos: [0, 2.42, -0.1] as [number, number, number], w: 2.1 };
export const SPEECH = { lines: ["", ""] as [string, string],
  pos: [0, 2.2, 1.2] as [number, number, number], w: 0.98 };
const easeOutBack = (x: number) => {
  const t = clamp01(x), c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  if (F > span[1] - 9) return ease((span[1] - F) / 9);
  return easeOutBack((F - span[0]) / 12);
};
export const clockMinutes = (F: number): number => 17 * 60 + 180 * seg(F, 305, 465);
export const nightT = (F: number): number => seg(F, BEATS.night[0], BEATS.night[1]);
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number; focus?: number; handheld?: number };
type CamSeg = { f0: number; f1: number; technique: string; kind: "flow" | "crash" | "whip"; from: Shot; to: Shot };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, roll = 0, focus = 6): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll, focus, handheld: 1 });
export const CAMERA_SHOTS: CamSeg[] = [
  { f0: 0, f1: 90, technique: "shot1 wide belakang meja dolly-in ke Raka, teks KEESOKAN HARINYA", kind: "flow",
    from: S(0, 3.05, -6.9, 0, 1.5, 1.0, 56, 0.4, 8), to: S(0.25, 2.5, -4.3, 0, 1.48, 1.1, 54, -0.3, 5.5) },
  { f0: 90, f1: 136, technique: "shot2 orbit over-shoulder close-up monitor SELESAI", kind: "whip",
    from: S(0.25, 2.5, -4.3, 0, 1.48, 1.1, 54, -0.3, 5.5), to: S(1.05, 1.78, 2.4, 0.28, 1.22, 0.5, 47, 0.3, 2.2) },
  { f0: 136, f1: 180, technique: "shot2 tilt-up wajah Raka melirik jam 17.00, bapak mengangguk", kind: "flow",
    from: S(1.05, 1.78, 2.4, 0.28, 1.22, 0.5, 47, 0.3, 2.2), to: S(-0.95, 2.0, -3.45, 0.78, 1.52, 1.3, 54, -0.3, 4.2) },
  { f0: 180, f1: 196, technique: "shot3 truck samping, Raka angkat HP depan wajah", kind: "flow",
    from: S(-0.95, 2.0, -3.45, 0.78, 1.52, 1.3, 54, -0.3, 4.2), to: S(-1.75, 1.7, -1.6, 0.0, 1.18, 1.05, 50, 0.1, 2.6) },
  { f0: 196, f1: 210, technique: "shot3 orbit depan wajah + punggung HP", kind: "flow",
    from: S(-1.75, 1.7, -1.6, 0.0, 1.18, 1.05, 50, 0.1, 2.6), to: S(0.35, 1.52, -1.3, 0.0, 1.16, 1.0, 48, 0.15, 2.4) },
  { f0: 210, f1: 222, technique: "shot3 orbit sisi kanan meja bapak", kind: "flow",
    from: S(0.35, 1.52, -1.3, 0.0, 1.16, 1.0, 48, 0.15, 2.4), to: S(1.55, 1.55, -0.2, -0.02, 1.14, 0.98, 46, 0.2, 1.8) },
  { f0: 222, f1: 234, technique: "shot3 orbit belakang-samping, layar HP mulai terbaca", kind: "flow",
    from: S(1.55, 1.55, -0.2, -0.02, 1.14, 0.98, 46, 0.2, 1.8), to: S(1.35, 1.6, 1.35, -0.02, 1.13, 0.98, 44, 0.25, 1.4) },
  { f0: 234, f1: 252, technique: "shot3 over-shoulder POV layar HP scroll besar", kind: "flow",
    from: S(1.35, 1.6, 1.35, -0.02, 1.13, 0.98, 44, 0.25, 1.4), to: S(0.92, 1.6, 1.92, -0.02, 1.13, 0.98, 44, 0.3, 1.2) },
  { f0: 252, f1: 270, technique: "shot3 tahan POV over-shoulder, scroll HP besar", kind: "flow",
    from: S(0.92, 1.6, 1.92, -0.02, 1.13, 0.98, 44, 0.3, 1.2), to: S(0.74, 1.64, 2.02, -0.02, 1.13, 0.98, 44, 0.3, 1.2) },
  { f0: 270, f1: 308, technique: "shot4a crash zoom jari mengetik dramatis", kind: "crash",
    from: S(0.74, 1.64, 2.02, -0.02, 1.13, 0.98, 44, 0.3, 1.2), to: S(0.62, 2.05, -0.3, -0.05, 0.84, 0.92, 44, 0.2, 1.6) },
  { f0: 308, f1: 345, technique: "shot4b whip over-shoulder monitor kosong kursor berkedip", kind: "whip",
    from: S(0.62, 2.05, -0.3, -0.05, 0.84, 0.92, 44, 0.2, 1.6), to: S(-0.85, 1.78, 2.42, 0.3, 1.22, 0.5, 47, -0.3, 2.2) },
  { f0: 345, f1: 390, technique: "shot4c orbit two-shot bapak acung jempol, Raka senyum gugup", kind: "flow",
    from: S(-0.85, 1.78, 2.42, 0.3, 1.22, 0.5, 47, -0.3, 2.2), to: S(-0.6, 1.85, -3.4, 0.82, 1.38, 1.25, 55, 0.3, 4.6) },
  { f0: 390, f1: 510, technique: "shot5 crane-up zoom-out kantor malam jam 20.00 teks penutup fade", kind: "flow",
    from: S(-0.6, 1.85, -3.4, 0.82, 1.38, 1.25, 55, 0.3, 4.6), to: S(0, 4.35, -6.6, 0, 1.3, 1.25, 56, 0, 8) },
];
export const cameraTechniqueAt = (F: number) =>
  CAMERA_SHOTS.find((s) => F >= s.f0 && F < s.f1)?.technique ?? "zoom-out";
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
  pos[0] += 0.035 * Math.sin(f * 0.11) + 0.008 * Math.sin(f * 0.31);
  pos[1] += 0.013 * Math.sin(f * 0.083 + 1.7);
  target[0] += 0.011 * Math.sin(f * 0.07 + 0.6);
  target[1] += 0.009 * Math.sin(f * 0.09 + 0.4);
  const segm = CAMERA_SHOTS.find((x) => f >= x.f0 && f < x.f1);
  const whipKick = segm?.kind === "whip"
    ? 2.4 * Math.sin(clamp01((f - segm.f0) / Math.max(1, segm.f1 - segm.f0)) * Math.PI) : 0;
  return { pos, target, fov: clampRange(sp(CAM_KEYS.map((k) => k.fov), 0.82), 40, 60),
    roll: sp(CAM_KEYS.map((k) => k.roll), 0.82) + whipKick + 0.26 * Math.sin(f * 0.05),
    focus: sp(CAM_KEYS.map((k) => k.focus ?? 6), 0.82), handheld: 1 };
};
export const flashOpacity = (_F: number) => 0;
export const fadeOutOpacity = (F: number) => seg(F, BEATS.fadeOut[0], BEATS.fadeOut[1]);
