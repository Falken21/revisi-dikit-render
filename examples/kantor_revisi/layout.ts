// Dunia Revisi (kosong, tanpa karakter) · layout & camera.
// Grammar from prod-revisi-dikit-versi-kita final frames: vast open plan,
// full-height window wall at the back, huge warm CERAMIC TILE floor
// foreground (Falken 17 Dec: "lantai keramik" — glossy, light-reflecting,
// not wood), desk rows with monitors, green pendant rows, indoor trees,
// long shadows toward camera. 10 s slow orbit + dolly-in, never still.
export const FPS = 30, FRAMES = 300, WIDTH = 1080, HEIGHT = 1920;
export const SUN_DIR: [number, number, number] = [-0.42, 0.52, 0.74];
export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: number[], b: number[], t: number) =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] as [number, number, number];
const ramp = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const KEYS = [
  { f: 0, pos: [2.6, 2.9, -8.6], target: [-0.3, 1.35, 1.6], fov: 57, roll: 1.2 },
  { f: 110, pos: [0.7, 2.45, -7.4], target: [-0.2, 1.3, 1.4], fov: 54, roll: 0.3 },
  { f: 210, pos: [-1.5, 2.6, -7.8], target: [0.1, 1.45, 1.8], fov: 55, roll: -0.7 },
  { f: 299, pos: [-2.4, 3.2, -8.8], target: [0.2, 1.25, 1.6], fov: 58, roll: 0 },
];
export const worldCam = (F: number): Shot => {
  const f = Math.min(FRAMES - 1, Math.max(0, F));
  let i = 0; while (i < KEYS.length - 2 && f >= KEYS[i + 1].f) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = ramp((f - a.f) / Math.max(1, b.f - a.f));
  const pos = lerp3(a.pos, b.pos, t), target = lerp3(a.target, b.target, t);
  pos[0] += 0.016 * Math.sin(f * 0.11); pos[1] += 0.012 * Math.sin(f * 0.083 + 1.7);
  return { pos, target, fov: lerp(a.fov, b.fov, t), roll: lerp(a.roll, b.roll, t) + 0.2 * Math.sin(f * 0.05) };
};
export const DESK_ROWS = [-1.6, 0.9, 3.1];
export const DESK_COLS = [-4.4, -2.2, 0, 2.2, 4.4];
