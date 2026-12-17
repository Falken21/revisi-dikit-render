// Stok Terbatas, Padahal Gudang Penuh · Bagian 1 (frasa 1-5, 14,7 dtk)
// + storyboard still 20 frasa. Pure numbers; scene + checks read the same.
// Style locked from Kenapa Kucing B1 (fluid spline + realistic world) and
// kantor_realistis (upright card human, no shirt sleeves, silhouette shadow).
// World metres: x right, y up, z away from camera. Camera at negative z.
export const FPS = 30, WIDTH = 1080, HEIGHT = 1920, FRAMES = 441; // 14.7 s
export const STORY_FRAMES = 20; // storyboard comp: 1 frame = 1 phrase still
export const D_SCALE = 0.5; // 1 D (head width) = 0.5 m

/** 20 phrases, exact script + timings (seconds). Bagian 1 = phrases 1-5. */
export const PHRASES20: { t0: number; t1: number; text: string }[] = [
  { t0: 0.0, t1: 3.0, text: "“Sisa dua lagi!” kata toko itu, padahal gudangnya penuh!" },
  { t0: 3.0, t1: 5.7, text: "Tulisan kecil itu membuat Raka langsung berhenti melangkah." },
  { t0: 5.7, t1: 8.7, text: "Di rak hanya ada dua kotak, seolah besok sudah habis." },
  { t0: 8.7, t1: 11.7, text: "Raka panik, takut barang incaran itu diambil orang lain." },
  { t0: 11.7, t1: 14.7, text: "Tanpa pikir panjang, ia langsung mengambil dua-duanya." },
  { t0: 14.7, t1: 17.7, text: "Padahal kemarin, Raka belum tentu benar-benar membutuhkannya." },
  { t0: 17.7, t1: 20.7, text: "Di kasir, penjual tersenyum sambil menghitung uang Raka." },
  { t0: 20.7, t1: 23.7, text: "Begitu Raka keluar, pintu gudang belakang perlahan terbuka." },
  { t0: 23.7, t1: 26.7, text: "Satu karyawan membawa kotak baru dan mengisi rak yang kosong." },
  { t0: 26.7, t1: 29.7, text: "Ternyata dua kotak itu memang sengaja selalu dipajang." },
  { t0: 29.7, t1: 32.7, text: "Di belakang, tumpukan barangnya menjulang sampai ke langit-langit." },
  { t0: 32.7, t1: 35.7, text: "Tulisan sisa dua ternyata tidak pernah benar-benar berkurang." },
  { t0: 35.7, t1: 38.7, text: "Ini namanya kelangkaan buatan, trik lama penjual cerdik." },
  { t0: 38.7, t1: 41.7, text: "Otak kita takut kehilangan, jadi keputusan terasa mendesak." },
  { t0: 41.7, t1: 44.7, text: "Padahal stok asli bisa cukup untuk berminggu-minggu." },
  { t0: 44.7, t1: 47.7, text: "Besoknya, pembeli lain membaca papan yang sama persis." },
  { t0: 47.7, t1: 50.7, text: "Ia juga panik, lalu membeli lebih banyak dari kebutuhan." },
  { t0: 50.7, t1: 53.7, text: "Jadi, sebelum membeli, tanyakan dulu: aku butuh atau takut?" },
  { t0: 53.7, t1: 56.7, text: "Cek harga tempat lain, lalu beri waktu semalam berpikir." },
  { t0: 56.7, t1: 60.0, text: "Kamu pernah kena tulisan sisa dua yang tidak habis-habis?" },
];
/** Bagian 1 phrase frame spans (30 fps). */
export const PHRASES: [number, number][] = [[0, 90], [90, 171], [171, 261], [261, 351], [351, 441]];

/** Sun TO direction: behind the characters at the back window, up-left, so
 *  the REAL shadow-map silhouette falls toward camera across the rug. */
export const SUN_DIR: [number, number, number] = [-0.42, 0.6, 0.68];
/** face geometry (D units): centred, proportional (kantor_realistis band) */
export const FACE = { faceY: 0.08, headTurnMax: 0.65 };
/** Falken 17 Dec: shirt sleeves removed — upper arms stay plain ink/skin. */
export const SHIRT_SLEEVES = false;
export const ANKLE_D = 0.034; // ankle height when sole is planted (D)

/** Hero shelf + the two product boxes (metres). Shelf centre-back-right. */
export const SHELF = { x: 0.72, z: 1.72, w: 1.9, heroY: 1.18 };
export const BOX_HOME: [number, number, number][] = [
  [SHELF.x - 0.24, SHELF.heroY + 0.21, SHELF.z - 0.12],
  [SHELF.x + 0.24, SHELF.heroY + 0.21, SHELF.z - 0.12],
];
export const GRAB_F = 398; // hands close on the boxes; after this they travel

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const clampRange = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const ease = (x: number) => { const t = clamp01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
export const seg = (F: number, a: number, b: number) => ease((F - a) / Math.max(1, b - a));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Catmull-Rom Hermite spline through key values (kucing_jatuh pattern):
 *  velocity continuous through every key, natural overshoot, no stop-start. */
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

/** Pop boards Bagian 1: one at a time, only when named, then gone. */
export const BOARDS = {
  sisa:   { span: [10, 84] as [number, number], lines: ["SISA 2", "LAGI!"] as [string, string], bg: "#d63a2e" },
  rak:    { span: [180, 253] as [number, number], lines: ["CUMA 2", "DI RAK"] as [string, string], bg: "#e07b1e" },
  takut:  { span: [270, 343] as [number, number], lines: ["TAKUT", "KEHABISAN!"] as [string, string], bg: "#8f2c5f" },
  ambil:  { span: [360, 434] as [number, number], lines: ["LANGSUNG", "AMBIL 2!"] as [string, string], bg: "#0e7a6e" },
};
export const easeOutBack = (x: number) => {
  const t = clamp01(x), c = 1.9;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};
export const popScale = (F: number, span: [number, number]) => {
  if (F < span[0] || F > span[1]) return 0;
  if (F > span[1] - 8) return ease((span[1] - F) / 8); // shrink away
  return easeOutBack((F - span[0]) / 11); // pop past 1, settle (overshoot)
};
/** Board placement (metres): whole in frame, above heads, never covering faces. */
export const BOARD_POS: [number, number, number] = [0.05, 2.62, 0.55];
export const BOARD_W = 1.95;

export type Shot = { pos: [number, number, number]; target: [number, number, number]; fov: number; roll: number;
  /** focus-pull distance (m) for rack focus; handheld drift multiplier */ focus?: number; handheld?: number };
type CamSeg = { f0: number; f1: number; technique: string; kind: "flow" | "crash" | "whip";
  from: Shot; to: Shot };
const S = (px: number, py: number, pz: number, tx: number, ty: number, tz: number,
  fov: number, roll = 0, focus = 6, handheld = 1): Shot =>
  ({ pos: [px, py, pz], target: [tx, ty, tz], fov, roll, focus, handheld });
/** Camera variatif (Falken 17 Dec: "gerakan kamera lebih variatif") — two
 *  shots per phrase from the 24-technique vocabulary, ONE main technique
 *  per shot, rotating: orbit, crash zoom, whip pan, truck, pedestal,
 *  dolly-in, rack focus, handheld, dolly zoom, tracking, crane up.
 *  Whip pans sit only in board gaps (f84-92, 165-173, 254-262, 344-352)
 *  so a pop board is never smeared or cropped; every shot keeps the board
 *  whole in frame and never covers the narrated information (checked). */
export const CAMERA_SHOTS: CamSeg[] = [
  { f0: 0,   f1: 42,  technique: "orbit",      kind: "flow",
    from: S(1.55, 2.35, -6.7, -0.1, 1.5, 0.7, 57, 1.8), to: S(0.55, 2.05, -6.15, -0.05, 1.48, 0.65, 54, 0.6) },
  { f0: 42,  f1: 84,  technique: "crash zoom", kind: "crash",
    from: S(0.55, 2.05, -6.15, -0.05, 1.48, 0.65, 54, 0.6), to: S(-0.15, 1.8, -5.35, 0.12, 1.52, 0.75, 45, 0.2) },
  { f0: 84,  f1: 92,  technique: "whip pan",   kind: "whip",
    from: S(-0.15, 1.8, -5.35, 0.12, 1.52, 0.75, 45, 0.2), to: S(0.05, 1.82, -5.5, -0.34, 1.42, 0.35, 50, -0.4) },
  { f0: 92,  f1: 132, technique: "truck",      kind: "flow",
    from: S(0.05, 1.82, -5.5, -0.34, 1.42, 0.35, 50, -0.4), to: S(-0.75, 1.82, -5.5, -0.36, 1.4, 0.3, 50, -0.2) },
  { f0: 132, f1: 165, technique: "pedestal down", kind: "flow",
    from: S(-0.75, 1.82, -5.5, -0.36, 1.4, 0.3, 50, -0.2), to: S(-0.68, 1.34, -5.32, -0.3, 1.0, 0.4, 51, 0.3) },
  { f0: 165, f1: 173, technique: "whip pan",   kind: "whip",
    from: S(-0.68, 1.34, -5.32, -0.3, 1.0, 0.4, 51, 0.3), to: S(-0.8, 1.5, -5.45, 0.55, 1.5, 1.05, 52, -0.6) },
  { f0: 173, f1: 218, technique: "dolly-in",   kind: "flow",
    from: S(-0.8, 1.5, -5.45, 0.55, 1.5, 1.05, 52, -0.6), to: S(-0.6, 1.6, -5.3, 0.6, 1.52, 1.1, 50, -0.3, 5.9) },
  { f0: 218, f1: 254, technique: "rack focus", kind: "flow",
    from: S(-0.6, 1.6, -5.3, 0.6, 1.52, 1.1, 50, -0.3, 5.9), to: S(-0.42, 1.64, -5.18, -0.05, 1.44, 0.55, 51, 0.2, 5.35) },
  { f0: 254, f1: 262, technique: "whip pan",   kind: "whip",
    from: S(-0.42, 1.64, -5.18, -0.05, 1.44, 0.55, 51, 0.2, 5.35), to: S(-0.45, 1.7, -5.15, -0.28, 1.56, 0.3, 49, 0.5, 5.3, 2.2) },
  { f0: 262, f1: 306, technique: "handheld",   kind: "flow",
    from: S(-0.45, 1.7, -5.15, -0.28, 1.56, 0.3, 49, 0.5, 5.3, 2.2), to: S(-0.2, 1.66, -5.15, -0.25, 1.56, 0.32, 48, -0.4, 5.3, 2.6) },
  { f0: 306, f1: 344, technique: "dolly zoom", kind: "flow",
    from: S(-0.2, 1.66, -5.15, -0.25, 1.56, 0.32, 48, -0.4, 5.3, 1.6), to: S(-0.05, 1.66, -5.95, -0.05, 1.5, 0.45, 58, 0.1, 6.1, 1) },
  { f0: 344, f1: 352, technique: "whip pan",   kind: "whip",
    from: S(-0.05, 1.66, -5.95, -0.05, 1.5, 0.45, 58, 0.1, 6.1), to: S(0.12, 1.7, -5.62, 0.35, 1.4, 0.85, 52, -0.3) },
  // Falken 17 Dec revisi: saat Raka mengambil 2 barang, zoom in CEPAT
  // (crash) ke arah barang, lalu zoom out PELAN.
  { f0: 352, f1: 398, technique: "crash zoom barang", kind: "crash",
    from: S(0.12, 1.7, -5.62, 0.35, 1.4, 0.85, 52, -0.3), to: S(0.72, 1.92, -5.5, 0.42, 1.8, 1.0, 47, -0.4) },
  { f0: 398, f1: 440, technique: "zoom out pelan",   kind: "flow",
    from: S(0.72, 1.92, -5.5, 0.42, 1.8, 1.0, 47, -0.4), to: S(0.3, 2.6, -6.5, 0.15, 1.42, 0.7, 56, 0) },
];
/** Technique playing at frame F (for checks / shot list reporting). */
export const cameraTechniqueAt = (F: number) =>
  CAMERA_SHOTS.find((s) => F >= s.f0 && F < s.f1)?.technique ?? "crane up";
export const cinemaCam = (F: number): Shot => {
  const f = clampRange(F, 0, FRAMES - 1);
  const seg = CAMERA_SHOTS.find((s) => f >= s.f0 && f < s.f1) ?? CAMERA_SHOTS[CAMERA_SHOTS.length - 1];
  const u = clamp01((f - seg.f0) / Math.max(1, seg.f1 - seg.f0));
  // flow: gentle speed ramp, velocity never zero at shot joins (no stiffness);
  // crash: fast attack settling in; whip: fast middle, soft ends.
  const t = seg.kind === "crash" ? (1 - Math.pow(1 - u, 3)) * 0.92 + u * 0.08
    : seg.kind === "whip" ? ease(u)
    : u + 0.16 * Math.sin(u * Math.PI * 2) / (Math.PI * 2);
  const mix3 = (a: [number, number, number], b: [number, number, number]) =>
    [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] as [number, number, number];
  const pos = mix3(seg.from.pos, seg.to.pos), target = mix3(seg.from.target, seg.to.target);
  const hh = lerp(seg.from.handheld ?? 1, seg.to.handheld ?? 1, t);
  // living handheld: layered drifts, camera never brakes to a dead stop
  pos[0] += hh * (0.02 * Math.sin(f * 0.11) + 0.008 * Math.sin(f * 0.043 + 1.3));
  pos[1] += hh * (0.015 * Math.sin(f * 0.083 + 1.7) + 0.006 * Math.sin(f * 0.031));
  target[0] += hh * 0.012 * Math.sin(f * 0.07 + 0.6); target[1] += hh * 0.01 * Math.sin(f * 0.09 + 0.4);
  const whipKick = seg.kind === "whip" ? 2.4 * Math.sin(u * Math.PI) : 0;
  return { pos, target,
    fov: clampRange(lerp(seg.from.fov, seg.to.fov, t), 42, 60),
    roll: lerp(seg.from.roll, seg.to.roll, t) + whipKick + 0.3 * Math.sin(f * 0.05),
    focus: lerp(seg.from.focus ?? 6, seg.to.focus ?? 6, t), handheld: hh };
};

/** Hero promo shelf: dominantly empty, only the 2 boxes (QA parent). */
export const HERO_SPARSE = true;
/** Gudang door (Bagian 1): only a crack of light — full warehouse is NOT
 *  revealed before phrases 8-11. Storyboard opens it per phrase spec. */
export const doorOpenB1 = (F: number) => 0.06 + 0.1 * seg(F, 400, 440);
export const flashOpacity = (_F: number) => 0; // no flash cuts in Bagian 1
