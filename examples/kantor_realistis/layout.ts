// Kantor realistis · layout & cinematic camera (pure numbers).
// Same story beats/marks as kantor_story; the world and camera are the upgrade:
// Revisi-style realistic office + card characters, one main camera move per beat
// chosen from Falken's 24 shot techniques, speed-ramped between keyframes.
export * from "../kantor_story/layout";
import { FRAMES } from "../kantor_story/layout";

/** Sun direction (TO the sun): behind the characters at the back windows,
 *  up-left, so each character's REAL shadow-map silhouette (head, torso,
 *  arms, legs — following the pose) falls toward the camera across the rug.
 *  No fake ellipse pool: the shadow is the model's own projected shape. */
export const SUN_DIR: [number, number, number] = [-0.54, 0.63, 0.56];

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type Key = { f: number; pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number; move: string };

/** Shot list (10 s): orbit+dolly-in establish → crash-zoom/track to the dump →
 *  orbit out on Raka sagging → truck+tilt up to the racing clock → tracking
 *  Sinta out → crane-up pull-back closing. Boards stay whole in their windows. */
export const SHOT_LIST: Key[] = [
  { f: 0,   pos: [1.9, 2.6, -7.1], target: [0, 1.35, 0.4], fov: 58, roll: 1.6,  move: "orbit + dolly-in (establishing)" },
  { f: 55,  pos: [0.35, 2.0, -6.2], target: [0, 1.45, 0.35], fov: 54, roll: 0.4, move: "crash zoom + tracking (folder dump)" },
  { f: 82,  pos: [0.75, 1.85, -5.35], target: [0.05, 1.6, 0.45], fov: 50, roll: -0.8, move: "orbit out + pedestal down (Raka sags, Dimas games)" },
  { f: 118, pos: [-1.25, 1.8, -5.5], target: [0.15, 1.55, 0.5], fov: 51, roll: 0.9, move: "truck + tilt up (clock races)" },
  { f: 168, pos: [-1.45, 2.3, -5.6], target: [0, 2.0, 1.0], fov: 49, roll: 0.2, move: "tracking + orbit (Sinta leaves)" },
  { f: 215, pos: [-0.85, 2.0, -5.7], target: [-0.55, 1.42, 0.15], fov: 52, roll: -0.6, move: "crane up + dolly out (closing)" },
  { f: 262, pos: [0.35, 3.15, -6.85], target: [-0.15, 1.3, 0.45], fov: 56, roll: 0.7, move: "crane up + dolly out (closing)" },
  { f: 299, pos: [0.95, 3.65, -7.35], target: [-0.1, 1.22, 0.5], fov: 58, roll: 0, move: "crane up + dolly out (closing)" },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** speed ramp: slow at both ends, snapping through the middle */
const rampEase = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: number[], b: number[], t: number) =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] as [number, number, number];

export const cinemaCam = (F: number): Shot => {
  const f = Math.min(FRAMES - 1, Math.max(0, F));
  let i = 0;
  while (i < SHOT_LIST.length - 2 && f >= SHOT_LIST[i + 1].f) i++;
  const a = SHOT_LIST[i], b = SHOT_LIST[i + 1];
  const t = rampEase((f - a.f) / Math.max(1, b.f - a.f));
  const pos = lerp3(a.pos, b.pos, t), target = lerp3(a.target, b.target, t);
  // living handheld micro-drift (never a dead still, never shaky)
  pos[0] += 0.018 * Math.sin(f * 0.11); pos[1] += 0.014 * Math.sin(f * 0.083 + 1.7);
  target[0] += 0.012 * Math.sin(f * 0.07 + 0.6); target[1] += 0.01 * Math.sin(f * 0.09);
  return { pos, target, fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) + 0.25 * Math.sin(f * 0.05) };
};

/** white-flash chapter pulse at the two big transitions (dump, 17:00) */
export const flashOpacity = (F: number): number => {
  let o = 0;
  for (const c of [80, 207]) { const d = Math.abs(F - c); if (d < 7) o = Math.max(o, 0.32 * (1 - d / 7)); }
  return o;
};
