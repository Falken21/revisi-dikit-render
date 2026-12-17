// Kantor story · layout & timing (pure numbers; scene + checkers read the same values)
// World metres: x right, y up, z away from camera. Camera sits at negative z.
export const FPS = 30, FRAMES = 300, WIDTH = 1080, HEIGHT = 1920;
export const D_SCALE = 0.5;                 // 1 D (head width) = 0.5 m
export const m2D = (m: number) => m / D_SCALE;

// Character marks [x,z] in metres. Raka+Bos play in front, Dimas+Sinta behind their desks.
export const RAKA_AT: [number, number] = [0.48, -0.18];
export const BOS_AT: [number, number] = [-0.52, -0.02];
export const DIMAS_AT: [number, number] = [1.42, 1.4];    // seated gaming; in + forward as a unit with desk/chair, face fully in frame
export const SINTA_FROM: [number, number] = [-1.3, 1.42];  // seated, then walks out
export const SINTA_EXIT: [number, number] = [-1.54, -0.72]; // towards the door, camera-right; face still in frame at f245

// Raka's desk (behind him) and where the dumped folder stack lands
export const RAKA_DESK: [number, number] = [0.48, 0.58];
export const DESK_TOP = 0.78;
export const FOLDER_LAND: [number, number, number] = [0.48, DESK_TOP, 0.5];

export const BEATS = {
  bossEnters: [0, 45] as [number, number],     // boss steps in holding folders
  dump: [55, 100] as [number, number],         // folders fly/drop onto Raka's desk
  boardTask: [78, 155] as [number, number],    // pop board "TUGAS TAMBAHAN!" up, then gone
  rakaSags: [100, 150] as [number, number],    // Raka droops under the pile
  clockRun: [150, 215] as [number, number],    // wall clock races to 17:00
  boardHome: [205, 262] as [number, number],   // pop board "17.00 — PULANG!"
  sintaLeaves: [200, 292] as [number, number], // Sinta stands and walks out fast
};

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
const lerp3 = (a: number[], b: number[], t: number) =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as [number, number, number];
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** One continuous move: wide enough that all four faces stay fully in frame (Dimas
 *  camera-left, Sinta leaving camera-right), slow push-in + slight arc. Never still. */
export const officeCam = (F: number): Shot => {
  const k = Math.min(1, Math.max(0, F / (FRAMES - 1)));
  const e = smooth(k);
  const pos = lerp3([0.22, 2.2, -6.28], [-0.18, 2.06, -5.74], e);
  pos[1] += 0.05 * Math.sin(k * Math.PI * 2);
  const target = lerp3([-0.08, 1.42, 0.35], [-0.12, 1.38, 0.3], e);
  return { pos, target, fov: 56 - 4.5 * e, roll: 0.8 * Math.sin(k * Math.PI) };
};

/** Pop-board envelope: 0 hidden → overshoot pop → hold → shrink away. */
export const popScale = (F: number, span: [number, number]): number => {
  const [a, b] = span, up = 10, down = 12;
  if (F < a || F > b) return 0;
  if (F < a + up) { const t = (F - a) / up; return 1.18 * Math.sin(Math.min(1, t) * Math.PI * 0.62); }
  if (F > b - down) return Math.max(0, (b - F) / down);
  return 1;
};

/** Wall-clock time in minutes from 16:20 → 17:00 during clockRun, then holds 17:00. */
export const clockMinutes = (F: number): number => {
  const [a, b] = BEATS.clockRun;
  return 16 * 60 + 20 + 40 * smooth((F - a) / (b - a));
};
