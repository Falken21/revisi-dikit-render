// Kucing Jatuh Berdiri · Bagian 1 (frasa 1-5, 15.2 dtk) · pure numbers.
// Cat falls TOWARD camera: body long axis = z (head at -z, facing camera),
// so the righting reflex is a roll around z, readable in the screen plane.
// Head rights first, front body next, rear body last (real reflex order).
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 456; // 15.2 s
export const PHRASES: [number, number, string][] = [
  [0, 99, "Jatuh terbalik dari lemari, kucing tetap mendarat seperti atlet!"],
  [99, 177, "Rahasianya bukan sembilan nyawa, tapi sains tubuhnya."],
  [177, 267, "Namanya refleks membalik badan, kemampuan bawaan sejak kecil."],
  [267, 366, "Sistem keseimbangan di telinga dalamnya langsung membaca arah jatuh."],
  [366, 456, "Matanya ikut membantu menentukan mana atas dan bawah."],
];
/** sun TO direction: behind the cat at the back window, up-right, so the
 *  cat's real shadow-map silhouette falls toward camera across the rug */
export const SUN_DIR: [number, number, number] = [0.34, 0.64, 0.69];
/** face geometry (metres, head-local): symmetric, centred, proportional */
export const FACE = { headR: 0.34, eyeX: 0.135, eyeY: 0.07, eyeR: 0.072, noseY: -0.075, mouthY: -0.17, earX: 0.21, earY: 0.3 };
export const LEG_LEN = 0.58; // body centre -> paw sole when standing

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export type CatPose = {
  pos: [number, number, number]; yaw: number; pitch: number;
  rollF: number; rollR: number; rollH: number; // degrees, around body axis
  tuckF: number; spread: number; sit: number; squash: number;
  eye: number; pupil: [number, number]; earFlat: number; brow: number;
  mouthO: number; smile: number; headTilt: number; tail: number; breathe: number;
};
type Key = Partial<CatPose> & { f: number };
const BASE: CatPose = { pos: [0, LEG_LEN, 0], yaw: 0, pitch: 0, rollF: 0, rollR: 0, rollH: 0,
  tuckF: 0, spread: 0.25, sit: 0, squash: 1, eye: 0.9, pupil: [0, 0], earFlat: 0, brow: 0,
  mouthO: 0, smile: 0.4, headTilt: 0, tail: 0.5, breathe: 0 };
// keyframes per phrase; every field interpolates with speed-ramp easing
const KEYS: Key[] = [
  // frasa 1: tidur di atas lemari -> terguling terbalik -> memuntir -> mendarat atlet
  { f: 0,   pos: [-1.42, 2.72, 0.98], yaw: 1.15, rollF: 128, rollR: 142, rollH: 120, tuckF: 0.85, spread: 0.05, eye: 0.06, earFlat: 0.25, mouthO: 0, smile: 0.25, tail: 0.25 },
  // anticipation: sleep-stir winds BACK against the coming roll, ear twitches
  { f: 8,   pos: [-1.46, 2.75, 1.04], yaw: 1.24, rollF: 116, rollR: 130, rollH: 108, tuckF: 0.95, spread: 0.02, eye: 0.16, earFlat: 0.5, brow: 0.25, smile: 0.1, tail: 0.4, squash: 0.95 },
  { f: 16,  pos: [-1.3, 2.7, 0.66], yaw: 0.72, rollF: 168, rollR: 178, rollH: 160, tuckF: 0.7, eye: 0.35, earFlat: 0.6, brow: 0.7, mouthO: 0.35, smile: 0 },
  // slip stretch: body elongates as paws lose the wardrobe edge
  { f: 22,  pos: [-1.16, 2.56, 0.46], yaw: 0.52, rollF: 176, rollR: 186, rollH: 136, tuckF: 0.5, spread: 0.34, eye: 0.95, earFlat: 0.9, brow: 0.9, mouthO: 0.8, smile: 0, squash: 1.09, tail: 0.95 },
  { f: 28,  pos: [-1.02, 2.42, 0.3], yaw: 0.38, rollF: 172, rollR: 182, rollH: 118, tuckF: 0.75, spread: 0.1, eye: 1.3, earFlat: 1, brow: 1, mouthO: 1, smile: 0, tail: 0.9 },
  { f: 48,  pos: [-0.58, 1.72, -0.08], yaw: 0.18, rollF: 96, rollR: 152, rollH: 34, tuckF: 1, spread: 0.75, eye: 1.25, pupil: [0, -0.7], earFlat: 0.9, brow: 0.9, mouthO: 0.85, smile: 0, tail: 1 },
  { f: 66,  pos: [-0.28, 1.02, -0.3], yaw: 0.06, rollF: 26, rollR: 58, rollH: 6, tuckF: 0.35, spread: 1, eye: 1.15, pupil: [0, -0.85], earFlat: 0.45, brow: 0.5, mouthO: 0.4, smile: 0.1 },
  { f: 80,  pos: [-0.12, 0.5, -0.38], yaw: 0, rollF: 2, rollR: 5, rollH: 0, tuckF: 0.3, spread: 0.9, squash: 0.8, eye: 1.1, pupil: [0, -0.4], earFlat: 0.3, brow: 0.3, mouthO: 0.25, smile: 0.3 },
  // landing spring: deep absorb -> rebound proud -> small settle dip (overshoot)
  { f: 85,  pos: [-0.12, 0.465, -0.38], rollF: -3.5, rollR: -5, rollH: -2, tuckF: 0.42, spread: 0.95, squash: 0.73, eye: 1.12, pupil: [0, -0.15], earFlat: 0.38, brow: 0.35, mouthO: 0.3, smile: 0.2, pitch: -0.09 },
  { f: 90,  pos: [-0.12, 0.62, -0.38], rollF: 0, rollR: 0, rollH: 0, tuckF: 0, spread: 0.55, squash: 1.06, eye: 0.92, pupil: [0, 0.15], earFlat: 0, brow: 0, mouthO: 0, smile: 1, pitch: 0.06, tail: 0.85 },
  { f: 95,  pos: [-0.12, 0.582, -0.39], rollF: 1.6, rollR: 2.2, spread: 0.46, squash: 0.965, eye: 0.9, smile: 0.9, pitch: 0.01, headTilt: 0.05 },
  { f: 99,  pos: [-0.12, 0.6, -0.38], spread: 0.4, squash: 1, eye: 0.9, smile: 0.85, pitch: -0.05 },
  // frasa 2: crouch anticipation, lalu duduk tegak, 9 nyawa pop dicoret, geleng
  { f: 105, pos: [-0.08, 0.52, -0.41], sit: 0.5, pitch: 0.3, spread: 0.36, squash: 0.94, eye: 0.94, smile: 0.7, headTilt: -0.06 },
  { f: 112, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.48, spread: 0.3, eye: 0.95, smile: 0.55, headTilt: 0.1 },
  { f: 138, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.48, eye: 1.05, brow: 0.35, smile: 0.2, headTilt: -0.08 },
  { f: 152, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.5, yaw: 0.34, eye: 0.8, brow: 0.8, smile: 0, mouthO: 0.12, headTilt: 0.14 },
  { f: 164, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.5, yaw: -0.34, eye: 0.8, brow: 0.8, smile: 0.05, headTilt: -0.14 },
  // anticipation lean toward sofa before the whip/flash replay transition
  { f: 170, pos: [-0.02, 0.43, -0.4], sit: 0.9, pitch: 0.6, yaw: 0.24, squash: 0.93, eye: 1.05, brow: 0.45, smile: 0.35, headTilt: 0.12, tail: 0.9 },
  { f: 176, pos: [0.04, 0.5, -0.36], sit: 0.55, pitch: 0.38, yaw: 0.4, squash: 1.05, eye: 1.15, brow: 0.6, smile: 0.15, mouthO: 0.3, headTilt: 0.06 },
  // frasa 3: replay dari sofa, memuntir, mendarat (whip/flash transition at 177)
  { f: 178, pos: [1.22, 1.34, 0.72], yaw: 0.55, sit: 0, pitch: 0, rollF: 176, rollR: 184, rollH: 140, tuckF: 0.8, spread: 0.1, eye: 1.3, earFlat: 1, brow: 1, mouthO: 1, smile: 0, tail: 0.95 },
  { f: 188, pos: [1.06, 1.38, 0.5], yaw: 0.42, rollF: 152, rollR: 178, rollH: 92, tuckF: 0.9, spread: 0.4, eye: 1.28, earFlat: 0.95, brow: 0.95, mouthO: 0.9, smile: 0, squash: 1.05 },
  { f: 198, pos: [0.88, 1.28, 0.28], yaw: 0.3, rollF: 128, rollR: 168, rollH: 58, tuckF: 1, spread: 0.6, eye: 1.25, pupil: [0, -0.7], earFlat: 0.9, brow: 0.9, mouthO: 0.8, smile: 0 },
  { f: 220, pos: [0.46, 0.98, -0.14], yaw: 0.12, rollF: 52, rollR: 108, rollH: 14, tuckF: 0.9, spread: 0.95, eye: 1.18, pupil: [0, -0.85], earFlat: 0.6, brow: 0.6, mouthO: 0.5, smile: 0.1, tail: 1 },
  { f: 240, pos: [0.18, 0.52, -0.38], yaw: 0.02, rollF: 4, rollR: 10, rollH: 1, tuckF: 0.25, spread: 1, squash: 0.82, eye: 1.1, pupil: [0, -0.35], earFlat: 0.3, brow: 0.3, mouthO: 0.2, smile: 0.35 },
  { f: 245, pos: [0.17, 0.47, -0.39], rollF: -3, rollR: -4, rollH: -1.5, tuckF: 0.4, spread: 0.96, squash: 0.74, eye: 1.1, earFlat: 0.36, brow: 0.32, mouthO: 0.26, smile: 0.25, pitch: -0.08 },
  { f: 252, pos: [0.16, 0.62, -0.4], rollF: 0, rollR: 0, rollH: 0, tuckF: 0, spread: 0.55, squash: 1.05, eye: 0.92, pupil: [0, 0.1], earFlat: 0, brow: 0, mouthO: 0, smile: 1, pitch: 0.06, tail: 0.9 },
  { f: 258, pos: [0.14, 0.585, -0.41], rollF: 1.4, rollR: 2, spread: 0.47, squash: 0.97, eye: 0.93, smile: 0.88, pitch: 0.01, headTilt: -0.05 },
  { f: 266, pos: [0.1, 0.6, -0.42], spread: 0.42, squash: 1, eye: 0.95, smile: 0.8, pitch: -0.04 },
  // frasa 4: duduk, telinga dalam menyala (sisipan), kepala miring mendengar arah jatuh
  { f: 282, pos: [-0.18, 0.45, -0.48], sit: 1, pitch: 0.48, yaw: -0.18, eye: 1.0, pupil: [0.55, 0.45], brow: 0.25, smile: 0.35, headTilt: 0.34, earFlat: 0.1 },
  { f: 315, pos: [-0.18, 0.45, -0.48], sit: 1, pitch: 0.5, yaw: -0.22, eye: 1.08, pupil: [0.65, 0.3], brow: 0.4, smile: 0.25, headTilt: 0.42, earFlat: 0.05, mouthO: 0.18 },
  { f: 345, pos: [-0.18, 0.45, -0.48], sit: 1, pitch: 0.48, yaw: -0.12, eye: 0.95, pupil: [0.3, -0.5], brow: 0.2, smile: 0.55, headTilt: 0.2 },
  { f: 358, pos: [-0.14, 0.44, -0.48], sit: 0.9, pitch: 0.58, yaw: -0.06, squash: 0.92, eye: 1.1, pupil: [0, 0.55], brow: 0.4, smile: 0.25, headTilt: 0.14, tail: 0.9 },
  { f: 365, pos: [-0.1, 0.58, -0.48], sit: 0.6, pitch: 0.28, yaw: 0, eye: 1.05, pupil: [0, 0.4], smile: 0.4, headTilt: 0.08 },
  // leap bridge into phrase 5: stretch up already twisting (flash masks the cut)
  { f: 371, pos: [-0.03, 1.12, -0.52], sit: 0, pitch: -0.1, yaw: 0.08, rollF: 92, rollR: 126, rollH: 48, tuckF: 0.7, spread: 0.55, squash: 1.1, eye: 1.3, pupil: [0, 0.85], earFlat: 0.9, brow: 0.85, mouthO: 0.8, smile: 0, tail: 1 },
  // frasa 5: POV/roll mata — jatuh slow-motion lagi, kamera ikut berputar, mata menentukan atas-bawah
  { f: 378, pos: [0, 1.55, -0.55], sit: 0, pitch: 0, yaw: 0.1, rollF: 158, rollR: 174, rollH: 96, tuckF: 0.85, spread: 0.35, eye: 1.35, pupil: [0, 0.8], earFlat: 0.95, brow: 0.9, mouthO: 0.9, smile: 0, tail: 1 },
  { f: 390, pos: [0, 1.5, -0.55], yaw: 0.06, rollF: 118, rollR: 150, rollH: 60, tuckF: 0.92, spread: 0.6, eye: 1.34, pupil: [0, 0.3], earFlat: 0.88, brow: 0.82, mouthO: 0.78, smile: 0.02 },
  { f: 408, pos: [0, 1.38, -0.55], yaw: 0.04, rollF: 84, rollR: 128, rollH: 30, tuckF: 0.95, spread: 0.8, eye: 1.32, pupil: [0, -0.2], earFlat: 0.75, brow: 0.7, mouthO: 0.6, smile: 0.05 },
  { f: 432, pos: [0, 1.02, -0.5], yaw: 0, rollF: 24, rollR: 52, rollH: 5, tuckF: 0.4, spread: 1, eye: 1.2, pupil: [0, -0.85], earFlat: 0.4, brow: 0.4, mouthO: 0.3, smile: 0.25 },
  { f: 448, pos: [0, 0.63, -0.45], rollF: 2, rollR: 6, rollH: 0, tuckF: 0.1, spread: 0.85, squash: 0.9, eye: 1.05, pupil: [0, -0.3], earFlat: 0.15, brow: 0.15, mouthO: 0.1, smile: 0.7 },
  { f: 451, pos: [0, 0.585, -0.45], rollF: -2.4, rollR: -3.4, rollH: -1, tuckF: 0.34, spread: 0.92, squash: 0.88, eye: 1.06, earFlat: 0.26, brow: 0.22, mouthO: 0.18, smile: 0.5, pitch: -0.07 },
  { f: 455, pos: [0, 0.62, -0.45], rollF: 0, rollR: 0, rollH: 0, tuckF: 0, spread: 0.6, squash: 1.04, eye: 0.95, pupil: [0, 0.1], earFlat: 0, brow: 0, mouthO: 0, smile: 1, pitch: 0.05, tail: 0.9 },
];
// Resolved key poses (unspecified fields carried forward), interpolated with
// Catmull-Rom Hermite splines: velocity is CONTINUOUS through every key, so
// motion flows key-to-key with natural overshoot instead of the old
// smootherstep-per-segment stop-start at every keyframe (the stiffness).
const RESOLVED: CatPose[] = (() => {
  const acc: CatPose = { ...BASE, pos: [...BASE.pos], pupil: [...BASE.pupil] };
  return KEYS.map((k) => { Object.assign(acc, k); return { ...acc, pos: [...acc.pos], pupil: [...acc.pupil] }; });
})();
const hermite = (p0: number, p1: number, m0: number, m1: number, u: number) => {
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1;
};
/** spline through scalar samples vals[] at key frames, tension<1 softens overshoot.
 *  The f176->178 segment is a flash CUT (replay teleport): spline breaks there —
 *  one-sided tangents, pose switches under the flash, no streak or pre-whip. */
const CUT_FROM = 176;
const spline = (vals: number[], i: number, u: number, tension: number) => {
  if (KEYS[i].f === CUT_FROM) return u < 0.5 ? vals[i] : vals[i + 1];
  const n = KEYS.length, dt = Math.max(1, KEYS[i + 1].f - KEYS[i].f);
  const tan = (k: number) => k <= 0
      ? (vals[1] - vals[0]) / Math.max(1, KEYS[1].f - KEYS[0].f)
    : KEYS[k].f === CUT_FROM || k >= n - 1
      ? (vals[k] - vals[k - 1]) / Math.max(1, KEYS[k].f - KEYS[k - 1].f)
    : KEYS[k - 1].f === CUT_FROM
      ? (vals[k + 1] - vals[k]) / Math.max(1, KEYS[k + 1].f - KEYS[k].f)
    : (vals[k + 1] - vals[k - 1]) / Math.max(1, KEYS[k + 1].f - KEYS[k - 1].f);
  return hermite(vals[i], vals[i + 1], tan(i) * dt * tension, tan(i + 1) * dt * tension, u);
};
const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const catPose = (F: number): CatPose => {
  const f = Math.min(FRAMES - 1, Math.max(0, F));
  let i = 0; while (i < KEYS.length - 2 && f >= KEYS[i + 1].f) i++;
  const u = (f - KEYS[i].f) / Math.max(1, KEYS[i + 1].f - KEYS[i].f);
  const out: CatPose = { ...BASE, pos: [...BASE.pos], pupil: [...BASE.pupil] };
  const scalar = (get: (p: CatPose) => number, tension: number) => spline(RESOLVED.map(get), i, u, tension);
  out.pos = [0, 1, 2].map((a) => scalar((p) => p.pos[a], 0.92)) as [number, number, number];
  out.pupil = [clampRange(scalar((p) => p.pupil[0], 0.7), -1, 1),
               clampRange(scalar((p) => p.pupil[1], 0.7), -1, 1)];
  const TENSION: Partial<Record<keyof CatPose, number>> = {
    yaw: 0.85, pitch: 0.85, rollF: 0.92, rollR: 0.92, rollH: 0.92,
    tuckF: 0.8, spread: 0.8, sit: 0.75, squash: 0.9, eye: 0.65,
    earFlat: 0.8, brow: 0.7, mouthO: 0.7, smile: 0.7, headTilt: 0.85, tail: 0.8,
  };
  (Object.keys(TENSION) as (keyof CatPose)[]).forEach((k) => {
    (out[k] as number) = scalar((p) => p[k] as number, TENSION[k]!);
  });
  out.eye = clampRange(out.eye, 0.03, 1.45); out.earFlat = clampRange(out.earFlat, 0, 1.15);
  out.mouthO = clampRange(out.mouthO, 0, 1.1); out.smile = clampRange(out.smile, 0, 1.1);
  out.tuckF = clampRange(out.tuckF, 0, 1.15); out.spread = clampRange(out.spread, 0, 1.15);
  out.sit = clampRange(out.sit, 0, 1); out.squash = clampRange(out.squash, 0.7, 1.16);
  out.brow = clampRange(out.brow, 0, 1.1);
  out.breathe = Math.sin(f * 0.11) * 0.5 + 0.5; // slower, calmer breath
  out.tail += Math.sin(f * 0.17) * 0.06;
  return out;
};
/** Secondary dynamics derived from actual pose velocity (follow-through):
 *  tail/ears/whiskers/bell trail the motion, body stretches in the fall,
 *  legs paddle while airborne, weight shifts while grounded. */
export type CatDynamics = {
  vx: number; vy: number; vz: number; rollVel: number; airborne: number;
  stretch: number; tailLag: number; earLag: number; whisker: number;
  bellSwing: number; bellBob: number; headLag: number; headBob: number;
  paddle: number; paddlePhase: number; weightShift: number; breatheAmp: number;
  saccade: [number, number];
};
export const catDynamics = (F: number): CatDynamics => {
  const f = Math.min(FRAMES - 1, Math.max(0, F));
  const p = catPose(f), prev = catPose(f - 3), next = catPose(f + 3);
  const vx = (next.pos[0] - prev.pos[0]) / 6, vy = (next.pos[1] - prev.pos[1]) / 6,
    vz = (next.pos[2] - prev.pos[2]) / 6;
  const rollVel = (next.rollF - prev.rollF) / 6; // deg/frame
  // airborne = actually falling/twisting (not merely high up asleep on wardrobe)
  const airborne = clamp01(Math.abs(vy) * 22 + Math.abs(rollVel) / 7 - 0.25);
  const grounded = clamp01(1 - airborne * 1.6) * clamp01(1 - Math.abs(p.rollF) / 60);
  return {
    vx, vy, vz, rollVel, airborne,
    // elongate while falling fast (and a little on the leap up), volume kept in tsx
    stretch: clampRange(-vy * 3.2, -0.05, 0.16) + clampRange(vy * 1.8, 0, 0.08),
    tailLag: clampRange(-rollVel * 0.055, -0.55, 0.55),
    earLag: clampRange(vy * 6.5, -0.55, 0.55),
    whisker: clampRange(-vy * 7.5 + rollVel * 0.014, -0.65, 0.65),
    bellSwing: clampRange(vx * 3.4 - rollVel * 0.02, -0.75, 0.75),
    bellBob: clampRange(-vy * 2.2, -0.3, 0.45),
    headLag: clampRange(-rollVel * 0.011, -0.3, 0.3),
    headBob: clampRange((next.squash - prev.squash) * 0.55, -0.22, 0.22),
    paddle: airborne * (0.3 + 0.7 * clamp01(Math.abs(rollVel) / 5.5)),
    paddlePhase: f * 0.52,
    weightShift: grounded * Math.sin(f * 0.045) * 0.014,
    breatheAmp: 0.45 + p.sit * 0.55 + grounded * 0.25,
    saccade: [Math.sin(f * 0.37) * Math.sin(f * 0.113) * 0.14,
              Math.sin(f * 0.29 + 1.7) * Math.sin(f * 0.091) * 0.1],
  };
};
/** paw sole height above carpet (0 = planted) for the upright standing pose */
export const pawY = (F: number) => { const p = catPose(F); return p.pos[1] - LEG_LEN * p.squash; };

/** pop boards: visible ONLY inside their window (one at a time, when named) */
export const BOARDS = {
  jatuh: [24, 78] as [number, number],     // JATUH TERBALIK?!
  nyawa: [106, 170] as [number, number],   // BUKAN 9 NYAWA
  refleks: [190, 258] as [number, number], // REFLEKS MEMBALIK BADAN
};
/** easeOutBack: pops past 1 then settles (organic overshoot, no hard stop) */
export const easeOutBack = (x: number) => {
  const t = clamp01(x), c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  const inK = easeOutBack((F - span[0]) / 11), outK = ease((span[1] - F) / 8);
  return Math.min(inK, outK);
};
/** 9 lives hearts: pop staggered, crossed one by one, then drop away */
export const heartState = (F: number, i: number) => ({
  pop: ease((F - (104 + i * 4)) / 8),
  cross: ease((F - (138 + i * 2.5)) / 6),
  gone: ease((F - (162 + i * 1.2)) / 10),
});
export const earInset = (F: number) => Math.min(ease((F - 274) / 12), ease((364 - F) / 10)) * (F >= 274 && F <= 364 ? 1 : 0);
export const eyeArrows = (F: number) => Math.min(ease((F - 392) / 12), ease((452 - F) / 8)) * (F >= 392 && F <= 452 ? 1 : 0);
export const flashOpacity = (F: number) => {
  let o = 0; for (const c of [177, 367]) { const d = Math.abs(F - c); if (d < 7) o = Math.max(o, 0.34 * (1 - d / 7)); }
  return o;
};

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
type CamKey = { f: number; move: string } & Shot;
/** one main camera move per phrase, from Falken's 24 techniques */
export const SHOT_LIST: CamKey[] = [
  { f: 0,   pos: [2.7, 2.7, -6.6], target: [-0.85, 1.95, 0.7], fov: 56, roll: 2,   move: "orbit + dolly-in (establish lemari)" },
  { f: 28,  pos: [1.25, 2.25, -5.3], target: [-0.85, 2.05, 0.25], fov: 48, roll: -2, move: "crash zoom + tracking (terguling)" },
  { f: 66,  pos: [0.75, 1.4, -5.0], target: [-0.3, 0.95, -0.3], fov: 50, roll: 1,   move: "pedestal down + tracking (jatuh memuntir)" },
  { f: 99,  pos: [0.4, 1.1, -4.35], target: [-0.1, 0.8, -0.38], fov: 46, roll: 0,   move: "dolly-in (mendarat atlet)" },
  { f: 138, pos: [-1.65, 1.7, -4.9], target: [0.05, 1.2, -0.3], fov: 50, roll: 1.5, move: "orbit kecil (9 nyawa dicoret)" },
  { f: 178, pos: [2.35, 1.85, -5.2], target: [0.95, 1.2, 0.45], fov: 52, roll: -2,  move: "whip pan + truck (replay sofa)" },
  { f: 220, pos: [-2.75, 1.55, -4.05], target: [0.35, 1.05, -0.1], fov: 50, roll: 2,   move: "tracking + orbit (refleks memuntir)" },
  { f: 266, pos: [0.65, 1.65, -5.7], target: [0.05, 0.95, 0], fov: 54, roll: 0,     move: "dolly-out (napas, papan hilang)" },
  { f: 300, pos: [1.15, 1.45, -4.65], target: [0.02, 1.12, -0.3], fov: 46, roll: 1,  move: "crash zoom + rack focus (telinga dalam)" },
  { f: 365, pos: [0.45, 1.55, -4.5], target: [0, 1.25, -0.35], fov: 50, roll: 0,    move: "dolly-out (transisi mata)" },
  { f: 380, pos: [0.1, 1.6, -4.7], target: [0, 1.42, -0.5], fov: 52, roll: 148,     move: "camera roll POV (dunia terbalik)" },
  { f: 455, pos: [0.55, 1.25, -4.9], target: [0, 0.9, -0.45], fov: 50, roll: 0,     move: "roll pulih + pedestal down (atas-bawah ketemu)" },
];
export const cinemaCam = (F: number): Shot => {
  const f = Math.min(FRAMES - 1, Math.max(0, F));
  let i = 0; while (i < SHOT_LIST.length - 2 && f >= SHOT_LIST[i + 1].f) i++;
  const u = (f - SHOT_LIST[i].f) / Math.max(1, SHOT_LIST[i + 1].f - SHOT_LIST[i].f);
  // Hermite spline through shot keys: camera velocity flows through phrase
  // boundaries, never braking to zero at a key (no stop-start stiffness).
  const camSpline = (vals: number[], tension: number) => {
    const n = SHOT_LIST.length, dt = Math.max(1, SHOT_LIST[i + 1].f - SHOT_LIST[i].f);
    const tan = (k: number) => k <= 0 ? (vals[1] - vals[0]) / Math.max(1, SHOT_LIST[1].f - SHOT_LIST[0].f)
      : k >= n - 1 ? (vals[n - 1] - vals[n - 2]) / Math.max(1, SHOT_LIST[n - 1].f - SHOT_LIST[n - 2].f)
      : (vals[k + 1] - vals[k - 1]) / Math.max(1, SHOT_LIST[k + 1].f - SHOT_LIST[k - 1].f);
    return hermite(vals[i], vals[i + 1], tan(i) * dt * tension, tan(i + 1) * dt * tension, u);
  };
  const pos = [0, 1, 2].map((a) => camSpline(SHOT_LIST.map((s) => s.pos[a]), 0.88)) as [number, number, number];
  const target = [0, 1, 2].map((a) => camSpline(SHOT_LIST.map((s) => s.target[a]), 0.88)) as [number, number, number];
  // lead the cat slightly: target leans into its velocity, like an operator
  const dyn = catDynamics(f);
  target[0] += dyn.vx * 1.1; target[1] += dyn.vy * 0.55;
  // living handheld: layered incommensurate drifts, never perfectly still
  pos[0] += 0.02 * Math.sin(f * 0.11) + 0.008 * Math.sin(f * 0.043 + 1.3);
  pos[1] += 0.015 * Math.sin(f * 0.083 + 1.7) + 0.006 * Math.sin(f * 0.031);
  target[0] += 0.012 * Math.sin(f * 0.07 + 0.6); target[1] += 0.01 * Math.sin(f * 0.09 + 0.4);
  const roll = clampRange(camSpline(SHOT_LIST.map((s) => s.roll), 0.82), -6, 164);
  return { pos, target, fov: clampRange(camSpline(SHOT_LIST.map((s) => s.fov), 0.8), 42, 60),
    roll: roll + (Math.abs(roll) < 10 ? 0.3 * Math.sin(f * 0.05) + 0.12 * Math.sin(f * 0.023) : 0) };
};
