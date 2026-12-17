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
  { f: 16,  pos: [-1.3, 2.7, 0.66], yaw: 0.72, rollF: 168, rollR: 178, rollH: 160, tuckF: 0.7, eye: 0.35, earFlat: 0.6, brow: 0.7, mouthO: 0.35, smile: 0 },
  { f: 28,  pos: [-1.02, 2.42, 0.3], yaw: 0.38, rollF: 172, rollR: 182, rollH: 118, tuckF: 0.75, spread: 0.1, eye: 1.3, earFlat: 1, brow: 1, mouthO: 1, smile: 0, tail: 0.9 },
  { f: 48,  pos: [-0.58, 1.72, -0.08], yaw: 0.18, rollF: 96, rollR: 152, rollH: 34, tuckF: 1, spread: 0.75, eye: 1.25, pupil: [0, -0.7], earFlat: 0.9, brow: 0.9, mouthO: 0.85, smile: 0, tail: 1 },
  { f: 66,  pos: [-0.28, 1.02, -0.3], yaw: 0.06, rollF: 26, rollR: 58, rollH: 6, tuckF: 0.35, spread: 1, eye: 1.15, pupil: [0, -0.85], earFlat: 0.45, brow: 0.5, mouthO: 0.4, smile: 0.1 },
  { f: 80,  pos: [-0.12, 0.5, -0.38], yaw: 0, rollF: 2, rollR: 5, rollH: 0, tuckF: 0.3, spread: 0.9, squash: 0.8, eye: 1.1, pupil: [0, -0.4], earFlat: 0.3, brow: 0.3, mouthO: 0.25, smile: 0.3 },
  { f: 90,  pos: [-0.12, 0.62, -0.38], rollF: 0, rollR: 0, rollH: 0, tuckF: 0, spread: 0.55, squash: 1.06, eye: 0.92, pupil: [0, 0.15], earFlat: 0, brow: 0, mouthO: 0, smile: 1, pitch: 0.06, tail: 0.85 },
  { f: 99,  pos: [-0.12, 0.6, -0.38], spread: 0.4, squash: 1, eye: 0.9, smile: 0.85, pitch: -0.05 },
  // frasa 2: duduk tegak, 9 nyawa pop lalu dicoret, geleng "bukan"
  { f: 112, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.48, spread: 0.3, eye: 0.95, smile: 0.55, headTilt: 0.1 },
  { f: 138, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.48, eye: 1.05, brow: 0.35, smile: 0.2, headTilt: -0.08 },
  { f: 152, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.5, yaw: 0.34, eye: 0.8, brow: 0.8, smile: 0, mouthO: 0.12, headTilt: 0.14 },
  { f: 164, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.5, yaw: -0.34, eye: 0.8, brow: 0.8, smile: 0.05, headTilt: -0.14 },
  { f: 176, pos: [-0.05, 0.45, -0.42], sit: 1, pitch: 0.48, yaw: 0, eye: 0.95, brow: 0.15, smile: 0.7, headTilt: 0 },
  // frasa 3: replay dari sofa, memuntir, mendarat (whip/flash transition at 177)
  { f: 178, pos: [1.22, 1.34, 0.72], yaw: 0.55, sit: 0, pitch: 0, rollF: 176, rollR: 184, rollH: 140, tuckF: 0.8, spread: 0.1, eye: 1.3, earFlat: 1, brow: 1, mouthO: 1, smile: 0, tail: 0.95 },
  { f: 198, pos: [0.88, 1.28, 0.28], yaw: 0.3, rollF: 128, rollR: 168, rollH: 58, tuckF: 1, spread: 0.6, eye: 1.25, pupil: [0, -0.7], earFlat: 0.9, brow: 0.9, mouthO: 0.8, smile: 0 },
  { f: 220, pos: [0.46, 0.98, -0.14], yaw: 0.12, rollF: 52, rollR: 108, rollH: 14, tuckF: 0.9, spread: 0.95, eye: 1.18, pupil: [0, -0.85], earFlat: 0.6, brow: 0.6, mouthO: 0.5, smile: 0.1, tail: 1 },
  { f: 240, pos: [0.18, 0.52, -0.38], yaw: 0.02, rollF: 4, rollR: 10, rollH: 1, tuckF: 0.25, spread: 1, squash: 0.82, eye: 1.1, pupil: [0, -0.35], earFlat: 0.3, brow: 0.3, mouthO: 0.2, smile: 0.35 },
  { f: 252, pos: [0.16, 0.62, -0.4], rollF: 0, rollR: 0, rollH: 0, tuckF: 0, spread: 0.55, squash: 1.05, eye: 0.92, pupil: [0, 0.1], earFlat: 0, brow: 0, mouthO: 0, smile: 1, pitch: 0.06, tail: 0.9 },
  { f: 266, pos: [0.1, 0.6, -0.42], spread: 0.42, squash: 1, eye: 0.95, smile: 0.8, pitch: -0.04 },
  // frasa 4: duduk, telinga dalam menyala (sisipan), kepala miring mendengar arah jatuh
  { f: 282, pos: [-0.18, 0.45, -0.48], sit: 1, pitch: 0.48, yaw: -0.18, eye: 1.0, pupil: [0.55, 0.45], brow: 0.25, smile: 0.35, headTilt: 0.34, earFlat: 0.1 },
  { f: 315, pos: [-0.18, 0.45, -0.48], sit: 1, pitch: 0.5, yaw: -0.22, eye: 1.08, pupil: [0.65, 0.3], brow: 0.4, smile: 0.25, headTilt: 0.42, earFlat: 0.05, mouthO: 0.18 },
  { f: 345, pos: [-0.18, 0.45, -0.48], sit: 1, pitch: 0.48, yaw: -0.12, eye: 0.95, pupil: [0.3, -0.5], brow: 0.2, smile: 0.55, headTilt: 0.2 },
  { f: 365, pos: [-0.1, 0.58, -0.48], sit: 0.6, pitch: 0.28, yaw: 0, eye: 1.05, pupil: [0, 0.4], smile: 0.4, headTilt: 0.08 },
  // frasa 5: POV/roll mata — jatuh slow-motion lagi, kamera ikut berputar, mata menentukan atas-bawah
  { f: 378, pos: [0, 1.62, -0.55], sit: 0, pitch: 0, yaw: 0.1, rollF: 158, rollR: 174, rollH: 96, tuckF: 0.85, spread: 0.35, eye: 1.35, pupil: [0, 0.8], earFlat: 0.95, brow: 0.9, mouthO: 0.9, smile: 0, tail: 1 },
  { f: 408, pos: [0, 1.38, -0.55], yaw: 0.04, rollF: 84, rollR: 128, rollH: 30, tuckF: 0.95, spread: 0.8, eye: 1.32, pupil: [0, -0.2], earFlat: 0.75, brow: 0.7, mouthO: 0.6, smile: 0.05 },
  { f: 432, pos: [0, 1.02, -0.5], yaw: 0, rollF: 24, rollR: 52, rollH: 5, tuckF: 0.4, spread: 1, eye: 1.2, pupil: [0, -0.85], earFlat: 0.4, brow: 0.4, mouthO: 0.3, smile: 0.25 },
  { f: 448, pos: [0, 0.66, -0.45], rollF: 2, rollR: 6, rollH: 0, tuckF: 0.1, spread: 0.85, squash: 0.94, eye: 1.05, pupil: [0, -0.3], earFlat: 0.15, brow: 0.15, mouthO: 0.1, smile: 0.7 },
  { f: 455, pos: [0, 0.62, -0.45], rollF: 0, rollR: 0, rollH: 0, tuckF: 0, spread: 0.6, squash: 1.04, eye: 0.95, pupil: [0, 0.1], earFlat: 0, brow: 0, mouthO: 0, smile: 1, pitch: 0.05, tail: 0.9 },
];
export const catPose = (F: number): CatPose => {
  const f = Math.min(FRAMES - 1, Math.max(0, F));
  let i = 0; while (i < KEYS.length - 2 && f >= KEYS[i + 1].f) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = ease((f - a.f) / Math.max(1, b.f - a.f));
  const out: CatPose = { ...BASE, pos: [...BASE.pos], pupil: [...BASE.pupil] };
  const A: CatPose = { ...BASE, ...a }, B: CatPose = { ...BASE, ...b };
  // carry unspecified fields from previous key so poses hold instead of snapping to BASE
  for (let k = 0; k <= i; k++) Object.assign(A, KEYS[k]);
  for (let k = 0; k <= i + 1; k++) Object.assign(B, KEYS[k]);
  (Object.keys(BASE) as (keyof CatPose)[]).forEach((k) => {
    if (k === "pos") out.pos = [lerp(A.pos[0], B.pos[0], t), lerp(A.pos[1], B.pos[1], t), lerp(A.pos[2], B.pos[2], t)];
    else if (k === "pupil") out.pupil = [lerp(A.pupil[0], B.pupil[0], t), lerp(A.pupil[1], B.pupil[1], t)];
    else (out[k] as number) = lerp(A[k] as number, B[k] as number, t);
  });
  out.breathe = Math.sin(f * 0.16) * 0.5 + 0.5;
  out.tail += Math.sin(f * 0.21) * 0.08;
  return out;
};
/** paw sole height above carpet (0 = planted) for the upright standing pose */
export const pawY = (F: number) => { const p = catPose(F); return p.pos[1] - LEG_LEN * p.squash; };

/** pop boards: visible ONLY inside their window (one at a time, when named) */
export const BOARDS = {
  jatuh: [24, 78] as [number, number],     // JATUH TERBALIK?!
  nyawa: [106, 170] as [number, number],   // BUKAN 9 NYAWA
  refleks: [190, 258] as [number, number], // REFLEKS MEMBALIK BADAN
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  const inK = ease((F - span[0]) / 9), outK = ease((span[1] - F) / 8);
  const k = Math.min(inK, outK);
  return k * (1 + 0.16 * Math.sin(Math.min(1, (F - span[0]) / 9) * Math.PI)); // overshoot pop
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
  const a = SHOT_LIST[i], b = SHOT_LIST[i + 1], t = ease((f - a.f) / Math.max(1, b.f - a.f));
  const pos: [number, number, number] = [lerp(a.pos[0], b.pos[0], t), lerp(a.pos[1], b.pos[1], t), lerp(a.pos[2], b.pos[2], t)];
  const target: [number, number, number] = [lerp(a.target[0], b.target[0], t), lerp(a.target[1], b.target[1], t), lerp(a.target[2], b.target[2], t)];
  pos[0] += 0.016 * Math.sin(f * 0.11); pos[1] += 0.012 * Math.sin(f * 0.083 + 1.7); // living handheld drift
  target[0] += 0.01 * Math.sin(f * 0.07 + 0.6); target[1] += 0.009 * Math.sin(f * 0.09);
  return { pos, target, fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) + (Math.abs(lerp(a.roll, b.roll, t)) < 10 ? 0.25 * Math.sin(f * 0.05) : 0) };
};
